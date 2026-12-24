export type UserRole = "student" | "teacher";

export type WrongAnswerRule = "skip_turn" | "retry" | "penalty";

export type EducationalMode = "turn_gate" | "energy_loop";

export type PlayMode = "ai" | "pass_and_play" | "online";

export type QuestionType = "multiple_choice" | "true_false" | "short_answer";

export interface Question {
  id: string;
  prompt: string;
  type: QuestionType;
  options?: string[];
  correctIndices?: number[];
  acceptedAnswers?: string[];
  hint?: string;
  explanation?: string;
  subject?: "ELA" | "Social Studies" | "General";
}

export interface QuestionDeck {
  id: string;
  code: string;
  title: string;
  description: string;
  subject: "ELA" | "Social Studies" | "Mixed" | "Testing";
  wrongAnswerRule: WrongAnswerRule;
  isPractice: boolean;
  isBuiltIn?: boolean;
  createdBy: string;
  createdAt: string;
  questions: Question[];
}

export type CosmeticCategory = "cards" | "backgammon" | "chess";

export interface CosmeticItem {
  id: string;
  name: string;
  description: string;
  category: CosmeticCategory;
  price: number;
  badge?: string;
  previewColors: [string, string, string];
  tokens: Record<string, string>;
}

export interface ExpansionItem {
  id: string;
  name: string;
  description: string;
  gameId: string;
  price: number;
  badge?: string;
  icon: string;
  stackable?: boolean;
}

export interface EquippedCosmetics {
  cards: string;
  backgammon: string;
  chess: string;
}

export interface UserProfile {
  id: string;
  /** Unique login handle (codename, stored lowercase) */
  username: string;
  codename: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
  displayName: string;
  role: UserRole;
  /** Permanent Classroom Code owned by a teacher (e.g. CLASS-4821) */
  teacherClassCode?: string;
  /** If true on a teacher account, mutes background music for all enrolled students! */
  classMusicMuted?: boolean;
  /** Teacher Classroom Code(s) a student has joined */
  joinedClassCodes: string[];
  tryckPoints: number;
  totalCorrect: number;
  totalAnswered: number;
  gamesWon: number;
  unlockedCosmetics: string[];
  unlockedExpansions: string[];
  cardDecksOwned: number;
  equipped: EquippedCosmetics;
}

export interface DeckAssignment {
  id: string;
  teacherClassCode: string;
  teacherName: string;
  deckId: string;
  title: string;
  requiredCompletions: number;
  createdAt: string;
}

export interface AssignmentSubmission {
  assignmentId: string;
  studentCodename: string;
  completions: number;
  questionsAnswered: number;
  questionsCorrect: number;
  lastPlayedAt: string;
}

export interface GameMetadata {
  id: string;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  accentFrom: string;
  accentTo: string;
  educationalMode: EducationalMode;
  supportedModes: PlayMode[];
  minPlayers: number;
  maxPlayers: number;
  cosmeticCategory: CosmeticCategory;
  winBonusPoints: number;
  /** Minimum card decks required to unlock (e.g. 2 for Canasta & Tic) */
  requiresCardDecks?: number;
}

export interface QuestionResult {
  question: Question;
  correct: boolean;
  ruleApplied: WrongAnswerRule;
  pointsAwarded: number;
}

export type TranslateLanguage = "en" | "es" | "zh" | "ko" | "hi" | "vi" | "fr";

export type AiDifficulty = "beginner" | "intermediate" | "hard";

export interface ArcadeSettings {
  musicEnabled: boolean;
  musicVolume: number;
  readAloud: boolean;
  translateLanguage: TranslateLanguage;
  aiDifficulty: AiDifficulty;
  /** Question appears every N turns (2 = ÷2, 3 = ÷3, 1 = every turn). Defaults to 2 (÷2)! */
  questionEveryNTurns: 1 | 2 | 3;
}

export interface ClassRoomParticipant {
  username: string;
  displayName: string;
  role: UserRole;
  score: number;
  correctCount: number;
}

export interface ClassRoom {
  code: string;
  hostUsername: string;
  hostName: string;
  deckId: string;
  forcedGameId: string;
  teacherPlaying: boolean;
  status: "active" | "ended";
  winnerName?: string;
  winRewardPoints: number;
  participants: ClassRoomParticipant[];
  createdAt: string;
}

export interface RoomState<TState = unknown> {
  code: string;
  gameId: string;
  deckId: string;
  hostId: string;
  players: { id: string; name: string; seat: number }[];
  status: "waiting" | "playing" | "finished";
  gameState: TState;
  updatedAt: string;
}
