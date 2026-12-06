import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Eye,
  Code2,
  BookOpen,
  Sparkles,
  CheckSquare,
} from "lucide-react";
import { ALL_LESSONS, getChapterForLesson, getLessonById } from "../data/curriculum";
import { runPython, type PythonErrorInfo } from "../engine/pythonInterpreter";
import { evaluateChallenge, type ChallengeEvalResult } from "../engine/challengeRunner";
import type { UserProgress } from "../utils/gamification";
import { CodeEditorPanel } from "./CodeEditorPanel";
import { AiTutorPanel } from "./AiTutorPanel";

interface LessonWorkspaceProps {
  lessonId: string;
  progress: UserProgress;
  onBackToCourses: () => void;
  onSelectLesson: (lessonId: string) => void;
  onSelectProject: (projectId: string) => void;
  onSaveCode: (lessonId: string, code: string) => void;
  onCompleteLesson: (lessonId: string, xp: number) => void;
  onCompleteChallenge: (lessonId: string, xp: number) => void;
  onCompleteQuiz: (lessonId: string, xp: number) => void;
}

type LeftTab = "learn" | "practice" | "quiz" | "tutor";

export const LessonWorkspace: React.FC<LessonWorkspaceProps> = ({
  lessonId,
  progress,
  onBackToCourses,
  onSelectLesson,
  onSelectProject,
  onSaveCode,
  onCompleteLesson,
  onCompleteChallenge,
  onCompleteQuiz,
}) => {
  const lesson = getLessonById(lessonId) ?? ALL_LESSONS[0];
  const chapter = getChapterForLesson(lesson.id);
  const lessonIndex = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLesson = lessonIndex > 0 ? ALL_LESSONS[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < ALL_LESSONS.length - 1 ? ALL_LESSONS[lessonIndex + 1] : null;

  const [activeTab, setActiveTab] = useState<LeftTab>("learn");
  const [code, setCode] = useState<string>(
    progress.savedCode[lesson.id] ?? lesson.exampleCode
  );
  const [output, setOutput] = useState("");
  const [error, setError] = useState<PythonErrorInfo | null>(null);
  const [needsInputPrompt, setNeedsInputPrompt] = useState<string | null>(null);
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [hasRunOnce, setHasRunOnce] = useState(false);
  const [evalResult, setEvalResult] = useState<ChallengeEvalResult | null>(null);

  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [pendingErrorExplain, setPendingErrorExplain] = useState<string | null>(null);

  // Sync editor when switching lessons
  useEffect(() => {
    const saved = progress.savedCode[lesson.id];
    setCode(saved ?? lesson.exampleCode);
    setActiveTab("learn");
    setOutput("");
    setError(null);
    setNeedsInputPrompt(null);
    setInputQueue([]);
    setHasRunOnce(false);
    setEvalResult(null);
    setShowHint(false);
    setShowSolution(false);
    setQuizAnswers({});
    setPendingErrorExplain(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const handleCodeChange = (newCode: string) => {
    setCode(newCode);
    onSaveCode(lesson.id, newCode);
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

    if (!res.error && res.needsInputPrompt === null) {
      onCompleteLesson(lesson.id, Math.round(lesson.xpReward * 0.4));
    }
  };

  const handleRun = () => {
    setInputQueue([]);
    executeCode([]);
  };

  const handleSubmitInput = (val: string) => {
    const updated = [...inputQueue, val];
    setInputQueue(updated);
    executeCode(updated);
  };

  const handleReset = () => {
    const target = activeTab === "practice" ? lesson.challenge.starterCode : lesson.exampleCode;
    handleCodeChange(target);
    setOutput("");
    setError(null);
    setNeedsInputPrompt(null);
    setEvalResult(null);
    setHasRunOnce(false);
  };

  const handleStartPractice = () => {
    setActiveTab("practice");
    if (!progress.savedCode[lesson.id] || code.trim() === lesson.exampleCode.trim()) {
      handleCodeChange(lesson.challenge.starterCode);
    }
    setOutput("");
    setError(null);
    setEvalResult(null);
  };

  const handleCheckSolution = () => {
    setActiveTab("practice");
    const result = evaluateChallenge(
      code,
      lesson.challenge.testCases,
      lesson.challenge.requiredKeywords
    );
    setEvalResult(result);
    setHasRunOnce(true);

    // Also run once to show clean stdout preview if no interactive input hangs
    const preview = runPython(code, {
      inputs: lesson.challenge.testCases[0]?.inputs ?? [],
      echoInputInOutput: true,
    });
    setOutput(preview.output);
    setError(preview.error);
    setNeedsInputPrompt(null);

    if (result.allPassed) {
      onCompleteLesson(lesson.id, Math.round(lesson.xpReward * 0.4));
      onCompleteChallenge(lesson.id, Math.round(lesson.xpReward * 0.6));
    }
  };

  const handleSelectQuizAnswer = (questionId: string, optionIdx: number) => {
    const updated = { ...quizAnswers, [questionId]: optionIdx };
    setQuizAnswers(updated);

    const allAnsweredCorrectly = lesson.quizzes.every(
      (q) => updated[q.id] === q.correctIndex
    );
    if (allAnsweredCorrectly) {
      onCompleteQuiz(lesson.id, 30);
    }
  };

  const handleAskTutorAboutError = (errText: string) => {
    setPendingErrorExplain(errText);
    setActiveTab("tutor");
  };

  const isLessonDone = progress.completedLessons.includes(lesson.id);
  const isChallengeDone = progress.completedChallenges.includes(lesson.id);
  const isQuizDone = progress.completedQuizzes.includes(lesson.id);

  const isLastLessonInChapter =
    chapter && chapter.lessons[chapter.lessons.length - 1]?.id === lesson.id;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      {/* Workspace Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToCourses}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Lessons</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="truncate">{chapter?.title}</span>
              <span aria-hidden="true">/</span>
              <span className="text-emerald-400 font-mono">Lesson {lesson.number}</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {lesson.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {prevLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id)}
              className="rounded-lg border border-slate-800 bg-[#121826] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
            >
              Previous
            </button>
          )}
          {isLastLessonInChapter && chapter ? (
            <button
              type="button"
              onClick={() => onSelectProject(chapter.project.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <span>Chapter Mini Project</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : nextLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <span>Next Lesson</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Lesson Guide, Challenge, Quiz, AI Tutor */}
        <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121826] overflow-hidden">
          {/* Segmented Tab Bar */}
          <div
            role="tablist"
            aria-label="Lesson sections"
            className="grid grid-cols-4 border-b border-slate-800 bg-[#0F1522] p-1.5 gap-1"
          >
            {(
              [
                { id: "learn", label: "Learn", icon: BookOpen, done: isLessonDone },
                { id: "practice", label: "Practice", icon: Code2, done: isChallengeDone },
                { id: "quiz", label: "Quiz", icon: CheckSquare, done: isQuizDone },
                { id: "tutor", label: "AI Tutor", icon: Sparkles, done: false },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      tab.done ? "text-emerald-400" : isActive ? "text-sky-400" : "text-slate-500"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 max-h-[680px] overflow-y-auto">
            {activeTab === "learn" && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{lesson.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{lesson.durationMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{lesson.xpReward} XP</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{lesson.summary}</p>
                </div>

                {/* Real-life Analogy */}
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <Lightbulb className="h-4 w-4" aria-hidden="true" />
                    <span>Real-Life Idea</span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {lesson.realLifeAnalogy}
                  </p>
                </div>

                {/* Simple English Explanation */}
                <div className="space-y-2.5">
                  <h2 className="font-display text-sm font-semibold text-white">
                    How It Works
                  </h2>
                  <ul className="space-y-2">
                    {lesson.simpleExplanation.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-300 leading-relaxed">
                        <span className="font-mono text-xs text-emerald-400 mt-1 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Line-by-Line Walkthrough */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-white">
                      Every Line Explained
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        handleCodeChange(lesson.exampleCode);
                        setOutput("");
                        setError(null);
                        setEvalResult(null);
                      }}
                      className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
                    >
                      Load example into editor
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {lesson.codeWalkthrough.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-800 bg-[#0B0F17] p-3 space-y-1.5"
                      >
                        <code className="block font-mono text-xs text-emerald-300 overflow-x-auto">
                          {item.line}
                        </code>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {item.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleStartPractice}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
                  >
                    <span>Next: Practice Challenge</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {activeTab === "practice" && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-white">
                      {lesson.challenge.title}
                    </h2>
                    {isChallengeDone && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Passed</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {lesson.challenge.goal}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-300">
                    Your Steps
                  </h3>
                  <ul className="space-y-2">
                    {lesson.challenge.instructions.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                        <span className="font-mono text-xs text-sky-400 mt-1 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCodeChange(lesson.challenge.starterCode)}
                    className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                  >
                    Load Starter Code
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 whitespace-nowrap"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{showHint ? "Hide Hint" : "Show Hint"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSolution((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{showSolution ? "Hide Solution" : "See Solution"}</span>
                  </button>
                </div>

                {showHint && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3.5 text-xs text-amber-100 leading-relaxed">
                    <span className="font-semibold text-amber-300">Hint: </span>
                    {lesson.challenge.hint}
                  </div>
                )}

                {showSolution && (
                  <div className="rounded-lg border border-slate-700 bg-[#0B0F17] p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">Example Solution</span>
                      <button
                        type="button"
                        onClick={() => handleCodeChange(lesson.challenge.solutionCode)}
                        className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                      >
                        Copy to Editor
                      </button>
                    </div>
                    <pre className="overflow-x-auto font-mono text-xs text-emerald-300">
                      {lesson.challenge.solutionCode}
                    </pre>
                  </div>
                )}

                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleRun}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
                  >
                    Test in Console
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("quiz")}
                    className="rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
                  >
                    Next: Quick Quiz
                  </button>
                </div>
              </div>
            )}

            {activeTab === "quiz" && (
              <div className="space-y-6">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-white">
                      Quick Check Quiz
                    </h2>
                    {isQuizDone && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Completed (+30 XP)</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    Pick the best answer for each question to earn bonus XP.
                  </p>
                </div>

                {lesson.quizzes.map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  const isAnswered = chosen !== undefined;
                  const isCorrect = chosen === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="space-y-3 rounded-xl border border-slate-800 bg-[#0B0F17] p-4"
                    >
                      <p className="text-sm font-medium text-white">
                        {qIdx + 1}. {q.question}
                      </p>

                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const selected = chosen === oIdx;
                          const rightOpt = oIdx === q.correctIndex;
                          let styleClass =
                            "border-slate-800 bg-[#121826] text-slate-200 hover:border-slate-700 hover:bg-slate-800/60";
                          if (isAnswered) {
                            if (rightOpt) {
                              styleClass =
                                "border-emerald-500/50 bg-emerald-500/15 text-emerald-200";
                            } else if (selected && !rightOpt) {
                              styleClass =
                                "border-rose-500/50 bg-rose-500/15 text-rose-200";
                            } else {
                              styleClass = "border-slate-800/60 bg-[#121826]/60 text-slate-500";
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => handleSelectQuizAnswer(q.id, oIdx)}
                              className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors ${styleClass}`}
                            >
                              <span>{opt}</span>
                              {isAnswered && rightOpt && (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                              )}
                              {isAnswered && selected && !rightOpt && (
                                <XCircle className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {isAnswered && (
                        <p
                          className={`text-xs leading-relaxed pt-1 ${
                            isCorrect ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {isCorrect ? "Correct: " : "Good try: "}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === "tutor" && (
              <AiTutorPanel
                lessonTitle={`Lesson ${lesson.number}: ${lesson.title}`}
                challengeGoal={lesson.challenge.goal}
                code={code}
                latestError={error}
                pendingErrorExplain={pendingErrorExplain}
                onClearPendingError={() => setPendingErrorExplain(null)}
              />
            )}
          </div>
        </section>

        {/* Right Pane: Interactive Python Editor & Output Console */}
        <section className="lg:col-span-7">
          <CodeEditorPanel
            code={code}
            onChange={handleCodeChange}
            onRun={handleRun}
            onReset={handleReset}
            onCheckSolution={handleCheckSolution}
            checkLabel="Check Solution"
            output={output}
            error={error}
            needsInputPrompt={needsInputPrompt}
            onSubmitInput={handleSubmitInput}
            evalResult={evalResult}
            onAskTutorAboutError={handleAskTutorAboutError}
            fileName={`lesson_${lesson.number.replace(".", "_")}.py`}
            hasRunOnce={hasRunOnce}
          />
        </section>
      </div>
    </main>
  );
};
