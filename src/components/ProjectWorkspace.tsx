import React, { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Sparkles, ListChecks } from "lucide-react";
import { ALL_PROJECTS, getProjectById } from "../data/curriculum";
import { runPython, type PythonErrorInfo } from "../engine/pythonInterpreter";
import { evaluateChallenge, type ChallengeEvalResult } from "../engine/challengeRunner";
import type { UserProgress } from "../utils/gamification";
import { CodeEditorPanel } from "./CodeEditorPanel";
import { AiTutorPanel } from "./AiTutorPanel";

interface ProjectWorkspaceProps {
  projectId: string;
  progress: UserProgress;
  onBack: () => void;
  onSaveCode: (projectId: string, code: string) => void;
  onCompleteProject: (projectId: string, xp: number) => void;
}

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  projectId,
  progress,
  onBack,
  onSaveCode,
  onCompleteProject,
}) => {
  const project = getProjectById(projectId) ?? ALL_PROJECTS[0];
  const [code, setCode] = useState(progress.savedCode[project.id] ?? project.starterCode);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<PythonErrorInfo | null>(null);
  const [needsInputPrompt, setNeedsInputPrompt] = useState<string | null>(null);
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [hasRunOnce, setHasRunOnce] = useState(false);
  const [evalResult, setEvalResult] = useState<ChallengeEvalResult | null>(null);
  const [tab, setTab] = useState<"guide" | "tutor">("guide");
  const [pendingErrorExplain, setPendingErrorExplain] = useState<string | null>(null);

  useEffect(() => {
    setCode(progress.savedCode[project.id] ?? project.starterCode);
    setOutput("");
    setError(null);
    setNeedsInputPrompt(null);
    setInputQueue([]);
    setHasRunOnce(false);
    setEvalResult(null);
    setTab("guide");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    onSaveCode(project.id, newCode);
  };

  const executeCode = (inputsToUse: string[]) => {
    setEvalResult(null);
    const res = runPython(code, {
      inputs: inputsToUse,
      echoInputInOutput: true,
    });
    setHasRunOnce(true);
    setOutput(res.output);
    setError(res.error);
    setNeedsInputPrompt(res.needsInputPrompt);
  };

  const handleRun = () => {
    setInputQueue([]);
    executeCode([]);
  };

  const handleSubmitInput = (val: string) => {
    const next = [...inputQueue, val];
    setInputQueue(next);
    executeCode(next);
  };

  const handleCheckProject = () => {
    const res = evaluateChallenge(code, project.testCases);
    setEvalResult(res);
    setHasRunOnce(true);

    const preview = runPython(code, {
      inputs: project.testCases[0]?.inputs ?? [],
      echoInputInOutput: true,
    });
    setOutput(preview.output);
    setError(preview.error);
    setNeedsInputPrompt(null);

    if (res.allPassed) {
      onCompleteProject(project.id, project.xpReward);
    }
  };

  const isDone = progress.completedProjects.includes(project.id);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Projects</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="text-amber-400 font-medium">Mini Project</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.xpReward} XP</span>
              {isDone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Completed
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {project.title}
            </h1>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121826] overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-800 bg-[#0F1522] p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setTab("guide")}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                tab === "guide" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ListChecks className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Project Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("tutor")}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                tab === "tutor" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>AI Tutor</span>
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-5 max-h-[650px] overflow-y-auto">
            {tab === "guide" ? (
              <>
                <div className="space-y-2">
                  <h2 className="font-display text-base font-semibold text-white">
                    What You Are Building
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {project.realWorldScenario}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-slate-300">
                    Build Checklist
                  </h3>
                  <ul className="space-y-2.5">
                    {project.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                        <span className="font-mono text-xs text-emerald-400 mt-1 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handleCheckProject}
                  className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
                >
                  Verify & Complete Project
                </button>
              </>
            ) : (
              <AiTutorPanel
                lessonTitle={`Mini Project: ${project.title}`}
                challengeGoal={project.realWorldScenario}
                code={code}
                latestError={error}
                pendingErrorExplain={pendingErrorExplain}
                onClearPendingError={() => setPendingErrorExplain(null)}
              />
            )}
          </div>
        </section>

        <section className="lg:col-span-7">
          <CodeEditorPanel
            code={code}
            onChange={handleCodeChange}
            onRun={handleRun}
            onReset={() => {
              handleCodeChange(project.starterCode);
              setOutput("");
              setError(null);
              setEvalResult(null);
              setHasRunOnce(false);
            }}
            onCheckSolution={handleCheckProject}
            checkLabel="Verify Project"
            output={output}
            error={error}
            needsInputPrompt={needsInputPrompt}
            onSubmitInput={handleSubmitInput}
            evalResult={evalResult}
            onAskTutorAboutError={(errText) => {
              setPendingErrorExplain(errText);
              setTab("tutor");
            }}
            fileName={`${project.id.replace("-", "_")}.py`}
            hasRunOnce={hasRunOnce}
          />
        </section>
      </div>
    </main>
  );
};
