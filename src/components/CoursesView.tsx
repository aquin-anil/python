import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, CheckCircle2, FolderGit2, Flame, Trophy, BookOpen, Code2 } from "lucide-react";
import { CURRICULUM, ALL_LESSONS, type Chapter } from "../data/curriculum";
import { getLevelInfo, type UserProgress } from "../utils/gamification";
import { GoogleIcon } from "./GoogleIcon";

interface CoursesViewProps {
  progress: UserProgress;
  isAuthenticated: boolean;
  guestUnlocked: boolean;
  isSigningIn: boolean;
  onStartWithGoogle: () => void;
  onContinueAsGuest: () => void;
  onSelectLesson: (lessonId: string) => void;
  onSelectProject: (projectId: string) => void;
  onOpenPlayground: () => void;
  nextLessonId: string;
}

type LevelFilter = "All" | "Absolute Beginner" | "Beginner" | "Intermediate" | "Advanced";

export const CoursesView: React.FC<CoursesViewProps> = ({
  progress,
  isAuthenticated,
  guestUnlocked,
  isSigningIn,
  onStartWithGoogle,
  onContinueAsGuest,
  onSelectLesson,
  onSelectProject,
  onOpenPlayground,
  nextLessonId,
}) => {
  const [filter, setFilter] = useState<LevelFilter>("All");
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const levelInfo = getLevelInfo(progress.xp);
  const completedCount = progress.completedLessons.length;
  const totalLessons = ALL_LESSONS.length;

  const filteredChapters: Chapter[] =
    filter === "All"
      ? CURRICULUM
      : CURRICULUM.filter((ch) => ch.level === filter);

  const filters: LevelFilter[] = [
    "All",
    "Absolute Beginner",
    "Beginner",
    "Intermediate",
    "Advanced",
  ];

  const hasStarted = completedCount > 0 || progress.xp > 0;
  const isUnlocked = isAuthenticated || guestUnlocked;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6 py-2">
          <p className="text-xs font-medium tracking-wide text-emerald-400">
            Free Interactive Python Curriculum · Step by Step
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
            Learn Python in plain English, one small step at a time.
          </h1>
          <p className="max-w-xl text-base text-slate-300 leading-relaxed">
            Built for complete beginners with zero coding background. Read simple real-life examples, run real Python code right here, solve quick challenges, and build projects you can actually use.
          </p>

          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              {isUnlocked ? (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectLesson(nextLessonId)}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
                  >
                    <span>{hasStarted ? "Continue Learning" : "Start Lesson 1.1"}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenPlayground}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#121826] px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <Code2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>Open Practice Lab</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={onStartWithGoogle}
                    className="inline-flex items-center gap-2.5 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <GoogleIcon className="h-4 w-4 shrink-0" />
                    <span>{isSigningIn ? "Connecting to Google..." : "Sign in with Google to Start"}</span>
                    <ArrowRight className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onContinueAsGuest}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#121826] px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <span>Preview as Guest</span>
                  </button>
                </>
              )}
            </div>

            {!isAuthenticated && (
              <p className="text-xs text-slate-400">
                Sign in with Google to save your XP, daily streak, and Python code across every device.
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-64 sm:h-72 lg:h-full min-h-[260px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#121826]">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_python_learning_1796226233089.jpg"
                alt="Isometric illustration of glowing gold and emerald Python code blocks"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#121826] to-[#0B0F17] p-6 text-center">
                <Code2 className="h-10 w-10 text-emerald-400 mb-3" aria-hidden="true" />
                <p className="font-display text-lg font-semibold text-white">Interactive Python Studio</p>
                <p className="text-xs text-slate-400 mt-1">Write, run, and master Python step by step</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Progress Strip */}
      <section
        aria-label="Learning progress summary"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 rounded-xl border border-slate-800 bg-[#121826]"
      >
        <div className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Current Level</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            Level {levelInfo.level}
          </div>
          <p className="text-xs text-slate-400">{levelInfo.title}</p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>Total Experience</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            {progress.xp} XP
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to next level
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Daily Streak</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            {progress.streakDays} {progress.streakDays === 1 ? "Day" : "Days"}
          </div>
          <p className="text-xs text-slate-400">
            {progress.streakDays > 0 ? "Active today" : "Complete a lesson to start"}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Lessons Done</span>
          </div>
          <div className="font-display text-2xl font-bold text-white tabular-nums">
            {completedCount} / {totalLessons}
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            {progress.completedProjects.length} / {CURRICULUM.length} mini projects
          </p>
        </div>
      </section>

      {/* Course Roadmap & Level Filter */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">
              Python Learning Path
            </h2>
            <p className="text-sm text-slate-400">
              Pick any lesson to start, or follow chapters 1 through 5 in order.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter chapters by difficulty level"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#121826] p-1"
          >
            {filters.map((lvl) => {
              const active = filter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setFilter(lvl)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-8">
          {filteredChapters.map((chapter) => {
            const chDone = chapter.lessons.filter((l) =>
              progress.completedLessons.includes(l.id)
            ).length;
            const chPercent = Math.round((chDone / chapter.lessons.length) * 100);
            const projectDone = progress.completedProjects.includes(chapter.project.id);

            return (
              <motion.article
                key={chapter.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-xl border border-slate-800 bg-[#121826] overflow-hidden"
              >
                {/* Chapter Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 px-6 py-5">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-medium text-emerald-400">
                        Chapter {chapter.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{chapter.level}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {chDone} of {chapter.lessons.length} lessons
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">
                      {chapter.title}
                    </h3>
                    <p className="text-sm text-slate-300 max-w-2xl">
                      {chapter.description}
                    </p>
                  </div>

                  <div className="w-full md:w-44 shrink-0 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span>Chapter Progress</span>
                      <span>{chPercent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${chPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Lesson Rows */}
                <div className="divide-y divide-slate-800/70">
                  {chapter.lessons.map((lesson) => {
                    const isDone = progress.completedLessons.includes(lesson.id);
                    const isChallengeDone = progress.completedChallenges.includes(lesson.id);
                    const isQuizDone = progress.completedQuizzes.includes(lesson.id);

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onSelectLesson(lesson.id)}
                        className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-slate-800/40 focus-visible:outline-none focus-visible:bg-slate-800/60"
                      >
                        <div className="flex items-start sm:items-center gap-4 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums ${
                              isDone
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                : "border-slate-700 bg-[#0B0F17] text-slate-400"
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                            ) : (
                              lesson.number
                            )}
                          </span>

                          <div className="min-w-0 space-y-0.5">
                            <div className="font-display text-sm sm:text-base font-semibold text-white truncate">
                              {lesson.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                              <span className="tabular-nums">{lesson.durationMinutes} min</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{lesson.xpReward} XP</span>
                              {isChallengeDone && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-emerald-400">Challenge passed</span>
                                </>
                              )}
                              {isQuizDone && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-sky-400">Quiz done</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 shrink-0 whitespace-nowrap">
                          <span>{isDone ? "Review" : "Start"}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}

                  {/* Chapter Mini Project Row */}
                  <button
                    type="button"
                    onClick={() => onSelectProject(chapter.project.id)}
                    className="flex w-full items-center justify-between gap-4 bg-[#151C2C] px-6 py-4 text-left transition-colors hover:bg-slate-800/60 focus-visible:outline-none focus-visible:bg-slate-800/70"
                  >
                    <div className="flex items-start sm:items-center gap-4 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          projectDone
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-display text-sm sm:text-base font-semibold text-white truncate">
                          Mini Project: {chapter.project.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>Real-world build</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{chapter.project.xpReward} XP</span>
                          {projectDone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-400">Completed</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 shrink-0 whitespace-nowrap">
                      <span>{projectDone ? "Open Build" : "Build Project"}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
