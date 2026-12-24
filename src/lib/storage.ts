import { DEFAULT_EQUIPPED } from "@/data/cosmetics";
import { STARTER_DECKS } from "@/data/starterDecks";
import { generateShortCode } from "@/lib/seededRandom";
import { getSupabaseClient } from "@/lib/supabase";
import { QuestionDeck, UserProfile, UserRole } from "@/types";

const USERS_KEY = "entous_arcade_users_v1";
const CURRENT_USER_KEY = "entous_arcade_current_user_v1";
const CUSTOM_DECKS_KEY = "entous_arcade_custom_decks_v1";
const ACTIVE_DECK_KEY = "entous_arcade_active_deck_v1";

export function simpleHashPassword(raw: string): string {
  // Lightweight deterministic hash for local classroom accounts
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

/** Optional cloud sync to Supabase when configured */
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
    // Graceful fallback if table not yet provisioned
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

export async function syncProfileToSupabase(profile: UserProfile): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("profiles").upsert({
      id: profile.id,
      username: profile.username,
      display_name: profile.displayName,
      role: profile.role,
      tryck_points: profile.tryckPoints,
      total_correct: profile.totalCorrect,
      total_answered: profile.totalAnswered,
      games_won: profile.gamesWon,
      unlocked_cosmetics: profile.unlockedCosmetics,
      equipped: profile.equipped,
    });
  } catch {
    // Graceful fallback
  }
}
