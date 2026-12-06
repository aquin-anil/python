import React, { useState } from "react";
import { Award, CheckCircle2, Flame, Lock, RotateCcw, Trophy } from "lucide-react";
import { ALL_LESSONS, ALL_PROJECTS } from "../data/curriculum";
import { BADGES, getLevelInfo, type UserProgress } from "../utils/gamification";

interface ProgressViewProps {
  progress: UserProgress;
  onResetProgress: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  progress,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const levelInfo = getLevelInfo(progress.xp);
  const unlockedCount = BADGES.filter((b) => b.isUnlocked(progress)).length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-white">
            Your Learning Progress
          </h1>
          <p className="text-sm text-slate-300">
            Progress is saved automatically in your browser so you can pick up right where you left off.
          </p>
        </div>

        <div className="shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#121826] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-1.5">
              <span className="text-xs text-rose-200">Clear all XP & badges?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded px-2 py-1 text-xs text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Level & Stats Overview */}
      <section className="rounded-xl border border-slate-800 bg-[#121826] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10">
              <Trophy className="h-7 w-7 text-amber-400" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-xs text-amber-300 font-medium tabular-nums">
                Level {levelInfo.level} · {progress.xp} Total XP
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {levelInfo.title}
              </h2>
            </div>
          </div>

          <div className="w-full md:w-80 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>Next Level Progress</span>
              <span>
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-800 pt-5">
          <div className="space-y-1">
            <div className="text-xs text-slate-400">Daily Streak</div>
            <div className="flex items-center gap-1.5 font-display text-xl font-bold text-white tabular-nums">
              <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>{progress.streakDays} {progress.streakDays === 1 ? "day" : "days"}</span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-slate-400">Lessons Completed</div>
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {progress.completedLessons.length} / {ALL_LESSONS.length}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-slate-400">Challenges Solved</div>
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {progress.completedChallenges.length} / {ALL_LESSONS.length}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-slate-400">Mini Projects</div>
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {progress.completedProjects.length} / {ALL_PROJECTS.length}
            </div>
          </div>
        </div>
      </section>

      {/* Badges Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">
            Achievement Badges
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {unlockedCount} of {BADGES.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BADGES.map((badge) => {
            const unlocked = badge.isUnlocked(progress);
            const accentColors = {
              emerald: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
              amber: "border-amber-500/35 bg-amber-500/10 text-amber-300",
              sky: "border-sky-500/35 bg-sky-500/10 text-sky-300",
              violet: "border-violet-500/35 bg-violet-500/10 text-violet-300",
            }[badge.accent];

            return (
              <article
                key={badge.id}
                className={`rounded-xl border p-5 space-y-3 transition-colors ${
                  unlocked
                    ? "border-slate-700 bg-[#121826]"
                    : "border-slate-800/70 bg-[#0F1522] opacity-75"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                      unlocked
                        ? accentColors
                        : "border-slate-800 bg-[#0B0F17] text-slate-500"
                    }`}
                  >
                    {unlocked ? (
                      <Award className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      unlocked ? "text-emerald-400" : "text-slate-500"
                    }`}
                  >
                    {unlocked && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{unlocked ? "Unlocked" : "Locked"}</span>
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-white">
                    {badge.name}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  Goal: {badge.criteriaText}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
