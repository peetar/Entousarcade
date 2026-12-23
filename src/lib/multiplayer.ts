import { generateShortCode } from "@/lib/seededRandom";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { RealtimeChannel } from "@supabase/supabase-js";

export interface MultiplayerMessage<TPayload = unknown> {
  type: "join" | "state" | "move" | "chat";
  senderId: string;
  senderName: string;
  payload: TPayload;
  timestamp: number;
}

export interface OnlineRoomHandle<TPayload = unknown> {
  code: string;
  send: (msg: Omit<MultiplayerMessage<TPayload>, "timestamp">) => void;
  leave: () => void;
}

export function createRoomCode(): string {
  return generateShortCode();
}

/**
 * Joins a Supabase Realtime broadcast channel for a 4-letter Room Code.
 * Returns null if Supabase env vars are not configured yet.
 */
export function connectOnlineRoom<TPayload = unknown>(
  roomCode: string,
  gameId: string,
  onMessage: (msg: MultiplayerMessage<TPayload>) => void,
  onStatusChange?: (status: "connecting" | "connected" | "error") => void
): OnlineRoomHandle<TPayload> | null {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    onStatusChange?.("error");
    return null;
  }

  const normalized = roomCode.trim().toUpperCase();
  onStatusChange?.("connecting");

  const channel: RealtimeChannel = supabase.channel(
    `entous-room:${gameId}:${normalized}`,
    {
      config: {
        broadcast: { self: false },
      },
    }
  );

  channel
    .on("broadcast", { event: "game_event" }, ({ payload }) => {
      if (payload) {
        onMessage(payload as MultiplayerMessage<TPayload>);
      }
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        onStatusChange?.("connected");
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        onStatusChange?.("error");
      }
    });

  return {
    code: normalized,
    send: (msg) => {
      channel.send({
        type: "broadcast",
        event: "game_event",
        payload: {
          ...msg,
          timestamp: Date.now(),
        },
      });
    },
    leave: () => {
      supabase.removeChannel(channel);
    },
  };
}
