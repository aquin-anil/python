import React, { useRef, useState } from "react";
import { Play, RotateCcw, CheckCircle2, XCircle, Sparkles, Terminal, CornerDownLeft } from "lucide-react";
import type { PythonErrorInfo } from "../engine/pythonInterpreter";
import type { ChallengeEvalResult } from "../engine/challengeRunner";

interface CodeEditorPanelProps {
  code: string;
  onChange: (newCode: string) => void;
  onRun: () => void;
  onReset?: () => void;
  onCheckSolution?: () => void;
  checkLabel?: string;
  output: string;
  error: PythonErrorInfo | null;
  needsInputPrompt: string | null;
  onSubmitInput: (value: string) => void;
  evalResult?: ChallengeEvalResult | null;
  onAskTutorAboutError?: (errorText: string) => void;
  fileName?: string;
  hasRunOnce?: boolean;
}

const PY_KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "break", "class", "continue",
  "def", "del", "elif", "else", "except", "finally", "for", "from",
  "global", "if", "import", "in", "is", "lambda", "not", "or",
  "pass", "raise", "return", "try", "while",
]);

const PY_BUILTINS = new Set([
  "print", "input", "len", "int", "float", "str", "bool", "list",
  "dict", "set", "tuple", "range", "sum", "min", "max", "abs",
  "round", "sorted", "enumerate", "zip", "type", "super", "isinstance",
]);

function highlightPythonLine(line: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < line.length) {
    // Comment
    if (line[i] === "#") {
      nodes.push(
        <span key={key++} className="text-slate-500 italic">
          {line.slice(i)}
        </span>
      );
      break;
    }

    // String (with optional f/r prefix)
    const isPrefixedStr =
      (line[i] === "f" || line[i] === "F" || line[i] === "r" || line[i] === "R") &&
      (line[i + 1] === '"' || line[i + 1] === "'");
    if (isPrefixedStr || line[i] === '"' || line[i] === "'") {
      const prefix = isPrefixedStr ? line[i] : "";
      const quoteStart = isPrefixedStr ? i + 1 : i;
      const q = line[quoteStart];
      let j = quoteStart + 1;
      while (j < line.length) {
        if (line[j] === "\\" && j + 1 < line.length) {
          j += 2;
        } else if (line[j] === q) {
          j++;
          break;
        } else {
          j++;
        }
      }
      if (prefix) {
        nodes.push(
          <span key={key++} className="text-sky-400">
            {prefix}
          </span>
        );
      }
      nodes.push(
        <span key={key++} className="text-emerald-300">
          {line.slice(quoteStart, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[0-9._]/.test(line[j])) j++;
      nodes.push(
        <span key={key++} className="text-amber-300">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Words
    if (/[A-Za-z_]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (PY_KEYWORDS.has(word)) {
        nodes.push(
          <span key={key++} className="text-violet-400 font-medium">
            {word}
          </span>
        );
      } else if (PY_BUILTINS.has(word)) {
        nodes.push(
          <span key={key++} className="text-sky-300">
            {word}
          </span>
        );
      } else {
        nodes.push(
          <span key={key++} className="text-slate-100">
            {word}
          </span>
        );
      }
      i = j;
      continue;
    }

    // Punctuation / spaces
    nodes.push(
      <span key={key++} className="text-slate-300">
        {line[i]}
      </span>
    );
    i++;
  }

  return nodes.length > 0 ? nodes : [<span key="empty">&nbsp;</span>];
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  code,
  onChange,
  onRun,
  onReset,
  onCheckSolution,
  checkLabel = "Check Solution",
  output,
  error,
  needsInputPrompt,
  onSubmitInput,
  evalResult,
  onAskTutorAboutError,
  fileName = "main.py",
  hasRunOnce = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [inputDraft, setInputDraft] = useState("");

  const lines = code.split("\n");

  const handleScroll = () => {
    if (!textareaRef.current) return;
    const { scrollTop, scrollLeft } = textareaRef.current;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = scrollTop;
      highlightRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onRun();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = code.slice(0, start) + "    " + code.slice(end);
      onChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
      return;
    }
    if (e.key === "Enter") {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const lineStart = code.lastIndexOf("\n", start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const leadingSpaces = currentLine.match(/^ */)?.[0] ?? "";
      const extraIndent = currentLine.trimEnd().endsWith(":") ? "    " : "";
      if (leadingSpaces || extraIndent) {
        e.preventDefault();
        const insert = "\n" + leadingSpaces + extraIndent;
        const updated = code.slice(0, start) + insert + code.slice(end);
        onChange(updated);
        requestAnimationFrame(() => {
          if (textareaRef.current) {
            const pos = start + insert.length;
            textareaRef.current.selectionStart = pos;
            textareaRef.current.selectionEnd = pos;
          }
        });
      }
    }
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitInput(inputDraft);
    setInputDraft("");
  };

  return (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-[#0F1522] overflow-hidden">
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#121826] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs font-medium text-slate-300 truncate">
            {fileName}
          </span>
          <span className="text-xs text-slate-500 hidden sm:inline whitespace-nowrap">
            Python 3
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
              title="Reset code to starter template"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Run Code</span>
          </button>
          {onCheckSolution && (
            <button
              type="button"
              onClick={onCheckSolution}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{checkLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Editor Surface */}
      <div className="relative flex h-[280px] sm:h-[320px] bg-[#0B0F17] font-mono text-[13px] leading-6">
        {/* Line numbers */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 shrink-0 select-none overflow-hidden border-r border-slate-800/80 bg-[#0D121D] py-3 pr-2.5 text-right text-slate-600 tabular-nums"
        >
          {lines.map((_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        {/* Highlighted code + Editable textarea */}
        <div className="relative flex-1 overflow-hidden">
          <pre
            ref={highlightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-3 font-mono text-[13px] leading-6"
          >
            {lines.map((line, idx) => (
              <div key={idx}>{highlightPythonLine(line)}</div>
            ))}
          </pre>
          <textarea
            ref={textareaRef}
            aria-label="Python code editor"
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="code-input relative z-10 h-full w-full resize-none overflow-auto bg-transparent p-3 font-mono text-[13px] leading-6 text-transparent caret-emerald-400 focus:outline-none selection:bg-sky-500/30"
          />
        </div>
      </div>

      {/* Output Console */}
      <div className="border-t border-slate-800 bg-[#101624]">
        <div className="flex items-center justify-between border-b border-slate-800/70 px-4 py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Terminal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Output Console</span>
          </div>
          <span className="text-[11px] text-slate-500">Ctrl+Enter to run</span>
        </div>

        <div
          aria-live="polite"
          data-testid="python-console-output"
          className="min-h-[120px] max-h-[220px] overflow-y-auto p-4 font-mono text-[13px] leading-6"
        >
          {!hasRunOnce && !output && !error && !needsInputPrompt && !evalResult ? (
            <p className="text-slate-500 font-sans text-xs">
              Click <span className="text-slate-300 font-medium">Run Code</span> to see what your Python program prints.
            </p>
          ) : (
            <div className="space-y-3">
              {output && (
                <pre className="whitespace-pre-wrap break-words text-slate-100">{output}</pre>
              )}

              {hasRunOnce && !output && !error && !needsInputPrompt && (
                <p className="text-slate-500 font-sans text-xs">
                  Program finished with no printed output. Add print(...) to display a value.
                </p>
              )}

              {needsInputPrompt !== null && (
                <form
                  onSubmit={handleInputSubmit}
                  className="flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-950/30 px-3 py-2"
                >
                  <label htmlFor="console-stdin-input" className="text-xs text-sky-300 shrink-0 font-sans">
                    Input needed:
                  </label>
                  <input
                    id="console-stdin-input"
                    type="text"
                    value={inputDraft}
                    onChange={(e) => setInputDraft(e.target.value)}
                    placeholder="Type answer and press Enter..."
                    autoFocus
                    className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400 shrink-0"
                  >
                    <span>Send</span>
                    <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  </button>
                </form>
              )}

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 p-3 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-rose-300">
                        {error.type} on line {error.line}
                      </p>
                      <p className="text-xs text-rose-200/90 font-sans">{error.message}</p>
                    </div>
                    {onAskTutorAboutError && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutorAboutError(
                            `${error.type} on line ${error.line}: ${error.message}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap shrink-0 font-sans"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Explain Error</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {evalResult && (
                <div className="space-y-2 pt-1 border-t border-slate-800/80 font-sans">
                  <p
                    className={`text-xs font-semibold ${
                      evalResult.allPassed ? "text-emerald-400" : "text-amber-300"
                    }`}
                  >
                    {evalResult.allPassed
                      ? "All checks passed! Great job."
                      : "Almost there! Check the test details below:"}
                  </p>
                  <ul className="space-y-1.5">
                    {evalResult.results.map((r) => (
                      <li
                        key={r.id}
                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                          r.passed
                            ? "border-emerald-500/25 bg-emerald-950/20 text-emerald-200"
                            : "border-rose-500/25 bg-rose-950/20 text-rose-200"
                        }`}
                      >
                        {r.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-medium">{r.label}</div>
                          {!r.passed && (
                            <div className="text-[11px] text-slate-300 font-mono">
                              Expected: {r.expected} · Got: {r.actual}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
