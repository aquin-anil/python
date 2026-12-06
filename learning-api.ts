import { clerkClient, getAuth } from "@clerk/express";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import type { Express, Request, RequestHandler, Response } from "express";
import firebaseConfig from "./firebase-applet-config.json";

const SAFE_ID = /^[a-zA-Z0-9_-]{1,128}$/;
const SAFE_ITEM_ID = /^[a-zA-Z0-9_-]{1,64}$/;
const ACTIVITY_KINDS = new Set(["lesson", "challenge", "quiz", "project"]);

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

function clampInt(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function safeString(value: unknown, maxLength: number, fallback = ""): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) || fallback : fallback;
}

function safeIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item === "string" && SAFE_ITEM_ID.test(item)) unique.add(item);
    if (unique.size >= 100) break;
  }
  return [...unique];
}

interface ProgressData {
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  completedLessons: string[];
  completedChallenges: string[];
  completedQuizzes: string[];
  completedProjects: string[];
}

function normalizeProgress(value: unknown): ProgressData {
  const data = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    xp: clampInt(data.xp, 0, 1_000_000),
    streakDays: clampInt(data.streakDays, 0, 3650),
    lastActiveDate: safeString(data.lastActiveDate, 20) || null,
    completedLessons: safeIdList(data.completedLessons),
    completedChallenges: safeIdList(data.completedChallenges),
    completedQuizzes: safeIdList(data.completedQuizzes),
    completedProjects: safeIdList(data.completedProjects),
  };
}

function unionIds(remote: string[], local: string[]): string[] {
  return [...new Set([...remote, ...local])].slice(0, 100);
}

function mergeProgress(remote: ProgressData, local: ProgressData): ProgressData {
  return {
    xp: Math.max(remote.xp, local.xp),
    streakDays: Math.max(remote.streakDays, local.streakDays),
    lastActiveDate:
      remote.lastActiveDate && local.lastActiveDate
        ? remote.lastActiveDate > local.lastActiveDate
          ? remote.lastActiveDate
          : local.lastActiveDate
        : remote.lastActiveDate || local.lastActiveDate,
    completedLessons: unionIds(remote.completedLessons, local.completedLessons),
    completedChallenges: unionIds(remote.completedChallenges, local.completedChallenges),
    completedQuizzes: unionIds(remote.completedQuizzes, local.completedQuizzes),
    completedProjects: unionIds(remote.completedProjects, local.completedProjects),
  };
}

function getFirebaseServices() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new ApiError("Cloud progress is not configured on the server.", 503);

  let serviceAccount: Record<string, unknown>;
  try {
    serviceAccount = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new ApiError("Cloud progress is not configured on the server.", 503);
  }

  if (
    serviceAccount.project_id !== firebaseConfig.projectId ||
    typeof serviceAccount.client_email !== "string" ||
    typeof serviceAccount.private_key !== "string"
  ) {
    throw new ApiError("Cloud progress is not configured on the server.", 503);
  }

  const existingApp = getApps().find((app) => app.name === "pystep-admin");
  const app =
    existingApp ??
    initializeApp(
      {
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key.replace(/\\n/g, "\n"),
        }),
        projectId: firebaseConfig.projectId,
      },
      "pystep-admin"
    );

  return {
    auth: getAdminAuth(app),
    db: getFirestore(app, firebaseConfig.firestoreDatabaseId),
  };
}

interface AuthenticatedIdentity {
  uid: string;
  displayName: string;
  photoURL?: string;
}

async function getIdentity(req: Request): Promise<AuthenticatedIdentity> {
  const { userId } = getAuth(req);
  if (!userId) throw new ApiError("Sign in to sync your learning data.", 401);

  const clerkUser = await clerkClient.users.getUser(userId);
  const primaryEmail = clerkUser.emailAddresses.find(
    (email) => email.id === clerkUser.primaryEmailAddressId
  );
  if (!primaryEmail?.emailAddress || primaryEmail.verification?.status !== "verified") {
    throw new ApiError("Verify your email with your sign-in provider to sync progress.", 403);
  }

  const { auth, db } = getFirebaseServices();
  let matchedFirebaseUid: string | null = null;
  try {
    const firebaseUser = await auth.getUserByEmail(primaryEmail.emailAddress);
    if (firebaseUser.emailVerified) matchedFirebaseUid = firebaseUser.uid;
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
    if (code !== "auth/user-not-found") throw error;
  }

  const mappingRef = db.collection("clerkUserMappings").doc(userId);
  const uid = await db.runTransaction(async (transaction) => {
    const mapping = await transaction.get(mappingRef);
    if (mapping.exists) {
      const mappedUid = mapping.get("firebaseUid");
      if (typeof mappedUid !== "string" || !SAFE_ID.test(mappedUid)) {
        throw new ApiError("Your account mapping is invalid.", 403);
      }
      return mappedUid;
    }

    const mappedUid = matchedFirebaseUid || userId;
    if (!SAFE_ID.test(mappedUid)) throw new ApiError("Your account ID is invalid.", 403);
    transaction.create(mappingRef, {
      firebaseUid: mappedUid,
      createdAt: FieldValue.serverTimestamp(),
    });
    return mappedUid;
  });

  const displayName =
    safeString(clerkUser.fullName, 80) ||
    safeString(clerkUser.firstName, 80) ||
    primaryEmail.emailAddress.split("@")[0].slice(0, 80) ||
    "Python Learner";
  const photoURL = safeString(clerkUser.imageUrl, 500);

  return { uid, displayName, ...(photoURL ? { photoURL } : {}) };
}

function sendSnapshotValue(value: unknown): unknown {
  if (value && typeof value === "object" && "toDate" in value) {
    const toDate = (value as { toDate?: () => Date }).toDate;
    if (typeof toDate === "function") return toDate.call(value).toISOString();
  }
  return value;
}

function toProfile(uid: string, value: Record<string, unknown> | undefined, identity: AuthenticatedIdentity) {
  return {
    uid,
    displayName: safeString(value?.displayName, 80, identity.displayName),
    ...(safeString(value?.photoURL, 500, identity.photoURL || "")
      ? { photoURL: safeString(value?.photoURL, 500, identity.photoURL || "") }
      : {}),
    dailyGoalMinutes:
      typeof value?.dailyGoalMinutes === "number"
        ? clampInt(value.dailyGoalMinutes, 5, 240)
        : 15,
  };
}

async function readSnapshot(identity: AuthenticatedIdentity) {
  const { db } = getFirebaseServices();
  const userRef = db.collection("users").doc(identity.uid);
  const [userSnapshot, progressSnapshot, codeSnapshot, activitySnapshot] = await Promise.all([
    userRef.get(),
    userRef.collection("progress").doc("main").get(),
    userRef.collection("savedCode").limit(30).get(),
    userRef.collection("activity").orderBy("createdAt", "desc").limit(40).get(),
  ]);

  const savedCode: Record<string, string> = {};
  for (const document of codeSnapshot.docs) {
    const data = document.data();
    if (typeof data.itemId === "string" && typeof data.code === "string") {
      savedCode[data.itemId] = data.code;
    }
  }

  const activities = activitySnapshot.docs.map((document) => {
    const data = document.data();
    return {
      id: document.id,
      kind: ACTIVITY_KINDS.has(String(data.kind)) ? data.kind : "lesson",
      itemId: safeString(data.itemId, 64),
      title: safeString(data.title, 120, "Python Practice"),
      xpEarned: clampInt(data.xpEarned, 0, 5000),
      createdAtIso: String(sendSnapshotValue(data.createdAt) || new Date().toISOString()),
    };
  });

  return {
    profile: toProfile(identity.uid, userSnapshot.data(), identity),
    progress: normalizeProgress(progressSnapshot.data()),
    savedCode,
    activities,
  };
}

function route(handler: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req, res) => {
    void handler(req, res).catch((error: unknown) => {
      const status = error instanceof ApiError ? error.status : 500;
      if (status >= 500) console.error("Learning API request failed:", error);
      res.status(status).json({
        error: status >= 500 ? "Could not sync learning data right now." : (error as Error).message,
      });
    });
  };
}

export function registerLearningRoutes(app: Express): void {
  app.post(
    "/api/learning/bootstrap",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      const { db } = getFirebaseServices();
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const localProgress = normalizeProgress(body.localProgress);
      const userRef = db.collection("users").doc(identity.uid);
      const userSnapshot = await userRef.get();
      const currentGoal = clampInt(body.localDailyGoal, 5, 240) || 15;

      if (!userSnapshot.exists) {
        await userRef.set({
          uid: identity.uid,
          displayName: identity.displayName,
          ...(identity.photoURL ? { photoURL: identity.photoURL } : {}),
          dailyGoalMinutes: currentGoal,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      }

      const progressRef = userRef.collection("progress").doc("main");
      const progressSnapshot = await progressRef.get();
      const mergedProgress = mergeProgress(
        normalizeProgress(progressSnapshot.data()),
        localProgress
      );
      await progressRef.set(
        {
          ownerId: identity.uid,
          ...mergedProgress,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      const localCode = body.localProgress?.savedCode;
      if (localCode && typeof localCode === "object" && !Array.isArray(localCode)) {
        const entries = Object.entries(localCode as Record<string, unknown>).slice(0, 30);
        await Promise.all(
          entries.map(async ([itemId, code]) => {
            if (!SAFE_ITEM_ID.test(itemId) || typeof code !== "string" || !code.trim()) return;
            const codeRef = userRef.collection("savedCode").doc(itemId);
            const existing = await codeRef.get();
            if (!existing.exists) {
              await codeRef.set({
                ownerId: identity.uid,
                itemId,
                code: code.slice(0, 20_000),
                updatedAt: FieldValue.serverTimestamp(),
              });
            }
          })
        );
      }

      const snapshot = await readSnapshot(identity);
      res.json({ profile: snapshot.profile, progress: snapshot.progress });
    })
  );

  app.get(
    "/api/learning",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      res.json(await readSnapshot(identity));
    })
  );

  app.put(
    "/api/learning/progress",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      const { db } = getFirebaseServices();
      await db
        .collection("users")
        .doc(identity.uid)
        .collection("progress")
        .doc("main")
        .set(
          {
            ownerId: identity.uid,
            ...normalizeProgress(req.body),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      res.sendStatus(204);
    })
  );

  app.put(
    "/api/learning/saved-code",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      const itemId = safeString(req.body?.itemId, 64);
      const code = typeof req.body?.code === "string" ? req.body.code : null;
      if (!SAFE_ITEM_ID.test(itemId) || code === null || code.length > 20_000) {
        throw new ApiError("Saved code is invalid.", 400);
      }
      const { db } = getFirebaseServices();
      await db
        .collection("users")
        .doc(identity.uid)
        .collection("savedCode")
        .doc(itemId)
        .set({
          ownerId: identity.uid,
          itemId,
          code,
          updatedAt: FieldValue.serverTimestamp(),
        });
      res.sendStatus(204);
    })
  );

  app.post(
    "/api/learning/activity",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      const kind = safeString(req.body?.kind, 16);
      const itemId = safeString(req.body?.itemId, 64);
      if (!ACTIVITY_KINDS.has(kind) || !SAFE_ITEM_ID.test(itemId)) {
        throw new ApiError("Activity details are invalid.", 400);
      }
      const id = `${kind}-${itemId}-${Date.now()}`.slice(0, 128);
      const { db } = getFirebaseServices();
      await db
        .collection("users")
        .doc(identity.uid)
        .collection("activity")
        .doc(id)
        .set({
          ownerId: identity.uid,
          kind,
          itemId,
          title: safeString(req.body?.title, 120, "Python Milestone"),
          xpEarned: clampInt(req.body?.xpEarned, 0, 5000),
          createdAt: FieldValue.serverTimestamp(),
        });
      res.sendStatus(204);
    })
  );

  app.put(
    "/api/learning/daily-goal",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      const dailyGoalMinutes = clampInt(req.body?.dailyGoalMinutes, 5, 240);
      const { db } = getFirebaseServices();
      await db.collection("users").doc(identity.uid).set(
        {
          dailyGoalMinutes,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      res.sendStatus(204);
    })
  );

  app.post(
    "/api/learning/reset",
    route(async (req, res) => {
      const identity = await getIdentity(req);
      const { db } = getFirebaseServices();
      const userRef = db.collection("users").doc(identity.uid);
      await userRef.collection("progress").doc("main").set({
        ownerId: identity.uid,
        xp: 0,
        streakDays: 0,
        lastActiveDate: "",
        completedLessons: [],
        completedChallenges: [],
        completedQuizzes: [],
        completedProjects: [],
        updatedAt: FieldValue.serverTimestamp(),
      });

      for (const collectionName of ["savedCode", "activity"]) {
        const collectionRef = userRef.collection(collectionName);
        while (true) {
          const page = await collectionRef.limit(400).get();
          if (page.empty) break;
          const batch = db.batch();
          page.docs.forEach((document) => batch.delete(document.ref));
          await batch.commit();
        }
      }
      res.sendStatus(204);
    })
  );
}
