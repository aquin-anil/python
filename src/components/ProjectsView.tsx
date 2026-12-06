import React from "react";
import { ArrowRight, CheckCircle2, FolderGit2 } from "lucide-react";
import { CURRICULUM } from "../data/curriculum";
import type { UserProgress } from "../utils/gamification";

interface ProjectsViewProps {
  progress: UserProgress;
  onSelectProject: (projectId: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  progress,
  onSelectProject,
}) => {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white">
          Real-World Mini Projects
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
          Apply each chapter by building something useful—from a restaurant tip calculator to an object-oriented bank account system.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CURRICULUM.map((chapter) => {
          const proj = chapter.project;
          const isDone = progress.completedProjects.includes(proj.id);

          return (
            <article
              key={proj.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#121826] p-6 space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    <span>Chapter {chapter.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{chapter.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{proj.xpReward} XP</span>
                  </div>
                  {isDone && (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Completed</span>
                    </span>
                  )}
                </div>

                <h2 className="font-display text-xl font-bold text-white">
                  {proj.title}
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {proj.realWorldScenario}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-400 tabular-nums">
                  {proj.steps.length} guided steps
                </span>
                <button
                  type="button"
                  onClick={() => onSelectProject(proj.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
                >
                  <span>{isDone ? "Open Project" : "Start Building"}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
};
