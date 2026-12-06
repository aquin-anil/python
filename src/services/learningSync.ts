import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db, handleFirestoreError, OperationType } from "../firebase";
import {
  createInitialProgress,
  isValidFirebaseId,
  mergeUserProgress,
  sanitizeIdList,
  type ActivityKind,
  type LearningActivity,
  type UserProgress,
} from "../utils/gamification";

export interface UserProfileData {
  uid: string;
  displayName: string;
  photoURL?: string;
  dailyGoalMinutes: number;
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeDisplayName(name: string | null | undefined): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return "Python Learner";
  return trimmed.slice(0, 80);
}

function sanitizePhotoUrl(url: string | null | undefined): string | undefined {
  const trimmed = (url || "").trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  return trimmed;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === "string" && val) {
    return val;
  }
  return new Date().toISOString();
}

export async function bootstrapAndSyncUser(
  user: User,
  localProgress: UserProgress,
  localDailyGoal: number
): Promise<{
  profile: UserProfileData;
  progress: UserProgress;
}> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, "users", uid);

  const safeDisplayName = sanitizeDisplayName(user.displayName);
  const safePhoto = sanitizePhotoUrl(user.photoURL);
  const safeGoal = clampInt(localDailyGoal, 5, 240);

  let profile: UserProfileData = {
    uid,
    displayName: safeDisplayName,
    ...(safePhoto ? { photoURL: safePhoto } : {}),
    dailyGoalMinutes: safeGoal,
  };

  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const createPayload: Record<string, unknown> = {
        uid,
        displayName: safeDisplayName,
        dailyGoalMinutes: safeGoal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) {
        createPayload.photoURL = safePhoto;
      }
      await setDoc(userRef, createPayload);
    } else {
      const existingData = userSnap.data();
      const existingGoal =
        typeof existingData.dailyGoalMinutes === "number"
          ? clampInt(existingData.dailyGoalMinutes, 5, 240)
          : safeGoal;
      profile = {
        uid,
        displayName: sanitizeDisplayName(existingData.displayName || safeDisplayName),
        ...(sanitizePhotoUrl(existingData.photoURL || safePhoto)
          ? { photoURL: sanitizePhotoUrl(existingData.photoURL || safePhoto) }
          : {}),
        dailyGoalMinutes: existingGoal,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Ensure /users/{uid}/progress/main exists and merges guest local progress
  const progressPath = `users/${uid}/progress/main`;
  const progressRef = doc(db, "users", uid, "progress", "main");
  let merged = localProgress;

  try {
    const progressSnap = await getDoc(progressRef);
    if (!progressSnap.exists()) {
      const seeded: Record<string, unknown> = {
        ownerId: uid,
        xp: clampInt(localProgress.xp, 0, 1000000),
        streakDays: clampInt(localProgress.streakDays, 0, 3650),
        lastActiveDate: (localProgress.lastActiveDate || "").slice(0, 20),
        completedLessons: sanitizeIdList(localProgress.completedLessons, 100),
        completedChallenges: sanitizeIdList(localProgress.completedChallenges, 100),
        completedQuizzes: sanitizeIdList(localProgress.completedQuizzes, 100),
        completedProjects: sanitizeIdList(localProgress.completedProjects, 100),
        updatedAt: serverTimestamp(),
      };
      await setDoc(progressRef, seeded);
    } else {
      const data = progressSnap.data();
      const remoteProgress: UserProgress = {
        xp: typeof data.xp === "number" ? data.xp : 0,
        streakDays: typeof data.streakDays === "number" ? data.streakDays : 0,
        lastActiveDate: typeof data.lastActiveDate === "string" && data.lastActiveDate ? data.lastActiveDate : null,
        completedLessons: Array.isArray(data.completedLessons) ? data.completedLessons : [],
        completedChallenges: Array.isArray(data.completedChallenges) ? data.completedChallenges : [],
        completedQuizzes: Array.isArray(data.completedQuizzes) ? data.completedQuizzes : [],
        completedProjects: Array.isArray(data.completedProjects) ? data.completedProjects : [],
        savedCode: localProgress.savedCode,
      };
      merged = mergeUserProgress(localProgress, remoteProgress);

      const needsCloudUpdate =
        merged.xp > remoteProgress.xp ||
        merged.completedLessons.length > remoteProgress.completedLessons.length ||
        merged.completedChallenges.length > remoteProgress.completedChallenges.length ||
        merged.completedQuizzes.length > remoteProgress.completedQuizzes.length ||
        merged.completedProjects.length > remoteProgress.completedProjects.length;

      if (needsCloudUpdate) {
        await updateDoc(progressRef, {
          xp: clampInt(merged.xp, 0, 1000000),
          streakDays: clampInt(merged.streakDays, 0, 3650),
          lastActiveDate: (merged.lastActiveDate || "").slice(0, 20),
          completedLessons: sanitizeIdList(merged.completedLessons, 100),
          completedChallenges: sanitizeIdList(merged.completedChallenges, 100),
          completedQuizzes: sanitizeIdList(merged.completedQuizzes, 100),
          completedProjects: sanitizeIdList(merged.completedProjects, 100),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, progressPath);
  }

  // Push any local saved code snapshots that are valid IDs
  const codeEntries = Object.entries(localProgress.savedCode).slice(0, 30);
  for (const [itemId, code] of codeEntries) {
    if (isValidFirebaseId(itemId) && itemId.length <= 64 && typeof code === "string" && code.trim()) {
      const codePath = `users/${uid}/savedCode/${itemId}`;
      try {
        const codeRef = doc(db, "users", uid, "savedCode", itemId);
        const existingCode = await getDoc(codeRef);
        if (!existingCode.exists()) {
          await setDoc(codeRef, {
            ownerId: uid,
            itemId,
            code: code.slice(0, 20000),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, codePath);
      }
    }
  }

  return { profile, progress: merged };
}

export function subscribeUserLearningData(
  uid: string,
  callbacks: {
    onProfile: (profile: UserProfileData) => void;
    onProgress: (progress: Omit<UserProgress, "savedCode">) => void;
    onSavedCode: (savedCode: Record<string, string>) => void;
    onActivity: (items: LearningActivity[]) => void;
  }
): () => void {
  const unsubscribers: Unsubscribe[] = [];

  const userPath = `users/${uid}`;
  unsubscribers.push(
    onSnapshot(
      doc(db, "users", uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const safePhoto = sanitizePhotoUrl(d.photoURL);
        callbacks.onProfile({
          uid,
          displayName: sanitizeDisplayName(d.displayName),
          ...(safePhoto ? { photoURL: safePhoto } : {}),
          dailyGoalMinutes:
            typeof d.dailyGoalMinutes === "number" ? clampInt(d.dailyGoalMinutes, 5, 240) : 15,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      }
    )
  );

  const progressPath = `users/${uid}/progress/main`;
  unsubscribers.push(
    onSnapshot(
      doc(db, "users", uid, "progress", "main"),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onProgress({
          xp: typeof d.xp === "number" ? d.xp : 0,
          streakDays: typeof d.streakDays === "number" ? d.streakDays : 0,
          lastActiveDate:
            typeof d.lastActiveDate === "string" && d.lastActiveDate ? d.lastActiveDate : null,
          completedLessons: Array.isArray(d.completedLessons) ? d.completedLessons : [],
          completedChallenges: Array.isArray(d.completedChallenges) ? d.completedChallenges : [],
          completedQuizzes: Array.isArray(d.completedQuizzes) ? d.completedQuizzes : [],
          completedProjects: Array.isArray(d.completedProjects) ? d.completedProjects : [],
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, progressPath);
      }
    )
  );

  const savedCodePath = `users/${uid}/savedCode`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, "users", uid, "savedCode"), where("ownerId", "==", uid)),
      (snap) => {
        const map: Record<string, string> = {};
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          if (typeof d.itemId === "string" && typeof d.code === "string") {
            map[d.itemId] = d.code;
          }
        }
        callbacks.onSavedCode(map);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, savedCodePath);
      }
    )
  );

  const activityPath = `users/${uid}/activity`;
  unsubscribers.push(
    onSnapshot(
      query(collection(db, "users", uid, "activity"), where("ownerId", "==", uid), limit(40)),
      (snap) => {
        const list: LearningActivity[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              kind: (d.kind as ActivityKind) || "lesson",
              itemId: typeof d.itemId === "string" ? d.itemId : "",
              title: typeof d.title === "string" ? d.title : "Python Practice",
              xpEarned: typeof d.xpEarned === "number" ? d.xpEarned : 0,
              createdAtIso: toIsoString(d.createdAt),
            };
          })
          .sort((a, b) => (a.createdAtIso < b.createdAtIso ? 1 : -1))
          .slice(0, 20);
        callbacks.onActivity(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, activityPath);
      }
    )
  );

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}

export async function saveCloudProgress(uid: string, progress: UserProgress): Promise<void> {
  const path = `users/${uid}/progress/main`;
  try {
    await setDoc(doc(db, "users", uid, "progress", "main"), {
      ownerId: uid,
      xp: clampInt(progress.xp, 0, 1000000),
      streakDays: clampInt(progress.streakDays, 0, 3650),
      lastActiveDate: (progress.lastActiveDate || "").slice(0, 20),
      completedLessons: sanitizeIdList(progress.completedLessons, 100),
      completedChallenges: sanitizeIdList(progress.completedChallenges, 100),
      completedQuizzes: sanitizeIdList(progress.completedQuizzes, 100),
      completedProjects: sanitizeIdList(progress.completedProjects, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudCode(uid: string, itemId: string, code: string): Promise<void> {
  if (!isValidFirebaseId(itemId) || itemId.length > 64) return;
  const path = `users/${uid}/savedCode/${itemId}`;
  try {
    await setDoc(doc(db, "users", uid, "savedCode", itemId), {
      ownerId: uid,
      itemId,
      code: code.slice(0, 20000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordCloudActivity(
  uid: string,
  kind: ActivityKind,
  itemId: string,
  title: string,
  xpEarned: number
): Promise<void> {
  if (!isValidFirebaseId(itemId) || itemId.length > 64) return;
  const activityId = `${kind}-${itemId}-${Date.now()}`.slice(0, 128);
  const path = `users/${uid}/activity/${activityId}`;
  try {
    await setDoc(doc(db, "users", uid, "activity", activityId), {
      ownerId: uid,
      kind,
      itemId,
      title: (title.trim() || "Python Milestone").slice(0, 120),
      xpEarned: clampInt(xpEarned, 0, 5000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudDailyGoal(uid: string, dailyGoalMinutes: number): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      dailyGoalMinutes: clampInt(dailyGoalMinutes, 5, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetCloudProgress(uid: string): Promise<void> {
  const fresh = createInitialProgress();
  await saveCloudProgress(uid, fresh);

  const savedCodePath = `users/${uid}/savedCode`;
  try {
    const savedDocs = await getDocs(
      query(collection(db, "users", uid, "savedCode"), where("ownerId", "==", uid))
    );
    for (const d of savedDocs.docs) {
      await deleteDoc(d.ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, savedCodePath);
  }

  const activityPath = `users/${uid}/activity`;
  try {
    const activityDocs = await getDocs(
      query(collection(db, "users", uid, "activity"), where("ownerId", "==", uid))
    );
    for (const d of activityDocs.docs) {
      await deleteDoc(d.ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, activityPath);
  }
}
