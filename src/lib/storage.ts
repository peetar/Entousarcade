import { DEFAULT_EQUIPPED } from "@/data/cosmetics";
import { STARTER_DECKS } from "@/data/starterDecks";
import { generateShortCode } from "@/lib/seededRandom";
import { getSupabaseClient } from "@/lib/supabase";
import {
  AssignmentSubmission,
  ClassRoom,
  DeckAssignment,
  QuestionDeck,
  UserProfile,
  UserRole,
} from "@/types";

const USERS_KEY = "entous_arcade_users_v1";
const CURRENT_USER_KEY = "entous_arcade_current_user_v1";
const CUSTOM_DECKS_KEY = "entous_arcade_custom_decks_v1";
const ACTIVE_DECK_KEY = "entous_arcade_active_deck_v1";

export function simpleHashPassword(raw: string): string {
  let h = 5381;
  for (let i = 0; i < raw.length; i++) {
    h = (h * 33) ^ raw.charCodeAt(i);
  }
  return `h_${(h >>> 0).toString(36)}`;
}

export function createDefaultProfile(
  codename: string,
  firstName: string,
  lastName: string,
  password: string,
  role: UserRole = "student"
): UserProfile {
  const cleanCode = codename.trim();
  const key = cleanCode.toLowerCase();
  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  return {
    id: `local-${key.replace(/[^a-z0-9]/g, "")}-${Date.now()}`,
    username: key,
    codename: cleanCode,
    firstName: firstName.trim() || cleanCode,
    lastName: lastName.trim(),
    passwordHash: simpleHashPassword(password),
    displayName: cleanCode || fullName,
    role,
    teacherClassCode:
      role === "teacher" ? generateShortCode("CLASS") : undefined,
    joinedClassCodes: [],
    tryckPoints: role === "teacher" ? 500 : 100,
    totalCorrect: 0,
    totalAnswered: 0,
    gamesWon: 0,
    unlockedCosmetics: ["cards-classic", "bg-classic", "chess-classic"],
    unlockedExpansions: [],
    cardDecksOwned: 1,
    equipped: { ...DEFAULT_EQUIPPED },
  };
}

export function loadLocalUsers(): Record<string, UserProfile> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserProfile>) : {};
  } catch {
    return {};
  }
}

export function saveLocalUsers(users: Record<string, UserProfile>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore quota errors
  }
}

export function loadCurrentUsername(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CURRENT_USER_KEY);
}

export function saveCurrentUsername(username: string | null): void {
  if (typeof window === "undefined") return;
  if (username) {
    window.localStorage.setItem(CURRENT_USER_KEY, username);
  } else {
    window.localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function loadCustomDecks(): QuestionDeck[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_DECKS_KEY);
    return raw ? (JSON.parse(raw) as QuestionDeck[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomDecks(decks: QuestionDeck[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_DECKS_KEY, JSON.stringify(decks));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveDeckId(): string {
  if (typeof window === "undefined") return STARTER_DECKS[0].id;
  return window.localStorage.getItem(ACTIVE_DECK_KEY) || STARTER_DECKS[0].id;
}

export function saveActiveDeckId(deckId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACTIVE_DECK_KEY, deckId);
}

// ============================================================
// SUPABASE CLOUD SYNC HELPERS (Cross-Device Accounts & Classes)
// ============================================================

function mapRowToProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id || ""),
    username: String(row.username || "").toLowerCase(),
    codename: String(row.codename || row.display_name || row.username || ""),
    firstName: String(row.first_name || ""),
    lastName: String(row.last_name || ""),
    passwordHash: String(row.password_hash || ""),
    displayName: String(row.display_name || row.codename || ""),
    role: row.role === "teacher" ? "teacher" : "student",
    teacherClassCode: row.teacher_class_code
      ? String(row.teacher_class_code)
      : undefined,
    classMusicMuted: Boolean(row.class_music_muted),
    joinedClassCodes: Array.isArray(row.joined_class_codes)
      ? (row.joined_class_codes as string[])
      : [],
    tryckPoints: Number(row.tryck_points ?? 100),
    totalCorrect: Number(row.total_correct ?? 0),
    totalAnswered: Number(row.total_answered ?? 0),
    gamesWon: Number(row.games_won ?? 0),
    unlockedCosmetics: Array.isArray(row.unlocked_cosmetics)
      ? (row.unlocked_cosmetics as string[])
      : ["cards-classic", "bg-classic", "chess-classic"],
    unlockedExpansions: Array.isArray(row.unlocked_expansions)
      ? (row.unlocked_expansions as string[])
      : [],
    cardDecksOwned: Number(row.card_decks_owned ?? 1),
    equipped:
      row.equipped && typeof row.equipped === "object"
        ? { ...DEFAULT_EQUIPPED, ...(row.equipped as Record<string, string>) }
        : { ...DEFAULT_EQUIPPED },
  };
}

export async function syncProfileToSupabase(
  profile: UserProfile
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("profiles").upsert(
      {
        id: profile.id,
        username: profile.username,
        codename: profile.codename,
        first_name: profile.firstName,
        last_name: profile.lastName,
        password_hash: profile.passwordHash,
        display_name: profile.displayName,
        role: profile.role,
        teacher_class_code: profile.teacherClassCode || null,
        class_music_muted: Boolean(profile.classMusicMuted),
        joined_class_codes: profile.joinedClassCodes,
        tryck_points: profile.tryckPoints,
        total_correct: profile.totalCorrect,
        total_answered: profile.totalAnswered,
        games_won: profile.gamesWon,
        unlocked_cosmetics: profile.unlockedCosmetics,
        unlocked_expansions: profile.unlockedExpansions,
        card_decks_owned: profile.cardDecksOwned,
        equipped: profile.equipped,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "username" }
    );
  } catch {
    // Graceful fallback
  }
}

export async function fetchCloudProfiles(): Promise<UserProfile[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.from("profiles").select("*");
    if (error || !data) return [];
    return data.map((row) => mapRowToProfile(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function fetchCloudProfileByCodename(
  codename: string
): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  try {
    const key = codename.trim().toLowerCase();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", key)
      .maybeSingle();
    if (error || !data) return null;
    return mapRowToProfile(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function fetchCloudTeacherByClassCode(
  classCode: string
): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  try {
    const norm = classCode.trim().toUpperCase();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("teacher_class_code", norm)
      .maybeSingle();
    if (error || !data) return null;
    return mapRowToProfile(data as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function syncDeckToSupabase(deck: QuestionDeck): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("decks").upsert({
      id: deck.id,
      code: deck.code,
      title: deck.title,
      description: deck.description,
      subject: deck.subject,
      wrong_answer_rule: deck.wrongAnswerRule,
      is_practice: deck.isPractice,
      created_by: deck.createdBy,
      questions: deck.questions,
    });
  } catch {
    // Graceful fallback
  }
}

export async function fetchCloudDecks(): Promise<QuestionDeck[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("decks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id,
      code: row.code,
      title: row.title,
      description: row.description || "",
      subject: row.subject || "Mixed",
      wrongAnswerRule: row.wrong_answer_rule || "skip_turn",
      isPractice: Boolean(row.is_practice),
      createdBy: row.created_by || "Mr. Entous",
      createdAt: row.created_at || new Date().toISOString(),
      questions: Array.isArray(row.questions) ? row.questions : [],
    }));
  } catch {
    return [];
  }
}

export async function syncAssignmentToSupabase(
  a: DeckAssignment
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("assignments").upsert({
      id: a.id,
      teacher_class_code: a.teacherClassCode,
      teacher_name: a.teacherName,
      deck_id: a.deckId,
      title: a.title,
      required_completions: a.requiredCompletions,
      created_at: a.createdAt,
    });
  } catch {
    // ignore
  }
}

export async function deleteAssignmentFromSupabase(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("assignments").delete().eq("id", id);
  } catch {
    // ignore
  }
}

export async function fetchCloudAssignments(): Promise<DeckAssignment[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("assignments")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return data.map((r) => ({
      id: r.id,
      teacherClassCode: r.teacher_class_code,
      teacherName: r.teacher_name,
      deckId: r.deck_id,
      title: r.title,
      requiredCompletions: Number(r.required_completions ?? 1),
      createdAt: r.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function syncSubmissionToSupabase(
  s: AssignmentSubmission
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    const id = `${s.assignmentId}::${s.studentCodename.toLowerCase()}`;
    await supabase.from("submissions").upsert({
      id,
      assignment_id: s.assignmentId,
      student_codename: s.studentCodename,
      completions: s.completions,
      questions_answered: s.questionsAnswered,
      questions_correct: s.questionsCorrect,
      last_played_at: s.lastPlayedAt,
    });
  } catch {
    // ignore
  }
}

export async function fetchCloudSubmissions(): Promise<AssignmentSubmission[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.from("submissions").select("*");
    if (error || !data) return [];
    return data.map((r) => ({
      assignmentId: r.assignment_id,
      studentCodename: r.student_codename,
      completions: Number(r.completions ?? 0),
      questionsAnswered: Number(r.questions_answered ?? 0),
      questionsCorrect: Number(r.questions_correct ?? 0),
      lastPlayedAt: r.last_played_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function syncClassRoomToSupabase(room: ClassRoom): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("class_rooms").upsert({
      code: room.code,
      host_username: room.hostUsername,
      host_name: room.hostName,
      deck_id: room.deckId,
      forced_game_id: room.forcedGameId,
      teacher_playing: room.teacherPlaying,
      status: room.status,
      winner_name: room.winnerName || null,
      win_reward_points: room.winRewardPoints,
      participants: room.participants,
      created_at: room.createdAt,
    });
  } catch {
    // ignore
  }
}

export async function fetchCloudClassRooms(): Promise<ClassRoom[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("class_rooms")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return data.map((r) => ({
      code: r.code,
      hostUsername: r.host_username,
      hostName: r.host_name,
      deckId: r.deck_id,
      forcedGameId: r.forced_game_id,
      teacherPlaying: Boolean(r.teacher_playing),
      status: r.status === "ended" ? "ended" : "active",
      winnerName: r.winner_name || undefined,
      winRewardPoints: Number(r.win_reward_points ?? 75),
      participants: Array.isArray(r.participants) ? r.participants : [],
      createdAt: r.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}
