"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  COSMETICS_CATALOG,
  DEFAULT_EQUIPPED,
  EXPANSIONS_CATALOG,
  getCosmeticById,
} from "@/data/cosmetics";
import { STARTER_DECKS } from "@/data/starterDecks";
import { chillMusic } from "@/lib/audio";
import { generateShortCode } from "@/lib/seededRandom";
import {
  createDefaultProfile,
  deleteAssignmentFromSupabase,
  fetchCloudAssignments,
  fetchCloudClassRooms,
  fetchCloudDecks,
  fetchCloudProfileByCodename,
  fetchCloudProfiles,
  fetchCloudSubmissions,
  fetchCloudTeacherByClassCode,
  loadActiveDeckId,
  loadCurrentUsername,
  loadCustomDecks,
  loadLocalUsers,
  saveActiveDeckId,
  saveCurrentUsername,
  saveCustomDecks,
  saveLocalUsers,
  simpleHashPassword,
  syncAssignmentToSupabase,
  syncClassRoomToSupabase,
  syncDeckToSupabase,
  syncProfileToSupabase,
  syncSubmissionToSupabase,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  ArcadeSettings,
  AssignmentSubmission,
  ClassRoom,
  CosmeticCategory,
  CosmeticItem,
  DeckAssignment,
  QuestionDeck,
  UserProfile,
  UserRole,
} from "@/types";

const SETTINGS_KEY = "entous_arcade_settings_v1";
const CLASSROOMS_KEY = "entous_arcade_classrooms_v1";
const ACTIVE_CLASSROOM_KEY = "entous_arcade_active_classroom_v1";
const TEACHER_TREASURY_KEY = "entous_arcade_teacher_treasury_v1";
const ASSIGNMENTS_KEY = "entous_arcade_assignments_v1";
const SUBMISSIONS_KEY = "entous_arcade_submissions_v1";

const DEFAULT_SETTINGS: ArcadeSettings = {
  musicEnabled: true,
  musicVolume: 0.45,
  readAloud: false,
  translateLanguage: "en",
  aiDifficulty: "intermediate",
  questionEveryNTurns: 2,
};

function normalizeProfile(
  p: Partial<UserProfile>,
  fallbackKey: string
): UserProfile {
  const role: UserRole = p.role || "student";
  const codename = p.codename || p.displayName || fallbackKey;
  return {
    id: p.id || `local-${fallbackKey}`,
    username: (p.username || fallbackKey).toLowerCase().trim(),
    codename,
    firstName: p.firstName || codename,
    lastName: p.lastName || "",
    passwordHash: p.passwordHash || "",
    displayName: p.displayName || codename,
    role,
    teacherClassCode:
      role === "teacher"
        ? p.teacherClassCode || generateShortCode("CLASS")
        : undefined,
    classMusicMuted: Boolean(p.classMusicMuted),
    joinedClassCodes: Array.isArray(p.joinedClassCodes)
      ? p.joinedClassCodes
      : [],
    tryckPoints: typeof p.tryckPoints === "number" ? p.tryckPoints : 100,
    totalCorrect: p.totalCorrect || 0,
    totalAnswered: p.totalAnswered || 0,
    gamesWon: p.gamesWon || 0,
    unlockedCosmetics: Array.isArray(p.unlockedCosmetics)
      ? p.unlockedCosmetics
      : ["cards-classic", "bg-classic", "chess-classic"],
    unlockedExpansions: Array.isArray(p.unlockedExpansions)
      ? p.unlockedExpansions
      : [],
    cardDecksOwned:
      typeof p.cardDecksOwned === "number" ? p.cardDecksOwned : 1,
    equipped: {
      ...DEFAULT_EQUIPPED,
      ...(p.equipped || {}),
    },
  };
}

interface ArcadeContextValue {
  user: UserProfile | null;
  allUsers: UserProfile[];
  isHydrated: boolean;
  isCloudEnabled: boolean;
  decks: QuestionDeck[];
  activeDeck: QuestionDeck;
  setActiveDeckId: (deckId: string) => void;
  selectDeckByCode: (code: string) => QuestionDeck | null;
  registerAccount: (input: {
    firstName: string;
    lastName: string;
    codename: string;
    password: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; message: string }>;
  loginWithCodename: (
    codename: string,
    password: string
  ) => Promise<{ ok: boolean; message: string }>;
  signOut: () => void;
  joinTeacherClass: (
    classCode: string
  ) => Promise<{ ok: boolean; message: string; teacherName?: string }>;
  leaveTeacherClass: (classCode: string) => void;
  assignments: DeckAssignment[];
  submissions: AssignmentSubmission[];
  createAssignment: (input: {
    deckId: string;
    title: string;
    requiredCompletions: number;
  }) => { ok: boolean; message: string };
  deleteAssignment: (assignmentId: string) => void;
  recordAssignmentCompletion: (
    deckId: string,
    stats: { answered: number; correct: number }
  ) => void;
  awardTryckPoints: (
    points: number,
    stats?: { answered?: number; correct?: number; won?: boolean }
  ) => void;
  buyCosmetic: (cosmeticId: string) => { ok: boolean; message: string };
  equipCosmetic: (cosmeticId: string) => void;
  getEquippedCosmetic: (category: CosmeticCategory) => CosmeticItem;
  buyExpansion: (expansionId: string) => { ok: boolean; message: string };
  hasExpansion: (expansionId: string) => boolean;
  myTeacher: UserProfile | null;
  myTeachers: UserProfile[];
  isTeacherMutedMusic: boolean;
  toggleClassMusicMute: () => void;
  forceRenameStudent: (
    studentUsername: string,
    patch: { firstName: string; lastName: string; codename: string }
  ) => { ok: boolean; message: string };
  donateToTeacher: (
    amount: number,
    teacherUsername?: string
  ) => { ok: boolean; message: string };
  classRooms: ClassRoom[];
  activeClassRoom: ClassRoom | null;
  createClassRoom: (opts: {
    deckId: string;
    forcedGameId: string;
    teacherPlaying: boolean;
    winRewardPoints?: number;
  }) => ClassRoom;
  joinClassRoom: (code: string) => ClassRoom | null;
  leaveClassRoom: () => void;
  recordClassRoomPoints: (deltaPoints: number, correctDelta?: number) => void;
  endClassRoom: (code: string) => { ok: boolean; winnerName?: string };
  saveDeck: (deck: QuestionDeck) => void;
  deleteDeck: (deckId: string) => void;
  openAuthModal: () => void;
  isAuthModalOpen: boolean;
  closeAuthModal: () => void;
  settings: ArcadeSettings;
  updateSettings: (patch: Partial<ArcadeSettings>) => void;
  isSettingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
}

const ArcadeContext = createContext<ArcadeContextValue | null>(null);

export function ArcadeProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [usersMap, setUsersMap] = useState<Record<string, UserProfile>>({});
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [customDecks, setCustomDecks] = useState<QuestionDeck[]>([]);
  const [activeDeckId, setActiveDeckIdState] = useState<string>(
    STARTER_DECKS[0].id
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<ArcadeSettings>(DEFAULT_SETTINGS);
  const [classRooms, setClassRooms] = useState<ClassRoom[]>([]);
  const [activeClassRoomCode, setActiveClassRoomCode] = useState<string | null>(
    null
  );
  const [assignments, setAssignments] = useState<DeckAssignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);

  useEffect(() => {
    const rawUsers = loadLocalUsers();
    const normalizedUsers: Record<string, UserProfile> = {};
    for (const [k, v] of Object.entries(rawUsers)) {
      normalizedUsers[k] = normalizeProfile(v, k);
    }

    const loadedCurrent = loadCurrentUsername();
    const loadedCustom = loadCustomDecks();
    const loadedActiveId = loadActiveDeckId();

    try {
      const rawSettings = window.localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...(JSON.parse(rawSettings) as Partial<ArcadeSettings>),
        });
      }
      const rawRooms = window.localStorage.getItem(CLASSROOMS_KEY);
      if (rawRooms) setClassRooms(JSON.parse(rawRooms) as ClassRoom[]);
      const rawActiveRoom = window.localStorage.getItem(ACTIVE_CLASSROOM_KEY);
      if (rawActiveRoom) setActiveClassRoomCode(rawActiveRoom);
      const rawAssignments = window.localStorage.getItem(ASSIGNMENTS_KEY);
      if (rawAssignments)
        setAssignments(JSON.parse(rawAssignments) as DeckAssignment[]);
      const rawSubmissions = window.localStorage.getItem(SUBMISSIONS_KEY);
      if (rawSubmissions)
        setSubmissions(JSON.parse(rawSubmissions) as AssignmentSubmission[]);
    } catch {
      // ignore
    }

    setUsersMap(normalizedUsers);
    setCurrentUsername(loadedCurrent);
    setCustomDecks(loadedCustom);
    setActiveDeckIdState(loadedActiveId);
    setIsHydrated(true);

    if (isSupabaseConfigured) {
      fetchCloudProfiles().then((cloudUsers) => {
        if (cloudUsers.length > 0) {
          setUsersMap((prev) => {
            const next = { ...prev };
            for (const u of cloudUsers) next[u.username] = u;
            saveLocalUsers(next);
            return next;
          });
        }
      });
      fetchCloudDecks().then((cloud) => {
        if (cloud.length > 0) {
          setCustomDecks((prev) => {
            const byId = new Map<string, QuestionDeck>();
            for (const d of prev) byId.set(d.id, d);
            for (const d of cloud) byId.set(d.id, d);
            const merged = Array.from(byId.values());
            saveCustomDecks(merged);
            return merged;
          });
        }
      });
      fetchCloudAssignments().then((cloudA) => {
        if (cloudA.length > 0) {
          setAssignments(cloudA);
          try {
            window.localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(cloudA));
          } catch {
            // ignore
          }
        }
      });
      fetchCloudSubmissions().then((cloudS) => {
        if (cloudS.length > 0) {
          setSubmissions(cloudS);
          try {
            window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(cloudS));
          } catch {
            // ignore
          }
        }
      });
      fetchCloudClassRooms().then((cloudR) => {
        if (cloudR.length > 0) {
          setClassRooms(cloudR);
          try {
            window.localStorage.setItem(CLASSROOMS_KEY, JSON.stringify(cloudR));
          } catch {
            // ignore
          }
        }
      });
    }
  }, []);

  const user = useMemo(() => {
    if (!currentUsername) return null;
    return usersMap[currentUsername] || null;
  }, [currentUsername, usersMap]);

  const myTeachers = useMemo(() => {
    const teachers = Object.values(usersMap).filter((u) => u.role === "teacher");
    if (user?.joinedClassCodes?.length) {
      return teachers.filter(
        (t) =>
          t.teacherClassCode &&
          user.joinedClassCodes.includes(t.teacherClassCode.toUpperCase())
      );
    }
    return [];
  }, [usersMap, user]);

  const myTeacher = useMemo(() => {
    if (myTeachers.length > 0) return myTeachers[0];
    const teachers = Object.values(usersMap).filter((u) => u.role === "teacher");
    return teachers[0] || null;
  }, [myTeachers, usersMap]);

  const isTeacherMutedMusic = Boolean(
    user?.role !== "teacher" &&
      (myTeachers.some((t) => t.classMusicMuted) || myTeacher?.classMusicMuted)
  );

  // Sync chill background music (respects both user mute AND teacher class-wide mute!)
  useEffect(() => {
    if (!isHydrated) return;
    chillMusic.setVolume(settings.musicVolume);
    if (!settings.musicEnabled || isTeacherMutedMusic) {
      chillMusic.stop();
      return;
    }
    const unlockAndStart = () => {
      if (settings.musicEnabled && !isTeacherMutedMusic) {
        chillMusic.start(settings.musicVolume);
      }
    };
    window.addEventListener("pointerdown", unlockAndStart, { once: true });
    window.addEventListener("keydown", unlockAndStart, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAndStart);
      window.removeEventListener("keydown", unlockAndStart);
    };
  }, [isHydrated, settings.musicEnabled, settings.musicVolume, isTeacherMutedMusic]);

  const updateSettings = useCallback((patch: Partial<ArcadeSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (patch.musicEnabled === true) chillMusic.start(next.musicVolume);
      else if (patch.musicEnabled === false) chillMusic.stop();
      if (typeof patch.musicVolume === "number")
        chillMusic.setVolume(patch.musicVolume);
      return next;
    });
  }, []);

  const allUsers = useMemo(() => Object.values(usersMap), [usersMap]);

  const decks = useMemo(() => {
    const byId = new Map<string, QuestionDeck>();
    for (const d of STARTER_DECKS) byId.set(d.id, d);
    for (const d of customDecks) byId.set(d.id, d);
    return Array.from(byId.values());
  }, [customDecks]);

  const activeDeck = useMemo(() => {
    return decks.find((d) => d.id === activeDeckId) || STARTER_DECKS[0];
  }, [decks, activeDeckId]);

  const activeClassRoom = useMemo(() => {
    if (!activeClassRoomCode) return null;
    return classRooms.find((r) => r.code === activeClassRoomCode) || null;
  }, [classRooms, activeClassRoomCode]);

  const persistRooms = useCallback((rooms: ClassRoom[]) => {
    try {
      window.localStorage.setItem(CLASSROOMS_KEY, JSON.stringify(rooms));
    } catch {
      // ignore
    }
  }, []);

  const mutateCurrentUser = useCallback(
    (updater: (current: UserProfile) => UserProfile) => {
      const uname = currentUsername || loadCurrentUsername();
      if (!uname) return;
      setUsersMap((prev) => {
        const base = prev[uname] || loadLocalUsers()[uname];
        if (!base) return prev;
        const updated = updater(normalizeProfile(base, uname));
        const next = { ...prev, [uname]: updated };
        saveLocalUsers(next);
        syncProfileToSupabase(updated);
        return next;
      });
    },
    [currentUsername]
  );

  const registerAccount = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      codename: string;
      password: string;
      role: UserRole;
    }) => {
      const first = input.firstName.trim();
      const last = input.lastName.trim();
      const code = input.codename.trim();
      const pass = input.password;

      if (!first || !last || !code || pass.length < 3) {
        return {
          ok: false,
          message:
            "Please enter your First Name, Last Name, a Codename, and a Password (at least 3 characters).",
        };
      }

      const key = code.toLowerCase();
      const stored = loadLocalUsers();
      const cloudExisting = isSupabaseConfigured
        ? await fetchCloudProfileByCodename(code)
        : null;

      if (usersMap[key] || stored[key] || cloudExisting) {
        return {
          ok: false,
          message: `The codename "${code}" is already taken! Please pick a unique codename.`,
        };
      }

      const profile = createDefaultProfile(
        code,
        first,
        last,
        pass,
        input.role
      );

      setUsersMap((prev) => {
        const next = { ...prev, [key]: profile };
        saveLocalUsers(next);
        return next;
      });
      await syncProfileToSupabase(profile);
      setCurrentUsername(key);
      saveCurrentUsername(key);
      setIsAuthModalOpen(false);
      return { ok: true, message: `Welcome, ${code}!` };
    },
    [usersMap]
  );

  const loginWithCodename = useCallback(
    async (codename: string, password: string) => {
      const key = codename.trim().toLowerCase();
      if (!key) {
        return { ok: false, message: "Please enter your Codename." };
      }
      // Prefer freshest cloud profile when Supabase is connected so cross-device login works!
      let existing: UserProfile | null = isSupabaseConfigured
        ? await fetchCloudProfileByCodename(codename)
        : null;
      if (!existing) {
        existing = usersMap[key] || loadLocalUsers()[key] || null;
      }

      if (!existing) {
        return {
          ok: false,
          message: isSupabaseConfigured
            ? `No account found with codename "${codename.trim()}". Switch to Create Account to sign up!`
            : `No account found on this device with codename "${codename.trim()}". (Note: Connect Supabase in Vercel to log in across different devices!)`,
        };
      }
      const normalized = normalizeProfile(existing, key);
      if (
        normalized.passwordHash &&
        normalized.passwordHash !== simpleHashPassword(password)
      ) {
        return { ok: false, message: "Incorrect password. Please try again." };
      }
      if (!normalized.passwordHash && password) {
        normalized.passwordHash = simpleHashPassword(password);
        await syncProfileToSupabase(normalized);
      }
      setUsersMap((prev) => {
        const next = { ...prev, [key]: normalized };
        saveLocalUsers(next);
        return next;
      });
      setCurrentUsername(key);
      saveCurrentUsername(key);
      setIsAuthModalOpen(false);
      return { ok: true, message: `Welcome back, ${normalized.codename}!` };
    },
    [usersMap]
  );

  const signOut = useCallback(() => {
    setCurrentUsername(null);
    saveCurrentUsername(null);
  }, []);

  const joinTeacherClass = useCallback(
    async (classCode: string) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return {
          ok: false,
          message: "Sign in first to join your teacher's class!",
        };
      }
      const norm = classCode.trim().toUpperCase();
      let teacher: UserProfile | null =
        Object.values(usersMap).find(
          (u) =>
            u.role === "teacher" &&
            u.teacherClassCode?.toUpperCase() === norm
        ) || null;

      if (!teacher && isSupabaseConfigured) {
        teacher = await fetchCloudTeacherByClassCode(norm);
        if (teacher) {
          const foundTeacher = teacher;
          setUsersMap((prev) => {
            const next = { ...prev, [foundTeacher.username]: foundTeacher };
            saveLocalUsers(next);
            return next;
          });
        }
      }

      if (!teacher) {
        return {
          ok: false,
          message: isSupabaseConfigured
            ? `No teacher class found with code "${norm}". Double-check the code with your teacher!`
            : `No teacher class "${norm}" found on this device. (To use Classroom Codes across different devices, connect Supabase in Vercel!)`,
        };
      }

      mutateCurrentUser((cur) => ({
        ...cur,
        joinedClassCodes: cur.joinedClassCodes.includes(norm)
          ? cur.joinedClassCodes
          : [...cur.joinedClassCodes, norm],
      }));

      if (isSupabaseConfigured) {
        fetchCloudAssignments().then((cloudA) => {
          if (cloudA.length > 0) setAssignments(cloudA);
        });
      }

      const tName =
        `${teacher.firstName} ${teacher.lastName}`.trim() || teacher.codename;
      return {
        ok: true,
        message: `Joined ${tName}'s Class (${norm})! You can join as many classes as you need.`,
        teacherName: tName,
      };
    },
    [user, usersMap, mutateCurrentUser]
  );

  const leaveTeacherClass = useCallback(
    (classCode: string) => {
      const norm = classCode.trim().toUpperCase();
      mutateCurrentUser((cur) => ({
        ...cur,
        joinedClassCodes: cur.joinedClassCodes.filter(
          (c) => c.toUpperCase() !== norm
        ),
      }));
    },
    [mutateCurrentUser]
  );

  const createAssignment = useCallback(
    (input: {
      deckId: string;
      title: string;
      requiredCompletions: number;
    }) => {
      if (!user || user.role !== "teacher" || !user.teacherClassCode) {
        return { ok: false, message: "Only a signed-in Teacher can assign decks." };
      }
      const assignment: DeckAssignment = {
        id: `asgn-${Date.now()}`,
        teacherClassCode: user.teacherClassCode,
        teacherName:
          `${user.firstName} ${user.lastName}`.trim() || user.codename,
        deckId: input.deckId,
        title: input.title.trim() || "Assigned Practice",
        requiredCompletions: Math.max(1, input.requiredCompletions),
        createdAt: new Date().toISOString(),
      };
      setAssignments((prev) => {
        const next = [assignment, ...prev];
        try {
          window.localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      syncAssignmentToSupabase(assignment);
      return {
        ok: true,
        message: `Assigned "${assignment.title}" (${assignment.requiredCompletions}× required) to class ${user.teacherClassCode}!`,
      };
    },
    [user]
  );

  const deleteAssignment = useCallback((assignmentId: string) => {
    setAssignments((prev) => {
      const next = prev.filter((a) => a.id !== assignmentId);
      try {
        window.localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    deleteAssignmentFromSupabase(assignmentId);
  }, []);

  const recordAssignmentCompletion = useCallback(
    (deckId: string, stats: { answered: number; correct: number }) => {
      if (!user) return;
      const matchingAssignments = assignments.filter(
        (a) =>
          a.deckId === deckId &&
          (user.joinedClassCodes.includes(a.teacherClassCode) ||
            user.teacherClassCode === a.teacherClassCode)
      );
      if (matchingAssignments.length === 0) return;

      setSubmissions((prev) => {
        const next = [...prev];
        for (const asgn of matchingAssignments) {
          const idx = next.findIndex(
            (s) =>
              s.assignmentId === asgn.id &&
              s.studentCodename.toLowerCase() === user.username
          );
          if (idx !== -1) {
            next[idx] = {
              ...next[idx],
              completions: next[idx].completions + 1,
              questionsAnswered: next[idx].questionsAnswered + stats.answered,
              questionsCorrect: next[idx].questionsCorrect + stats.correct,
              lastPlayedAt: new Date().toISOString(),
            };
            syncSubmissionToSupabase(next[idx]);
          } else {
            const created: AssignmentSubmission = {
              assignmentId: asgn.id,
              studentCodename: user.codename,
              completions: 1,
              questionsAnswered: stats.answered,
              questionsCorrect: stats.correct,
              lastPlayedAt: new Date().toISOString(),
            };
            next.push(created);
            syncSubmissionToSupabase(created);
          }
        }
        try {
          window.localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [user, assignments]
  );

  const setActiveDeckId = useCallback((deckId: string) => {
    setActiveDeckIdState(deckId);
    saveActiveDeckId(deckId);
  }, []);

  const selectDeckByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      const found = decks.find((d) => d.code.toUpperCase() === normalized);
      if (found) {
        setActiveDeckId(found.id);
        return found;
      }
      return null;
    },
    [decks, setActiveDeckId]
  );

  const awardTryckPoints = useCallback(
    (
      points: number,
      stats?: { answered?: number; correct?: number; won?: boolean }
    ) => {
      mutateCurrentUser((cur) => ({
        ...cur,
        tryckPoints: Math.max(0, cur.tryckPoints + points),
        totalAnswered: cur.totalAnswered + (stats?.answered || 0),
        totalCorrect: cur.totalCorrect + (stats?.correct || 0),
        gamesWon: cur.gamesWon + (stats?.won ? 1 : 0),
      }));

      if (activeClassRoomCode && (points > 0 || (stats?.correct || 0) > 0)) {
        const uname = currentUsername || loadCurrentUsername();
        if (!uname) return;
        setClassRooms((prev) => {
          const next = prev.map((room) => {
            if (room.code !== activeClassRoomCode || room.status !== "active")
              return room;
            const participants = room.participants.map((p) =>
              p.username === uname
                ? {
                    ...p,
                    score: p.score + Math.max(0, points),
                    correctCount: p.correctCount + (stats?.correct || 0),
                  }
                : p
            );
            return { ...room, participants };
          });
          persistRooms(next);
          return next;
        });
      }
    },
    [mutateCurrentUser, activeClassRoomCode, currentUsername, persistRooms]
  );

  const buyCosmetic = useCallback(
    (cosmeticId: string) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return { ok: false, message: "Sign in first to unlock cosmetics!" };
      }
      const item = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
      if (!item) return { ok: false, message: "Item not found." };
      if (user.unlockedCosmetics.includes(cosmeticId)) {
        return { ok: true, message: "Already unlocked!" };
      }
      if (user.tryckPoints < item.price) {
        return {
          ok: false,
          message: `Need ${item.price - user.tryckPoints} more Tryck Points!`,
        };
      }
      mutateCurrentUser((cur) => ({
        ...cur,
        tryckPoints: cur.tryckPoints - item.price,
        unlockedCosmetics: cur.unlockedCosmetics.includes(cosmeticId)
          ? cur.unlockedCosmetics
          : [...cur.unlockedCosmetics, cosmeticId],
        equipped: {
          ...cur.equipped,
          [item.category]: cosmeticId,
        },
      }));
      return { ok: true, message: `Unlocked & equipped ${item.name}!` };
    },
    [user, mutateCurrentUser]
  );

  const equipCosmetic = useCallback(
    (cosmeticId: string) => {
      const item = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
      if (!item) return;
      mutateCurrentUser((cur) => {
        if (!cur.unlockedCosmetics.includes(cosmeticId)) return cur;
        return {
          ...cur,
          equipped: {
            ...cur.equipped,
            [item.category]: cosmeticId,
          },
        };
      });
    },
    [mutateCurrentUser]
  );

  const getEquippedCosmetic = useCallback(
    (category: CosmeticCategory): CosmeticItem => {
      const id = user?.equipped?.[category];
      if (id) return getCosmeticById(id);
      return (
        COSMETICS_CATALOG.find((c) => c.category === category && c.price === 0) ||
        COSMETICS_CATALOG[0]
      );
    },
    [user]
  );

  const buyExpansion = useCallback(
    (expansionId: string) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return { ok: false, message: "Sign in first to buy expansions!" };
      }
      const exp = EXPANSIONS_CATALOG.find((e) => e.id === expansionId);
      if (!exp) return { ok: false, message: "Expansion not found." };
      if (!exp.stackable && user.unlockedExpansions.includes(expansionId)) {
        return { ok: true, message: "Already unlocked!" };
      }
      if (user.tryckPoints < exp.price) {
        return {
          ok: false,
          message: `Need ${exp.price - user.tryckPoints} more Tryck Points!`,
        };
      }

      mutateCurrentUser((cur) => ({
        ...cur,
        tryckPoints: cur.tryckPoints - exp.price,
        cardDecksOwned:
          expansionId === "extra-card-deck"
            ? cur.cardDecksOwned + 1
            : cur.cardDecksOwned,
        unlockedExpansions: cur.unlockedExpansions.includes(expansionId)
          ? cur.unlockedExpansions
          : [...cur.unlockedExpansions, expansionId],
      }));

      if (expansionId === "extra-card-deck") {
        const nextDecks = user.cardDecksOwned + 1;
        return {
          ok: true,
          message: `Bought Deck #${nextDecks}! Canasta & Tic unlocked, and Go Fish / Tic now support up to ${nextDecks * 2 + 2} players!`,
        };
      }
      return { ok: true, message: `Unlocked ${exp.name}!` };
    },
    [user, mutateCurrentUser]
  );

  const hasExpansion = useCallback(
    (expansionId: string) => {
      if (user?.role === "teacher") return true;
      return Boolean(user?.unlockedExpansions.includes(expansionId));
    },
    [user]
  );

  const toggleClassMusicMute = useCallback(() => {
    if (!user || user.role !== "teacher") return;
    mutateCurrentUser((cur) => ({
      ...cur,
      classMusicMuted: !cur.classMusicMuted,
    }));
  }, [user, mutateCurrentUser]);

  const forceRenameStudent = useCallback(
    (
      studentUsername: string,
      patch: { firstName: string; lastName: string; codename: string }
    ) => {
      if (!user || user.role !== "teacher") {
        return { ok: false, message: "Only a Teacher can rename students." };
      }
      const oldKey = studentUsername.toLowerCase().trim();
      const newCode = patch.codename.trim();
      const newKey = newCode.toLowerCase();
      if (!newCode) {
        return { ok: false, message: "Codename cannot be empty." };
      }
      if (newKey !== oldKey && usersMap[newKey]) {
        return {
          ok: false,
          message: `Codename "${newCode}" is already taken!`,
        };
      }
      const existing = usersMap[oldKey] || loadLocalUsers()[oldKey];
      if (!existing) {
        return { ok: false, message: "Student account not found." };
      }
      const updated: UserProfile = {
        ...normalizeProfile(existing, oldKey),
        username: newKey,
        codename: newCode,
        displayName: newCode,
        firstName: patch.firstName.trim() || existing.firstName,
        lastName: patch.lastName.trim(),
      };
      setUsersMap((prev) => {
        const next = { ...prev };
        if (newKey !== oldKey) delete next[oldKey];
        next[newKey] = updated;
        saveLocalUsers(next);
        return next;
      });
      syncProfileToSupabase(updated);
      return {
        ok: true,
        message: `Updated student to ${updated.firstName} ${updated.lastName} (${updated.codename}).`,
      };
    },
    [user, usersMap]
  );

  const donateToTeacher = useCallback(
    (amount: number, teacherUsername?: string) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return { ok: false, message: "Sign in first to donate!" };
      }
      const targetTeacher = teacherUsername
        ? usersMap[teacherUsername.toLowerCase()] || myTeacher
        : myTeacher;
      if (!targetTeacher) {
        return {
          ok: false,
          message:
            "Join your teacher's class using their Classroom Code first so Tryck Points go straight to their account!",
        };
      }
      if (targetTeacher.username === user.username) {
        return { ok: false, message: "You can't donate to your own account!" };
      }
      if (amount <= 0 || user.tryckPoints < amount) {
        return { ok: false, message: "Not enough Tryck Points to donate." };
      }

      const teacherName =
        `${targetTeacher.firstName} ${targetTeacher.lastName}`.trim() ||
        targetTeacher.codename;

      setUsersMap((prev) => {
        const stuBase = prev[user.username] || loadLocalUsers()[user.username];
        const teachBase =
          prev[targetTeacher.username] ||
          loadLocalUsers()[targetTeacher.username];
        if (!stuBase || !teachBase) return prev;

        const updatedStu: UserProfile = {
          ...normalizeProfile(stuBase, user.username),
          tryckPoints: Math.max(0, stuBase.tryckPoints - amount),
        };
        const updatedTeach: UserProfile = {
          ...normalizeProfile(teachBase, targetTeacher.username),
          tryckPoints: teachBase.tryckPoints + amount,
        };
        const next = {
          ...prev,
          [user.username]: updatedStu,
          [targetTeacher.username]: updatedTeach,
        };
        saveLocalUsers(next);
        syncProfileToSupabase(updatedStu);
        syncProfileToSupabase(updatedTeach);
        return next;
      });

      return {
        ok: true,
        message: `Sent ${amount} Tryck Points directly to ${teacherName}'s account!`,
      };
    },
    [user, myTeacher, usersMap]
  );

  const createClassRoom = useCallback(
    (opts: {
      deckId: string;
      forcedGameId: string;
      teacherPlaying: boolean;
      winRewardPoints?: number;
    }): ClassRoom => {
      const code = generateShortCode("CLS");
      const hostName = user?.displayName || "Mr. Entous";
      const hostUsername = user?.username || "mrentous";
      const room: ClassRoom = {
        code,
        hostUsername,
        hostName,
        deckId: opts.deckId,
        forcedGameId: opts.forcedGameId,
        teacherPlaying: opts.teacherPlaying,
        status: "active",
        winRewardPoints: opts.winRewardPoints ?? 75,
        participants: opts.teacherPlaying
          ? [
              {
                username: hostUsername,
                displayName: hostName,
                role: "teacher",
                score: 0,
                correctCount: 0,
              },
            ]
          : [],
        createdAt: new Date().toISOString(),
      };
      setClassRooms((prev) => {
        const next = [room, ...prev];
        persistRooms(next);
        return next;
      });
      syncClassRoomToSupabase(room);
      setActiveClassRoomCode(code);
      window.localStorage.setItem(ACTIVE_CLASSROOM_KEY, code);
      setActiveDeckId(opts.deckId);
      return room;
    },
    [user, persistRooms, setActiveDeckId]
  );

  const joinClassRoom = useCallback(
    (code: string): ClassRoom | null => {
      const norm = code.trim().toUpperCase();
      const found = classRooms.find((r) => r.code.toUpperCase() === norm);
      if (!found || found.status !== "active") return null;

      const uname = user?.username || "guest";
      const dname = user?.displayName || "Student";
      setClassRooms((prev) => {
        const next = prev.map((r) => {
          if (r.code !== found.code) return r;
          if (r.participants.some((p) => p.username === uname)) return r;
          return {
            ...r,
            participants: [
              ...r.participants,
              {
                username: uname,
                displayName: dname,
                role: user?.role || "student",
                score: 0,
                correctCount: 0,
              },
            ],
          };
        });
        persistRooms(next);
        return next;
      });
      setActiveClassRoomCode(found.code);
      window.localStorage.setItem(ACTIVE_CLASSROOM_KEY, found.code);
      setActiveDeckId(found.deckId);
      return found;
    },
    [classRooms, user, persistRooms, setActiveDeckId]
  );

  const leaveClassRoom = useCallback(() => {
    setActiveClassRoomCode(null);
    window.localStorage.removeItem(ACTIVE_CLASSROOM_KEY);
  }, []);

  const recordClassRoomPoints = useCallback(
    (deltaPoints: number, correctDelta = 0) => {
      if (!activeClassRoomCode) return;
      const uname = user?.username || "guest";
      setClassRooms((prev) => {
        const next = prev.map((r) => {
          if (r.code !== activeClassRoomCode || r.status !== "active") return r;
          return {
            ...r,
            participants: r.participants.map((p) =>
              p.username === uname
                ? {
                    ...p,
                    score: p.score + deltaPoints,
                    correctCount: p.correctCount + correctDelta,
                  }
                : p
            ),
          };
        });
        persistRooms(next);
        return next;
      });
    },
    [activeClassRoomCode, user, persistRooms]
  );

  const endClassRoom = useCallback(
    (code: string) => {
      const target = classRooms.find((r) => r.code === code);
      if (!target || target.status === "ended") return { ok: false };

      const sorted = [...target.participants].sort((a, b) => b.score - a.score);
      const winner = sorted[0];

      if (winner) {
        setUsersMap((prev) => {
          const existing =
            prev[winner.username] || loadLocalUsers()[winner.username];
          if (!existing) return prev;
          const updated: UserProfile = {
            ...normalizeProfile(existing, winner.username),
            tryckPoints: existing.tryckPoints + target.winRewardPoints,
            gamesWon: existing.gamesWon + 1,
          };
          const next = { ...prev, [winner.username]: updated };
          saveLocalUsers(next);
          syncProfileToSupabase(updated);
          return next;
        });
      }

      setClassRooms((prev) => {
        const next = prev.map((r) =>
          r.code === code
            ? {
                ...r,
                status: "ended" as const,
                winnerName: winner?.displayName || "No players",
              }
            : r
        );
        persistRooms(next);
        return next;
      });

      return { ok: true, winnerName: winner?.displayName };
    },
    [classRooms, persistRooms]
  );

  const saveDeck = useCallback((deck: QuestionDeck) => {
    setCustomDecks((prev) => {
      const filtered = prev.filter((d) => d.id !== deck.id);
      const next = [deck, ...filtered];
      saveCustomDecks(next);
      return next;
    });
    syncDeckToSupabase(deck);
  }, []);

  const deleteDeck = useCallback(
    (deckId: string) => {
      setCustomDecks((prev) => {
        const next = prev.filter((d) => d.id !== deckId);
        saveCustomDecks(next);
        return next;
      });
      if (activeDeckId === deckId) {
        setActiveDeckId(STARTER_DECKS[0].id);
      }
    },
    [activeDeckId, setActiveDeckId]
  );

  return (
    <ArcadeContext.Provider
      value={{
        user,
        allUsers,
        isHydrated,
        isCloudEnabled: isSupabaseConfigured,
        decks,
        activeDeck,
        setActiveDeckId,
        selectDeckByCode,
        registerAccount,
        loginWithCodename,
        signOut,
        joinTeacherClass,
        leaveTeacherClass,
        assignments,
        submissions,
        createAssignment,
        deleteAssignment,
        recordAssignmentCompletion,
        awardTryckPoints,
        buyCosmetic,
        equipCosmetic,
        getEquippedCosmetic,
        buyExpansion,
        hasExpansion,
        myTeacher,
        myTeachers,
        isTeacherMutedMusic,
        toggleClassMusicMute,
        forceRenameStudent,
        donateToTeacher,
        classRooms,
        activeClassRoom,
        createClassRoom,
        joinClassRoom,
        leaveClassRoom,
        recordClassRoomPoints,
        endClassRoom,
        saveDeck,
        deleteDeck,
        openAuthModal: () => setIsAuthModalOpen(true),
        isAuthModalOpen,
        closeAuthModal: () => setIsAuthModalOpen(false),
        settings,
        updateSettings,
        isSettingsOpen,
        openSettings: () => setIsSettingsOpen(true),
        closeSettings: () => setIsSettingsOpen(false),
      }}
    >
      {children}
    </ArcadeContext.Provider>
  );
}

export function useArcade() {
  const ctx = useContext(ArcadeContext);
  if (!ctx) throw new Error("useArcade must be used within ArcadeProvider");
  return ctx;
}
