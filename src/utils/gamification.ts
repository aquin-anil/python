export interface UserProgress {
  xp: number;
  completedLessons: string[];
  completedChallenges: string[];
  completedQuizzes: string[];
  completedProjects: string[];
  streakDays: number;
  lastActiveDate: string | null;
  savedCode: Record<string, string>;
}

export interface LevelInfo {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  criteriaText: string;
  accent: "emerald" | "amber" | "sky" | "violet";
  isUnlocked: (progress: UserProgress) => boolean;
}

const STORAGE_KEY = "pystep_learning_progress_v1";

export const LEVEL_TITLES = [
  "Curious Starter",
  "First-Line Coder",
  "Logic Explorer",
  "Loop Builder",
  "Data Collector",
  "Function Crafter",
  "Object Designer",
  "Python Builder",
];

export function createInitialProgress(): UserProgress {
  return {
    xp: 0,
    completedLessons: [],
    completedChallenges: [],
    completedQuizzes: [],
    completedProjects: [],
    streakDays: 0,
    lastActiveDate: null,
    savedCode: {},
  };
}

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 150;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentLevelXp = safeXp % xpPerLevel;
  const nextLevelXp = xpPerLevel;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    level,
    title,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
  };
}

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function updateStreak(progress: UserProgress, todayStr: string = getLocalDateString()): UserProgress {
  if (progress.lastActiveDate === todayStr) {
    return progress;
  }
  if (!progress.lastActiveDate) {
    return {
      ...progress,
      streakDays: 1,
      lastActiveDate: todayStr,
    };
  }

  const prev = new Date(`${progress.lastActiveDate}T00:00:00`);
  const today = new Date(`${todayStr}T00:00:00`);
  const diffDays = Math.round((today.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

  return {
    ...progress,
    streakDays: diffDays === 1 ? progress.streakDays + 1 : 1,
    lastActiveDate: todayStr,
  };
}

export const BADGES: BadgeDefinition[] = [
  {
    id: "first-hello",
    name: "First Hello",
    description: "Completed your very first Python lesson.",
    criteriaText: "Complete 1 lesson",
    accent: "emerald",
    isUnlocked: (p) => p.completedLessons.length >= 1,
  },
  {
    id: "challenge-solver",
    name: "Problem Solver",
    description: "Passed your first interactive coding challenge.",
    criteriaText: "Pass 1 practice challenge",
    accent: "sky",
    isUnlocked: (p) => p.completedChallenges.length >= 1,
  },
  {
    id: "quiz-ace",
    name: "Quick Thinker",
    description: "Answered 3 lesson quizzes correctly.",
    criteriaText: "Complete 3 lesson quizzes",
    accent: "amber",
    isUnlocked: (p) => p.completedQuizzes.length >= 3,
  },
  {
    id: "streak-starter",
    name: "Daily Habit",
    description: "Practiced Python and kept your streak going.",
    criteriaText: "Reach a 1-day active streak",
    accent: "amber",
    isUnlocked: (p) => p.streakDays >= 1,
  },
  {
    id: "project-maker",
    name: "Real Builder",
    description: "Built and tested your first real-world mini project.",
    criteriaText: "Complete 1 mini project",
    accent: "emerald",
    isUnlocked: (p) => p.completedProjects.length >= 1,
  },
  {
    id: "halfway-hero",
    name: "Steady Climber",
    description: "Reached 500 XP by practicing and solving challenges.",
    criteriaText: "Earn 500 XP",
    accent: "violet",
    isUnlocked: (p) => p.xp >= 500,
  },
  {
    id: "challenge-master",
    name: "Code Finisher",
    description: "Solved 10 coding challenges across Python chapters.",
    criteriaText: "Pass 10 practice challenges",
    accent: "sky",
    isUnlocked: (p) => p.completedChallenges.length >= 10,
  },
  {
    id: "python-graduate",
    name: "Python Graduate",
    description: "Completed all 5 real-world mini projects.",
    criteriaText: "Complete all 5 mini projects",
    accent: "violet",
    isUnlocked: (p) => p.completedProjects.length >= 5,
  },
];

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      xp: typeof parsed.xp === "number" ? parsed.xp : 0,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
      completedQuizzes: Array.isArray(parsed.completedQuizzes) ? parsed.completedQuizzes : [],
      completedProjects: Array.isArray(parsed.completedProjects) ? parsed.completedProjects : [],
      streakDays: typeof parsed.streakDays === "number" ? parsed.streakDays : 0,
      lastActiveDate: typeof parsed.lastActiveDate === "string" ? parsed.lastActiveDate : null,
      savedCode: parsed.savedCode && typeof parsed.savedCode === "object" ? parsed.savedCode : {},
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearProgress(): UserProgress {
  const fresh = createInitialProgress();
  saveProgress(fresh);
  saveActivityHistory([]);
  return fresh;
}

export type ActivityKind = "lesson" | "challenge" | "quiz" | "project";

export interface LearningActivity {
  id: string;
  kind: ActivityKind;
  itemId: string;
  title: string;
  xpEarned: number;
  createdAtIso: string;
}

const ACTIVITY_STORAGE_KEY = "pystep_activity_v1";
const GOAL_STORAGE_KEY = "pystep_daily_goal_v1";

export function isValidFirebaseId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function sanitizeIdList(ids: string[], maxLen = 100): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (typeof id === "string" && id.length >= 1 && id.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

export function mergeUserProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const completedLessons = sanitizeIdList([...remote.completedLessons, ...local.completedLessons], 100);
  const completedChallenges = sanitizeIdList([...remote.completedChallenges, ...local.completedChallenges], 100);
  const completedQuizzes = sanitizeIdList([...remote.completedQuizzes, ...local.completedQuizzes], 100);
  const completedProjects = sanitizeIdList([...remote.completedProjects, ...local.completedProjects], 100);

  let latestDate = remote.lastActiveDate || local.lastActiveDate || null;
  if (remote.lastActiveDate && local.lastActiveDate) {
    latestDate = remote.lastActiveDate >= local.lastActiveDate ? remote.lastActiveDate : local.lastActiveDate;
  }

  return {
    xp: Math.min(1000000, Math.max(0, Math.floor(Math.max(local.xp, remote.xp)))),
    completedLessons,
    completedChallenges,
    completedQuizzes,
    completedProjects,
    streakDays: Math.min(3650, Math.max(0, Math.floor(Math.max(local.streakDays, remote.streakDays)))),
    lastActiveDate: latestDate,
    savedCode: {
      ...local.savedCode,
      ...remote.savedCode,
    },
  };
}

export function loadActivityHistory(): LearningActivity[] {
  try {
    const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 25);
  } catch {
    return [];
  }
}

export function saveActivityHistory(items: LearningActivity[]): void {
  try {
    window.localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(items.slice(0, 25)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDailyGoalMinutes(): number {
  try {
    const raw = window.localStorage.getItem(GOAL_STORAGE_KEY);
    const num = raw ? Number(raw) : 15;
    if (Number.isInteger(num) && num >= 5 && num <= 240) return num;
    return 15;
  } catch {
    return 15;
  }
}

export function saveDailyGoalMinutes(minutes: number): void {
  try {
    const safe = Math.min(240, Math.max(5, Math.round(minutes)));
    window.localStorage.setItem(GOAL_STORAGE_KEY, String(safe));
  } catch {
    // Ignore
  }
}

