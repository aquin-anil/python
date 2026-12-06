import test from "node:test";
import assert from "node:assert/strict";
import { runPython } from "./pythonInterpreter";
import { evaluateChallenge } from "./challengeRunner";
import { ALL_LESSONS, ALL_PROJECTS } from "../data/curriculum";
import {
  getLevelInfo,
  updateStreak,
  createInitialProgress,
  BADGES,
  mergeUserProgress,
  isValidFirebaseId,
  sanitizeIdList,
} from "../utils/gamification";

test("Python interpreter handles basic print, math, and variables", () => {
  const res = runPython(`
x = 10
y = 3
print(x + y, x // y, x % y, x ** 2)
`);
  assert.equal(res.error, null);
  assert.equal(res.output.trim(), "13 3 1 100");
});

test("Python interpreter handles f-strings, format specs, and slicing", () => {
  const res = runPython(`
name = "Python"
price = 12.5
print(f"{name[::-1]} costs \${price:.2f}")
`);
  assert.equal(res.error, null);
  assert.equal(res.output.trim(), "nohtyP costs $12.50");
});

test("Python interpreter handles closures, default args, list comprehensions, and lambdas", () => {
  const res = runPython(`
def make_mult(k=2):
    return lambda x: x * k

triple = make_mult(3)
nums = [triple(i) for i in range(4) if i > 0]
print(nums)
`);
  assert.equal(res.error, null);
  assert.equal(res.output.trim(), "[3, 6, 9]");
});

test("Python interpreter handles OOP inheritance and super()", () => {
  const res = runPython(`
class Vehicle:
    def __init__(self, wheels):
        self.wheels = wheels

class Bike(Vehicle):
    def __init__(self, brand):
        super().__init__(2)
        self.brand = brand
    def show(self):
        return f"{self.brand}:{self.wheels}"

b = Bike("Trek")
print(b.show())
`);
  assert.equal(res.error, null);
  assert.equal(res.output.trim(), "Trek:2");
});

test("Python interpreter catches infinite loops cleanly", () => {
  const res = runPython(`
while True:
    pass
`, { maxSteps: 500 });
  assert.ok(res.error !== null);
  assert.equal(res.error.type, "TimeoutError");
});

test("Every lesson exampleCode runs without errors", () => {
  for (const lesson of ALL_LESSONS) {
    const sampleInputs = lesson.id === "ch1-l4" ? ["Alex", "25"] : ["5", "10"];
    const res = runPython(lesson.exampleCode, { inputs: sampleInputs });
    assert.equal(
      res.error,
      null,
      `Lesson ${lesson.id} exampleCode failed: ${res.error?.type} ${res.error?.message}`
    );
  }
});

test("Every lesson challenge solution passes all its test cases", () => {
  for (const lesson of ALL_LESSONS) {
    const evalRes = evaluateChallenge(
      lesson.challenge.solutionCode,
      lesson.challenge.testCases,
      lesson.challenge.requiredKeywords
    );
    assert.equal(
      evalRes.allPassed,
      true,
      `Lesson ${lesson.id} solution failed: ${JSON.stringify(evalRes.results)}`
    );
  }
});

test("Every mini-project solution passes all its test cases", () => {
  for (const project of ALL_PROJECTS) {
    const evalRes = evaluateChallenge(project.solutionCode, project.testCases);
    assert.equal(
      evalRes.allPassed,
      true,
      `Project ${project.id} solution failed: ${JSON.stringify(evalRes.results)}`
    );
  }
});

test("Gamification calculates levels, streaks, and badges accurately", () => {
  const lvl1 = getLevelInfo(0);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.progressPercent, 0);

  const lvl2 = getLevelInfo(225);
  assert.equal(lvl2.level, 2);
  assert.equal(lvl2.currentLevelXp, 75);
  assert.equal(lvl2.progressPercent, 50);

  let prog = createInitialProgress();
  prog = updateStreak(prog, "2026-12-01");
  assert.equal(prog.streakDays, 1);
  prog = updateStreak(prog, "2026-12-01");
  assert.equal(prog.streakDays, 1);
  prog = updateStreak(prog, "2026-12-02");
  assert.equal(prog.streakDays, 2);
  prog = updateStreak(prog, "2026-12-05");
  assert.equal(prog.streakDays, 1);

  prog.completedLessons.push("ch1-l1");
  assert.equal(BADGES[0].isUnlocked(prog), true);
});

test("Cloud/local progress merge and ID sanitization stay bounded and deduplicated", () => {
  assert.equal(isValidFirebaseId("ch1-l1"), true);
  assert.equal(isValidFirebaseId("bad/id"), false);
  assert.deepEqual(sanitizeIdList(["ch1-l1", "ch1-l1", "bad/id", "ch1-l2"]), ["ch1-l1", "ch1-l2"]);

  const local = {
    ...createInitialProgress(),
    xp: 120,
    streakDays: 2,
    lastActiveDate: "2026-12-02",
    completedLessons: ["ch1-l1", "ch1-l2"],
    savedCode: { "ch1-l1": "print(1)", "ch1-l2": "x = 2" },
  };
  const remote = {
    ...createInitialProgress(),
    xp: 200,
    streakDays: 1,
    lastActiveDate: "2026-12-01",
    completedLessons: ["ch1-l1", "ch1-l3"],
    savedCode: { "ch1-l1": "print(99)" },
  };

  const merged = mergeUserProgress(local, remote);
  assert.equal(merged.xp, 200);
  assert.equal(merged.streakDays, 2);
  assert.equal(merged.lastActiveDate, "2026-12-02");
  assert.deepEqual(merged.completedLessons, ["ch1-l1", "ch1-l3", "ch1-l2"]);
  assert.equal(merged.savedCode["ch1-l1"], "print(99)");
  assert.equal(merged.savedCode["ch1-l2"], "x = 2");
});
