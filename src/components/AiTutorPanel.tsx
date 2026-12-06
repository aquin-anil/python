import React, { useState, useEffect } from "react";
import { Send, Sparkles, HelpCircle, BookOpen, AlertCircle } from "lucide-react";
import type { PythonErrorInfo } from "../engine/pythonInterpreter";

interface TutorMessage {
  role: "user" | "assistant";
  text: string;
}

interface AiTutorPanelProps {
  lessonTitle: string;
  challengeGoal?: string;
  code: string;
  latestError: PythonErrorInfo | null;
  pendingErrorExplain?: string | null;
  onClearPendingError?: () => void;
}

function renderFormattedLines(text: string): React.ReactNode {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
      {blocks.map((block, bIdx) => {
        if (block.trim().startsWith("```")) {
          const cleaned = block
            .trim()
            .replace(/^```[a-zA-Z]*\n?/, "")
            .replace(/```$/, "");
          return (
            <pre
              key={bIdx}
              className="overflow-x-auto rounded-lg border border-slate-700/80 bg-[#0B0F17] p-3 font-mono text-xs text-emerald-300"
            >
              {cleaned}
            </pre>
          );
        }
        const lines = block.split("\n");
        return (
          <div key={bIdx} className="space-y-1">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="text-emerald-400 mt-1" aria-hidden="true">•</span>
                    <span>{renderInlineCode(trimmed.slice(2))}</span>
                  </div>
                );
              }
              return <p key={lIdx}>{renderInlineCode(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

function renderInlineCode(line: string): React.ReactNode[] {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-amber-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const AiTutorPanel: React.FC<AiTutorPanelProps> = ({
  lessonTitle,
  challengeGoal,
  code,
  latestError,
  pendingErrorExplain,
  onClearPendingError,
}) => {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const askTutor = async (
    mode: "explain_error" | "hint" | "ask" | "explain_code",
    userDisplayLabel: string,
    customQuestion?: string,
    errorOverride?: string
  ) => {
    setApiError(null);
    const nextHistory: TutorMessage[] = [
      ...messages,
      { role: "user", text: userDisplayLabel },
    ];
    setMessages(nextHistory);
    setIsLoading(true);

    try {
      const errString =
        errorOverride ??
        (latestError ? `${latestError.type} on line ${latestError.line}: ${latestError.message}` : "");

      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          question: customQuestion,
          code,
          error: errString,
          lessonTitle,
          challengeGoal,
          history: messages.slice(-6),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setApiError(data.error || "Could not get an answer from the AI Tutor.");
        return;
      }

      setMessages([...nextHistory, { role: "assistant", text: data.reply }]);
    } catch {
      setApiError("Network issue while contacting the AI Tutor. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (pendingErrorExplain) {
      void askTutor(
        "explain_error",
        `Explain this error: ${pendingErrorExplain}`,
        undefined,
        pendingErrorExplain
      );
      onClearPendingError?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingErrorExplain]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    setQuestion("");
    void askTutor("ask", trimmed, trimmed);
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="space-y-1.5">
        <h3 className="font-display text-base font-semibold text-white">
          AI Python Tutor
        </h3>
        <p className="text-xs text-slate-400">
          Stuck or seeing a red error? Ask me anything in plain English and I will guide you step by step.
        </p>
      </div>

      {/* Quick beginner actions */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => askTutor("hint", "Give me a hint for this challenge")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <HelpCircle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>Give Me a Hint</span>
        </button>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => askTutor("explain_code", "Explain my code line by line")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>Explain My Code</span>
        </button>

        {latestError && (
          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              askTutor(
                "explain_error",
                `Explain ${latestError.type} on line ${latestError.line}`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
            <span>Explain Current Error</span>
          </button>
        )}
      </div>

      {/* Conversation list */}
      <div className="flex-1 min-h-[200px] max-h-[340px] overflow-y-auto rounded-xl border border-slate-800 bg-[#0B0F17] p-3.5 space-y-3">
        {messages.length === 0 && !isLoading && (
          <div className="text-xs text-slate-500 space-y-2 py-4 text-center">
            <p className="text-slate-400 font-medium">No messages yet.</p>
            <p>Click one of the helper buttons above, or ask a question below like &ldquo;Why do we use quotes here?&rdquo;</p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`rounded-lg p-3 ${
              msg.role === "user"
                ? "ml-6 border border-slate-800 bg-slate-900/90 text-xs text-slate-200"
                : "mr-2 border border-emerald-500/20 bg-emerald-950/15"
            }`}
          >
            <div className="mb-1 text-[11px] font-semibold text-slate-400">
              {msg.role === "user" ? "You" : "Python Tutor"}
            </div>
            {msg.role === "user" ? (
              <p className="text-xs text-slate-200">{msg.text}</p>
            ) : (
              renderFormattedLines(msg.text)
            )}
          </div>
        ))}

        {isLoading && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
            Thinking of a simple explanation...
          </div>
        )}
      </div>

      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Ask question form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="ai-tutor-question" className="sr-only">
          Ask Python Tutor a question
        </label>
        <input
          id="ai-tutor-question"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything in simple words..."
          className="flex-1 rounded-lg border border-slate-700/80 bg-[#0B0F17] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isLoading || !question.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
};
