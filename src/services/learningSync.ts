import type { AuthUser } from "../contexts/AuthContext";
import type { UserProgress } from "../utils/gamification";

export interface UserProfileData {
  uid: string;
  displayName: string;
  photoURL?: string;
  dailyGoalMinutes: number;
}

interface LearningSnapshot {
  profile: UserProfileData;
  progress: UserProgress;
  savedCode: Record<string, string>;
  activities: Array<{
    id: string;
    kind: "lesson" | "challenge" | "quiz" | "project";
    itemId: string;
    title: string;
    xpEarned: number;
    createdAtIso: string;
  }>;
}

export interface LearningSyncCallbacks {
  onUserProfile: (profile: UserProfileData) => void;
  onProgress: (progress: UserProgress | null) => void;
  onSavedCode: (savedCode: Record<string, string>) => void;
  onActivities: (activities: LearningSnapshot["activities"]) => void;
  onError: (error: Error) => void;
}

type TokenProvider = () => Promise<string | null>;

async function requestLearningApi<T>(
  path: string,
  getAuthToken: TokenProvider,
  method: "GET" | "POST" | "PUT" = "GET",
  body?: unknown
): Promise<T> {
  const token = await getAuthToken();
  if (!token) throw new Error("Your sign-in session expired. Please sign in again.");

  const response = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(result?.error || "Could not sync learning data right now.");
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function bootstrapAndSyncUser(
  user: AuthUser,
  localProgress: UserProgress,
  localDailyGoal: number,
  getAuthToken: TokenProvider
): Promise<{ profile: UserProfileData; progress: UserProgress }> {
  const result = await requestLearningApi<{
    profile: UserProfileData;
    progress: UserProgress;
  }>("/api/learning/bootstrap", getAuthToken, "POST", {
    localProgress,
    localDailyGoal,
    displayName: user.displayName,
  });

  return {
    ...result,
    progress: {
      ...result.progress,
      savedCode: localProgress.savedCode || {},
    },
  };
}

export function subscribeUserLearningData(
  _uid: string,
  callbacks: LearningSyncCallbacks,
  getAuthToken: TokenProvider
): () => void {
  let stopped = false;
  let refreshing = false;

  const refresh = async () => {
    if (stopped || refreshing) return;
    refreshing = true;
    try {
      const snapshot = await requestLearningApi<LearningSnapshot>("/api/learning", getAuthToken);
      if (stopped) return;
      callbacks.onUserProfile(snapshot.profile);
      callbacks.onProgress(snapshot.progress);
      callbacks.onSavedCode(snapshot.savedCode || {});
      callbacks.onActivities(snapshot.activities || []);
    } catch (error) {
      if (!stopped) callbacks.onError(error instanceof Error ? error : new Error("Cloud sync failed."));
    } finally {
      refreshing = false;
    }
  };

  void refresh();
  const intervalId = window.setInterval(() => void refresh(), 15_000);
  return () => {
    stopped = true;
    window.clearInterval(intervalId);
  };
}

export async function saveCloudProgress(
  progress: UserProgress,
  getAuthToken: TokenProvider
): Promise<void> {
  await requestLearningApi("/api/learning/progress", getAuthToken, "PUT", progress);
}

export async function recordCloudActivity(
  kind: "lesson" | "challenge" | "quiz" | "project",
  itemId: string,
  title: string,
  xpEarned: number,
  getAuthToken: TokenProvider
): Promise<void> {
  await requestLearningApi("/api/learning/activity", getAuthToken, "POST", {
    kind,
    itemId,
    title,
    xpEarned,
  });
}

export async function saveCloudCode(
  itemId: string,
  code: string,
  getAuthToken: TokenProvider
): Promise<void> {
  await requestLearningApi("/api/learning/saved-code", getAuthToken, "PUT", { itemId, code });
}

export async function updateCloudDailyGoal(
  minutes: number,
  getAuthToken: TokenProvider
): Promise<void> {
  await requestLearningApi("/api/learning/daily-goal", getAuthToken, "PUT", {
    dailyGoalMinutes: minutes,
  });
}

export async function resetCloudProgress(getAuthToken: TokenProvider): Promise<void> {
  await requestLearningApi("/api/learning/reset", getAuthToken, "POST");
}
