import React, { useState } from "react";
import { runPython, type PythonErrorInfo } from "../engine/pythonInterpreter";
import { CodeEditorPanel } from "./CodeEditorPanel";
import { AiTutorPanel } from "./AiTutorPanel";

interface TemplateItem {
  id: string;
  label: string;
  code: string;
}

const TEMPLATES: TemplateItem[] = [
  {
    id: "hello",
    label: "Hello & Input",
    code: `# Try editing this code and clicking Run Code!
name = input("What is your name? ")
print(f"Welcome to Python, {name}!")
print("2 + 3 =", 2 + 3)`,
  },
  {
    id: "loops",
    label: "Loops & Lists",
    code: `shopping = ["apples", "bread", "coffee"]
for i, item in enumerate(shopping, 1):
    print(f"{i}. {item.title()}")`,
  },
  {
    id: "functions",
    label: "Functions",
    code: `def celsius_to_fahrenheit(c):
    return (c * 9 / 5) + 32

for temp in [0, 20, 30]:
    f = celsius_to_fahrenheit(temp)
    print(f"{temp}C = {f}F")`,
  },
  {
    id: "oop",
    label: "Classes (OOP)",
    code: `class Player:
    def __init__(self, name, score=0):
        self.name = name
        self.score = score

    def add_points(self, pts):
        self.score += pts
        print(f"{self.name} now has {self.score} points!")

p = Player("Alex", 10)
p.add_points(25)`,
  },
];

export const PlaygroundView: React.FC = () => {
  const [selectedTemplate, setSelectedTemplate] = useState("hello");
  const [code, setCode] = useState(TEMPLATES[0].code);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<PythonErrorInfo | null>(null);
  const [needsInputPrompt, setNeedsInputPrompt] = useState<string | null>(null);
  const [inputQueue, setInputQueue] = useState<string[]>([]);
  const [hasRunOnce, setHasRunOnce] = useState(false);
  const [pendingErrorExplain, setPendingErrorExplain] = useState<string | null>(null);

  const executeCode = (inputsToUse: string[]) => {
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

  const handlePickTemplate = (tpl: TemplateItem) => {
    setSelectedTemplate(tpl.id);
    setCode(tpl.code);
    setOutput("");
    setError(null);
    setNeedsInputPrompt(null);
    setInputQueue([]);
    setHasRunOnce(false);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Python Practice Lab
          </h1>
          <p className="text-sm text-slate-300">
            Experiment freely. Write any Python code, test ideas, or ask the AI Tutor for help.
          </p>
        </div>

        <div
          role="group"
          aria-label="Starter code templates"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#121826] p-1"
        >
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handlePickTemplate(tpl)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTemplate === tpl.id
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7">
          <CodeEditorPanel
            code={code}
            onChange={setCode}
            onRun={handleRun}
            onReset={() => {
              const cur = TEMPLATES.find((t) => t.id === selectedTemplate) ?? TEMPLATES[0];
              handlePickTemplate(cur);
            }}
            output={output}
            error={error}
            needsInputPrompt={needsInputPrompt}
            onSubmitInput={handleSubmitInput}
            onAskTutorAboutError={(errText) => setPendingErrorExplain(errText)}
            fileName="playground.py"
            hasRunOnce={hasRunOnce}
          />
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121826] p-5">
          <AiTutorPanel
            lessonTitle="Open Python Practice Lab"
            code={code}
            latestError={error}
            pendingErrorExplain={pendingErrorExplain}
            onClearPendingError={() => setPendingErrorExplain(null)}
          />
        </section>
      </div>
    </main>
  );
};
