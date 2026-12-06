import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  Code2,
  Flame,
  FolderGit2,
  LogIn,
  LogOut,
  Trophy,
} from "lucide-react";
import type { AuthUser } from "../contexts/AuthContext";
import { ALL_LESSONS, ALL_PROJECTS, CURRICULUM, getLessonById } from "../data/curriculum";
import {
  BADGES,
  getLevelInfo,
  type LearningActivity,
  type UserProgress,
} from "../utils/gamification";
import type { UserProfileData } from "../services/learningSync";

interface DashboardViewProps {
  user: AuthUser | null;
  profile: UserProfileData | null;
  progress: UserProgress;
  activities: LearningActivity[];
  dailyGoalMinutes: number;
  nextLessonId: string;
  onUpdateDailyGoal: (minutes: number) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenPlayground: () => void;
  onOpenProgress: () => void;
  onOpenProjects: () => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

const GOAL_OPTIONS = [10, 15, 25, 45];

function formatActivityTime(iso: string): string {
  try {
    const dt = new Date(iso);
    const diffMs = Date.now() - dt.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "Recent";
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  profile,
  progress,
  activities,
  dailyGoalMinutes,
  nextLessonId,
  onUpdateDailyGoal,
  onOpenLesson,
  onOpenProject,
  onOpenPlayground,
  onOpenProgress,
  onOpenProjects,
  onOpenLogin,
  onSignOut,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const levelInfo = getLevelInfo(progress.xp);
  const nextLesson = getLessonById(nextLessonId) ?? ALL_LESSONS[0];
  const nextChapter = CURRICULUM.find((ch) =>
    ch.lessons.some((l) => l.id === nextLesson.id)
  );

  const totalMilestones =
    ALL_LESSONS.length * 3 + ALL_PROJECTS.length;
  const completedMilestones =
    progress.completedLessons.length +
    progress.completedChallenges.length +
    progress.completedQuizzes.length +
    progress.completedProjects.length;
  const overallPercent = Math.min(
    100,
    Math.round((completedMilestones / totalMilestones) * 100)
  );

  const unlockedBadges = BADGES.filter((b) => b.isUnlocked(progress));
  const lockedBadges = BADGES.filter((b) => !b.isUnlocked(progress));

  const displayName =
    profile?.displayName ||
    user?.displayName ||
    "Guest Learner";
  const photoURL = profile?.photoURL || user?.photoURL || "";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Personalized Greeting & Account Strip */}
      <section className="rounded-xl border border-slate-800 bg-[#121826] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          {photoURL && !avatarFailed ? (
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-14 w-14 rounded-xl border border-slate-700 object-cover shrink-0"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/10 font-display text-lg font-bold text-emerald-300">
              {initials || "PY"}
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              {user ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cloud Sync Active</span>
                </span>
              ) : (
                <span className="text-amber-300 font-medium">
                  Guest Mode (Saved in browser)
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Level {levelInfo.level} · {levelInfo.title}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-3xl font-bold text-white leading-tight">
              Welcome back, {displayName}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
          {/* Daily Study Goal Selector */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0F17] p-1">
            <span className="inline-flex items-center gap-1.5 pl-2 pr-1 text-xs text-slate-400 whitespace-nowrap">
              <Clock className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Daily Goal</span>
            </span>
            {GOAL_OPTIONS.map((mins) => {
              const active = dailyGoalMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdateDailyGoal(mins)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                    active
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {mins}m
                </button>
              );
            })}
          </div>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section
        aria-label="Dashboard key metrics"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 rounded-xl border border-slate-800 bg-[#121826]"
      >
        <div className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Current Level</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            Level {levelInfo.level}
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Level {levelInfo.level + 1}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Total Experience</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            {progress.xp} XP
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            {progress.completedChallenges.length} challenges · {progress.completedQuizzes.length} quizzes
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Active Streak</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            {progress.streakDays} {progress.streakDays === 1 ? "Day" : "Days"}
          </div>
          <p className="text-xs text-slate-400">
            Goal: {dailyGoalMinutes} min/day
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Course Mastery</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            {overallPercent}%
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            {progress.completedLessons.length}/{ALL_LESSONS.length} lessons · {progress.completedProjects.length}/{ALL_PROJECTS.length} projects
          </p>
        </div>
      </section>

      {/* Main Asymmetric Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Next Lesson + Chapter Mastery Matrix */}
        <div className="lg:col-span-7 space-y-6">
          {/* Next Recommended Step */}
          <section className="rounded-xl border border-slate-800 bg-[#121826] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-emerald-400">
                Recommended Next Step · Chapter {nextChapter?.number ?? 1}
              </div>
              <div className="text-xs text-slate-400 tabular-nums">
                {nextLesson.durationMinutes} min · +{nextLesson.xpReward} XP
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Lesson {nextLesson.number}: {nextLesson.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {nextLesson.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLesson(nextLesson.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
              >
                <span>
                  {progress.completedLessons.length > 0 ? "Continue Lesson" : "Start First Lesson"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenPlayground}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0B0F17] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
              >
                <Code2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Open Practice Lab</span>
              </button>
            </div>
          </section>

          {/* Chapter Mastery Table */}
          <section className="rounded-xl border border-slate-800 bg-[#121826] overflow-hidden">
            <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Chapter Mastery
                </h2>
                <p className="text-xs text-slate-400">
                  Track lessons, coding challenges, quizzes, and mini projects per chapter.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenProjects}
                className="text-xs font-medium text-amber-300 hover:text-amber-200 whitespace-nowrap"
              >
                All Projects
              </button>
            </div>

            <div className="divide-y divide-slate-800/80">
              {CURRICULUM.map((ch) => {
                const lessonsDone = ch.lessons.filter((l) =>
                  progress.completedLessons.includes(l.id)
                ).length;
                const challengesDone = ch.lessons.filter((l) =>
                  progress.completedChallenges.includes(l.id)
                ).length;
                const projectDone = progress.completedProjects.includes(ch.project.id);
                const totalSteps = ch.lessons.length * 2 + 1;
                const doneSteps = lessonsDone + challengesDone + (projectDone ? 1 : 0);
                const pct = Math.round((doneSteps / totalSteps) * 100);
                const targetLesson =
                  ch.lessons.find((l) => !progress.completedChallenges.includes(l.id)) ??
                  ch.lessons[0];

                return (
                  <div
                    key={ch.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/25 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-medium text-emerald-400">
                          Chapter {ch.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.level}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLesson(targetLesson.id)}
                        className="font-display text-sm sm:text-base font-semibold text-white hover:text-emerald-300 transition-colors text-left truncate block max-w-full"
                      >
                        {ch.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
                        <span>{lessonsDone}/{ch.lessons.length} lessons</span>
                        <span aria-hidden="true">·</span>
                        <span>{challengesDone}/{ch.lessons.length} challenges</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => onOpenProject(ch.project.id)}
                          className={
                            projectDone
                              ? "text-amber-300 hover:underline"
                              : "text-slate-400 hover:text-amber-300"
                          }
                        >
                          {projectDone ? "Project completed" : "Mini project ready"}
                        </button>
                      </div>
                    </div>

                    <div className="w-full sm:w-36 shrink-0 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                        <span>Mastery</span>
                        <span className="font-medium text-slate-200">{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 5 Columns: Recent Activity + Badges & Quick Actions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Recent Activity Feed */}
          <section className="rounded-xl border border-slate-800 bg-[#121826] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">
                Recent Learning Activity
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {activities.length} {activities.length === 1 ? "event" : "events"}
              </span>
            </div>

            {activities.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  No milestones recorded yet.
                </p>
                <p className="text-xs text-slate-400">
                  Run your first Python program, solve a challenge, or answer a quiz to see your progress history here.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenLesson(ALL_LESSONS[0].id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-700"
                >
                  <span>Start Lesson 1.1</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70 max-h-[340px] overflow-y-auto">
                {activities.slice(0, 10).map((act) => {
                  const kindLabel = {
                    lesson: "Lesson",
                    challenge: "Challenge",
                    quiz: "Quiz",
                    project: "Project",
                  }[act.kind];

                  const kindColor = {
                    lesson: "text-emerald-400",
                    challenge: "text-sky-400",
                    quiz: "text-amber-300",
                    project: "text-violet-300",
                  }[act.kind];

                  return (
                    <div
                      key={act.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <span className={`font-semibold ${kindColor}`}>
                            {kindLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatActivityTime(act.createdAtIso)}</span>
                        </div>
                        <div className="text-sm font-medium text-slate-100 truncate">
                          {act.title}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums shrink-0">
                        +{act.xpEarned} XP
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Badges & Achievements Card */}
          <section className="rounded-xl border border-slate-800 bg-[#121826] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  Badges
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenProgress}
                className="text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                View All ({unlockedBadges.length}/{BADGES.length})
              </button>
            </div>

            {unlockedBadges.length > 0 ? (
              <div className="space-y-2.5">
                {unlockedBadges.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B0F17] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {b.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {b.description}
                      </div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-800 bg-[#0B0F17] p-3.5 text-xs text-slate-300">
                Next badge: <span className="font-semibold text-white">{lockedBadges[0]?.name}</span> — {lockedBadges[0]?.criteriaText}.
              </div>
            )}

            <button
              type="button"
              onClick={onOpenProjects}
              className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-[#0F1522] px-4 py-3 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
            >
              <span className="inline-flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Explore Real-World Mini Projects</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </button>
          </section>
        </div>
      </div>
    </main>
  );
};
