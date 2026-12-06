import { runPython } from "./pythonInterpreter";

export interface TestCase {
  id: string;
  label: string;
  inputs?: string[];
  /** Code appended after the student's code to test functions/classes/variables */
  testCode?: string;
  expectedOutput?: string;
  /** Checks that specific substrings appear in output (case-sensitive) */
  expectedIncludes?: string[];
  /** Checks variable values in global scope after execution */
  expectedVars?: Record<string, unknown>;
}

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  errorMessage?: string;
}

export interface ChallengeEvalResult {
  allPassed: boolean;
  results: TestCaseResult[];
}

function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export function evaluateChallenge(
  studentCode: string,
  testCases: TestCase[],
  requiredKeywords?: string[]
): ChallengeEvalResult {
  if (!studentCode.trim()) {
    return {
      allPassed: false,
      results: [
        {
          id: "empty",
          label: "Write some Python code first",
          passed: false,
          expected: "Working Python solution",
          actual: "(Editor is empty)",
        },
      ],
    };
  }

  const results: TestCaseResult[] = [];

  for (const tc of testCases) {
    const combinedCode = tc.testCode ? `${studentCode}\n\n${tc.testCode}` : studentCode;
    const runRes = runPython(combinedCode, {
      inputs: tc.inputs ?? [],
      echoInputInOutput: false,
    });

    if (runRes.needsInputPrompt !== null) {
      results.push({
        id: tc.id,
        label: tc.label,
        passed: false,
        expected: tc.expectedOutput ?? "Program completes without waiting for extra input",
        actual: `Waiting for extra input: "${runRes.needsInputPrompt}"`,
      });
      continue;
    }

    if (runRes.error) {
      results.push({
        id: tc.id,
        label: tc.label,
        passed: false,
        expected: tc.expectedOutput ?? "No errors",
        actual: `${runRes.error.type}: ${runRes.error.message} (line ${runRes.error.line})`,
        errorMessage: `${runRes.error.type}: ${runRes.error.message} (line ${runRes.error.line})`,
      });
      continue;
    }

    const actualNorm = normalizeOutput(runRes.output);
    let passed = true;
    let expectedDesc = "";

    if (tc.expectedOutput !== undefined) {
      const expectedNorm = normalizeOutput(tc.expectedOutput);
      expectedDesc = expectedNorm;
      if (actualNorm !== expectedNorm) {
        passed = false;
      }
    }

    if (tc.expectedIncludes && tc.expectedIncludes.length > 0) {
      expectedDesc = tc.expectedIncludes.join(", ");
      for (const snippet of tc.expectedIncludes) {
        if (!actualNorm.includes(snippet)) {
          passed = false;
        }
      }
    }

    if (tc.expectedVars) {
      for (const [varName, expectedVal] of Object.entries(tc.expectedVars)) {
        const actualVal = runRes.globals[varName];
        if (JSON.stringify(actualVal) !== JSON.stringify(expectedVal)) {
          passed = false;
          expectedDesc = `${varName} = ${JSON.stringify(expectedVal)}`;
        }
      }
    }

    results.push({
      id: tc.id,
      label: tc.label,
      passed,
      expected: expectedDesc || "Passes test",
      actual: actualNorm || "(no output)",
    });
  }

  if (requiredKeywords && requiredKeywords.length > 0) {
    const missing = requiredKeywords.filter((kw) => !studentCode.includes(kw));
    if (missing.length > 0) {
      results.push({
        id: "structure-check",
        label: `Uses required Python feature (${missing.join(", ")})`,
        passed: false,
        expected: `Code includes ${missing.join(", ")}`,
        actual: "Missing expected keyword or syntax",
      });
    }
  }

  return {
    allPassed: results.length > 0 && results.every((r) => r.passed),
    results,
  };
}
