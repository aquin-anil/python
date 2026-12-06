import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { ALL_LESSONS, ALL_PROJECTS, getLessonById, getProjectById } from "./data/curriculum";
import {
  BADGES,
  clearProgress,
  loadActivityHistory,
  loadDailyGoalMinutes,
  loadProgress,
  saveActivityHistory,
  saveDailyGoalMinutes,
  saveProgress,
  updateStreak,
  type ActivityKind,
  type LearningActivity,
  type UserProgress,
} from "./utils/gamification";
import { useAuth } from "./contexts/AuthContext";
import {
  bootstrapAndSyncUser,
  recordCloudActivity,
  resetCloudProgress,
  saveCloudCode,
  saveCloudProgress,
  subscribeUserLearningData,
  updateCloudDailyGoal,
  type UserProfileData,
} from "./services/learningSync";
import { TopBar, type AppView } from "./components/TopBar";
import { DashboardView } from "./components/DashboardView";
import { CoursesView } from "./components/CoursesView";
import { LessonWorkspace } from "./components/LessonWorkspace";
import { ProjectsView } from "./components/ProjectsView";
import { ProjectWorkspace } from "./components/ProjectWorkspace";
import { PlaygroundView } from "./components/PlaygroundView";
import { ProgressView } from "./components/ProgressView";
import { LoginModal } from "./components/LoginModal";

export default function App() {
  const { user, authReady, getAuthToken, signOutUser } = useAuth();

  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activities, setActivities] = useState<LearningActivity[]>(() =>
    loadActivityHistory()
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(() =>
    loadDailyGoalMinutes()
  );
  const [cloudProfile, setCloudProfile] = useState<UserProfileData | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [guestUnlocked, setGuestUnlocked] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("autostart") === "1";
  });
  const [pendingAction, setPendingAction] = useState<
    | { type: "lesson"; id: string }
    | { type: "project"; id: string }
    | { type: "playground" }
    | null
  >(null);

  const [activeView, setActiveView] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") return "lesson";
    if (params.get("view") === "dashboard") return "dashboard";
    return "courses";
  });
  const [activeLessonId, setActiveLessonId] = useState<string>(ALL_LESSONS[0].id);
  const [activeProjectId, setActiveProjectId] = useState<string>(ALL_PROJECTS[0].id);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isAuthenticated = Boolean(user && user.emailVerified);
  const isLearningUnlocked = isAuthenticated || guestUnlocked;

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const dailyGoalRef = useRef(dailyGoalMinutes);
  dailyGoalRef.current = dailyGoalMinutes;

  const codeSyncTimers = useRef<Record<string, number>>({});

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveActivityHistory(activities);
  }, [activities]);

  useEffect(() => {
    saveDailyGoalMinutes(dailyGoalMinutes);
  }, [dailyGoalMinutes]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Bootstrap and subscribe to Firestore when user is authenticated & verified
  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified) {
      setCloudProfile(null);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const initSync = async () => {
      const { profile, progress: merged } = await bootstrapAndSyncUser(
        user,
        progressRef.current,
        dailyGoalRef.current,
        getAuthToken
      );
      if (cancelled) return;

      setCloudProfile(profile);
      setDailyGoalMinutes(profile.dailyGoalMinutes);
      setProgress(merged);

      unsubscribe = subscribeUserLearningData(user.uid, {
        onUserProfile: (p) => {
          if (cancelled) return;
          setCloudProfile(p);
          setDailyGoalMinutes(p.dailyGoalMinutes);
        },
        onProgress: (remote) => {
          if (cancelled) return;
          setProgress((prev) => ({
            ...prev,
            ...remote,
            savedCode: prev.savedCode,
          }));
        },
        onSavedCode: (remoteMap) => {
          if (cancelled) return;
          setProgress((prev) => ({
            ...prev,
            savedCode: {
              ...prev.savedCode,
              ...remoteMap,
            },
          }));
        },
        onActivities: (items) => {
          if (cancelled) return;
          setActivities(items);
        },
        onError: (error) => {
          if (cancelled) return;
          setToastMessage(error.message);
        },
      }, getAuthToken);
    };

    void initSync();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [authReady, user, getAuthToken]);

  const nextUnfinishedLessonId = useMemo(() => {
    const firstPending = ALL_LESSONS.find(
      (l) => !progress.completedChallenges.includes(l.id)
    );
    return firstPending?.id ?? ALL_LESSONS[0].id;
  }, [progress.completedChallenges]);

  const pushActivity = (kind: ActivityKind, itemId: string, title: string, xpEarned: number) => {
    const localItem: LearningActivity = {
      id: `${kind}-${itemId}-${Date.now()}`,
      kind,
      itemId,
      title,
      xpEarned,
      createdAtIso: new Date().toISOString(),
    };
    setActivities((prev) => [localItem, ...prev].slice(0, 25));

    if (user && user.emailVerified) {
      void recordCloudActivity(kind, itemId, title, xpEarned, getAuthToken);
    }
  };

  const applyReward = (
    updater: (prev: UserProgress) => { next: UserProgress; rewardText?: string }
  ) => {
    let nextSnapshot: UserProgress | null = null;
    setProgress((prev) => {
      const prevUnlocked = new Set(
        BADGES.filter((b) => b.isUnlocked(prev)).map((b) => b.id)
      );
      const { next, rewardText } = updater(prev);
      if (next === prev) return prev;
      const withStreak = updateStreak(next);
      nextSnapshot = withStreak;

      const newlyUnlocked = BADGES.find(
        (b) => !prevUnlocked.has(b.id) && b.isUnlocked(withStreak)
      );

      if (newlyUnlocked) {
        setToastMessage(`Badge unlocked: ${newlyUnlocked.name}!`);
      } else if (rewardText) {
        setToastMessage(rewardText);
      }

      return withStreak;
    });

    if (nextSnapshot && user && user.emailVerified) {
      void saveCloudProgress(nextSnapshot, getAuthToken);
    }
  };

  const handleSaveCode = (itemId: string, code: string) => {
    setProgress((prev) => ({
      ...prev,
      savedCode: {
        ...prev.savedCode,
        [itemId]: code,
      },
    }));

    if (user && user.emailVerified) {
      const prevTimer = codeSyncTimers.current[itemId];
      if (prevTimer) {
        window.clearTimeout(prevTimer);
      }
      codeSyncTimers.current[itemId] = window.setTimeout(() => {
        void saveCloudCode(itemId, code, getAuthToken);
      }, 900);
    }
  };

  const handleCompleteLesson = (lessonId: string, xp: number) => {
    let unlockedNow = false;
    applyReward((prev) => {
      if (prev.completedLessons.includes(lessonId)) {
        return { next: prev };
      }
      unlockedNow = true;
      return {
        next: {
          ...prev,
          xp: prev.xp + xp,
          completedLessons: [...prev.completedLessons, lessonId],
        },
        rewardText: `Lesson practiced! +${xp} XP`,
      };
    });
    if (unlockedNow) {
      const lesson = getLessonById(lessonId);
      pushActivity("lesson", lessonId, lesson ? `${lesson.number}: ${lesson.title}` : lessonId, xp);
    }
  };

  const handleCompleteChallenge = (lessonId: string, xp: number) => {
    let unlockedNow = false;
    applyReward((prev) => {
      if (prev.completedChallenges.includes(lessonId)) {
        return { next: prev };
      }
      unlockedNow = true;
      return {
        next: {
          ...prev,
          xp: prev.xp + xp,
          completedChallenges: [...prev.completedChallenges, lessonId],
        },
        rewardText: `Challenge solved! +${xp} XP`,
      };
    });
    if (unlockedNow) {
      const lesson = getLessonById(lessonId);
      pushActivity(
        "challenge",
        lessonId,
        lesson ? lesson.challenge.title : lessonId,
        xp
      );
    }
  };

  const handleCompleteQuiz = (lessonId: string, xp: number) => {
    let unlockedNow = false;
    applyReward((prev) => {
      if (prev.completedQuizzes.includes(lessonId)) {
        return { next: prev };
      }
      unlockedNow = true;
      return {
        next: {
          ...prev,
          xp: prev.xp + xp,
          completedQuizzes: [...prev.completedQuizzes, lessonId],
        },
        rewardText: `Quiz completed! +${xp} XP`,
      };
    });
    if (unlockedNow) {
      const lesson = getLessonById(lessonId);
      pushActivity("quiz", lessonId, lesson ? `${lesson.title} Quiz` : lessonId, xp);
    }
  };

  const handleCompleteProject = (projectId: string, xp: number) => {
    let unlockedNow = false;
    applyReward((prev) => {
      if (prev.completedProjects.includes(projectId)) {
        return { next: prev };
      }
      unlockedNow = true;
      return {
        next: {
          ...prev,
          xp: prev.xp + xp,
          completedProjects: [...prev.completedProjects, projectId],
        },
        rewardText: `Mini Project completed! +${xp} XP`,
      };
    });
    if (unlockedNow) {
      const proj = getProjectById(projectId);
      pushActivity("project", projectId, proj ? proj.title : projectId, xp);
    }
  };

  const handleUpdateDailyGoal = (minutes: number) => {
    setDailyGoalMinutes(minutes);
    if (user && user.emailVerified) {
      void updateCloudDailyGoal(minutes, getAuthToken);
    }
    setToastMessage(`Daily goal updated to ${minutes} minutes.`);
  };

  const runPendingOrDefault = (
    action: { type: "lesson"; id: string } | { type: "project"; id: string } | { type: "playground" } | null
  ) => {
    if (action?.type === "lesson") {
      setActiveLessonId(action.id);
      setActiveView("lesson");
    } else if (action?.type === "project") {
      setActiveProjectId(action.id);
      setActiveView("project");
    } else if (action?.type === "playground") {
      setActiveView("playground");
    } else {
      setActiveLessonId(nextUnfinishedLessonId);
      setActiveView("lesson");
    }
    setPendingAction(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenLesson = (lessonId: string) => {
    if (!isLearningUnlocked) {
      setPendingAction({ type: "lesson", id: lessonId });
      setLoginModalOpen(true);
      return;
    }
    setActiveLessonId(lessonId);
    setActiveView("lesson");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenProject = (projectId: string) => {
    if (!isLearningUnlocked) {
      setPendingAction({ type: "project", id: projectId });
      setLoginModalOpen(true);
      return;
    }
    setActiveProjectId(projectId);
    setActiveView("project");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSignInStart = () => {
    sessionStorage.setItem("pystep:clerk-auth-started", "1");
    if (pendingAction) {
      sessionStorage.setItem("pystep:pending-action", JSON.stringify(pendingAction));
    } else {
      sessionStorage.removeItem("pystep:pending-action");
    }
  };

  useEffect(() => {
    if (
      !authReady ||
      !user?.emailVerified ||
      sessionStorage.getItem("pystep:clerk-auth-started") !== "1"
    ) {
      return;
    }

    sessionStorage.removeItem("pystep:clerk-auth-started");
    const rawAction = sessionStorage.getItem("pystep:pending-action");
    sessionStorage.removeItem("pystep:pending-action");

    let action: typeof pendingAction = null;
    if (rawAction) {
      try {
        const candidate = JSON.parse(rawAction);
        if (candidate?.type === "lesson" && getLessonById(candidate.id)) {
          action = { type: "lesson", id: candidate.id };
        } else if (candidate?.type === "project" && getProjectById(candidate.id)) {
          action = { type: "project", id: candidate.id };
        } else if (candidate?.type === "playground") {
          action = { type: "playground" };
        }
      } catch {
        action = null;
      }
    }

    setLoginModalOpen(false);
    setPendingAction(null);
    if (action?.type === "lesson") {
      setActiveLessonId(action.id);
      setActiveView("lesson");
    } else if (action?.type === "project") {
      setActiveProjectId(action.id);
      setActiveView("project");
    } else if (action?.type === "playground") {
      setActiveView("playground");
    } else {
      setActiveView("dashboard");
    }
    setToastMessage("Signed in. Your learning progress is syncing.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [authReady, user]);

  const handleContinueAsGuest = () => {
    setGuestUnlocked(true);
    setLoginModalOpen(false);
    runPendingOrDefault(pendingAction);
    setToastMessage("Guest preview unlocked. Progress saves in your browser.");
  };

  const handleResetProgress = () => {
    const fresh = clearProgress();
    setProgress(fresh);
    setActivities([]);
    if (user && user.emailVerified) {
      void resetCloudProgress(getAuthToken);
    }
    setToastMessage("Learning progress has been reset.");
  };

  const handleSignOut = async () => {
    await signOutUser();
    setGuestUnlocked(false);
    setToastMessage("Signed out. Guest progress remains saved in your browser.");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      <TopBar
        activeView={activeView}
        user={user}
        displayName={cloudProfile?.displayName}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenLogin={() => setLoginModalOpen(true)}
      />

      <div className="flex-1">
        {activeView === "dashboard" && (
          <DashboardView
            user={user}
            profile={cloudProfile}
            progress={progress}
            activities={activities}
            dailyGoalMinutes={dailyGoalMinutes}
            nextLessonId={nextUnfinishedLessonId}
            onUpdateDailyGoal={handleUpdateDailyGoal}
            onOpenLesson={handleOpenLesson}
            onOpenProject={handleOpenProject}
            onOpenPlayground={() => setActiveView("playground")}
            onOpenProgress={() => setActiveView("progress")}
            onOpenProjects={() => setActiveView("projects")}
            onOpenLogin={() => setLoginModalOpen(true)}
            onSignOut={() => void handleSignOut()}
          />
        )}

        {activeView === "courses" && (
          <CoursesView
            progress={progress}
            isAuthenticated={isAuthenticated}
            guestUnlocked={guestUnlocked}
            onOpenLogin={() => {
              setPendingAction({ type: "lesson", id: nextUnfinishedLessonId });
              setLoginModalOpen(true);
            }}
            onContinueAsGuest={handleContinueAsGuest}
            onSelectLesson={handleOpenLesson}
            onSelectProject={handleOpenProject}
            onOpenPlayground={() => setActiveView("playground")}
            nextLessonId={nextUnfinishedLessonId}
          />
        )}

        {activeView === "lesson" && (
          <LessonWorkspace
            lessonId={activeLessonId}
            progress={progress}
            onBackToCourses={() => setActiveView("courses")}
            onSelectLesson={handleOpenLesson}
            onSelectProject={handleOpenProject}
            onSaveCode={handleSaveCode}
            onCompleteLesson={handleCompleteLesson}
            onCompleteChallenge={handleCompleteChallenge}
            onCompleteQuiz={handleCompleteQuiz}
          />
        )}

        {activeView === "projects" && (
          <ProjectsView
            progress={progress}
            onSelectProject={handleOpenProject}
          />
        )}

        {activeView === "project" && (
          <ProjectWorkspace
            projectId={activeProjectId}
            progress={progress}
            onBack={() => setActiveView("projects")}
            onSaveCode={handleSaveCode}
            onCompleteProject={handleCompleteProject}
          />
        )}

        {activeView === "playground" && <PlaygroundView />}

        {activeView === "progress" && (
          <ProgressView
            progress={progress}
            onResetProgress={handleResetProgress}
          />
        )}
      </div>

      <footer className="border-t border-slate-800/80 py-6 mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>PyStep — Open-Source Python Academy · MIT License</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveView("dashboard")}
              className="hover:text-slate-300 transition-colors"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveView("courses")}
              className="hover:text-slate-300 transition-colors"
            >
              Curriculum
            </button>
            <button
              type="button"
              onClick={() => setActiveView("playground")}
              className="hover:text-slate-300 transition-colors"
            >
              Practice Lab
            </button>
            <button
              type="button"
              onClick={() => setActiveView("progress")}
              className="hover:text-slate-300 transition-colors"
            >
              Progress
            </button>
          </div>
        </div>
      </footer>

      <LoginModal
        open={loginModalOpen}
        onClose={() => {
          setLoginModalOpen(false);
          setPendingAction(null);
        }}
        onSignInStart={handleSignInStart}
        onContinueAsGuest={handleContinueAsGuest}
      />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-[#121826] px-4 py-3 text-sm font-medium text-emerald-200 shadow-lg"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
