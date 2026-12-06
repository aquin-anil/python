# Contributing to PyStep

PyStep is an **open-source project** licensed under the [MIT License](./LICENSE). **Anyone is welcome to edit, improve, fork, and contribute!** Whether you want to add new Python lessons, improve explanations, expand the in-browser Python engine, or polish the UI, your contributions are appreciated.

---

## Ways Anyone Can Contribute

- **Edit or Add Lessons & Quizzes**: Update `src/data/curriculum.ts` with clearer plain-English explanations, new challenges, or additional mini projects.
- **Enhance the In-Browser Python Engine**: Extend `src/engine/pythonInterpreter.ts` and `src/engine/challengeRunner.ts` with new Python built-ins or syntax support.
- **Improve UI & Accessibility**: Refine components in `src/components/`.
- **Fix Bugs & Write Tests**: Add unit tests in `src/engine/python.test.ts` or report issues on GitHub.

---

## Step-by-Step Guide to Editing & Submitting Changes

1. **Fork & Clone**
   ```bash
   git clone https://github.com/<your-username>/<your-repo>.git
   cd <your-repo>
   npm install
   ```

2. **Create a Feature Branch**
   ```bash
   git checkout -b feat/your-improvement
   ```

3. **Make Your Edits**
   - Run the local app on `http://localhost:3000`:
     ```bash
     npm run dev
     ```

4. **Verify Before Opening a Pull Request**
   All existing tests, TypeScript checks, and production build must pass:
   ```bash
   npx tsx --test src/engine/python.test.ts
   npm run lint
   npm run build
   ```

5. **Commit & Open a Pull Request**
   ```bash
   git add .
   git commit -m "feat: describe your improvement"
   git push origin feat/your-improvement
   ```
   Open a Pull Request on GitHub against `main` using the PR template.

---

## Editing Lessons Safely

Every lesson in `src/data/curriculum.ts` is automatically verified by `src/engine/python.test.ts`:
- `exampleCode` is executed to verify zero runtime errors.
- `challenge.solutionCode` is run against all `challenge.testCases` and `requiredKeywords`.
- Each chapter's `project.solutionCode` is run against all `project.testCases`.

Running `npx tsx --test src/engine/python.test.ts` ensures every lesson and project works right out of the box.
