<div align="center">

<img src="./src/assets/images/hero_python_learning_1796226233089.jpg" alt="PyStep — Interactive Python Learning Academy" width="100%" style="max-width: 820px; border-radius: 12px;" />

# PyStep — Interactive Python Learning Academy

**Learn Python in plain English, one small step at a time — with Google Sign-In cloud sync, a live in-browser Python engine, interactive challenges, real-world mini projects, and an AI coding tutor.**

[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-22C55E?style=for-the-badge)](./CONTRIBUTING.md)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-Tutor_API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

[Visual Tour](#-visual-tour) • [Architecture](#-system-architecture) • [Curriculum](#-5-chapter-curriculum) • [Python Engine](#-in-browser-python-engine) • [Quick Start](#-quick-start) • [Open Source & Contribute](#-open-source--contributing)

</div>

---

## ✨ Highlights

- **100% Open Source & Editable by Anyone (MIT License)** — Fork, edit lessons, customize the UI, extend the Python engine, or deploy your own academy freely. Pull Requests from anyone are welcome!
- **Google Sign-In to Start Learning** — One-click Google authentication via Firebase Auth creates a personal learner profile, merges any prior guest progress, and syncs XP, streaks, daily goals, and saved code across devices (with an optional local Guest Preview).
- **Zero-Setup In-Browser Python 3 Engine** — Custom pure-TypeScript Python interpreter executes code instantaneously in the browser with `input()` prompts, formatted tracebacks, and step-limit protection against infinite loops.
- **5-Chapter Beginner-to-Advanced Curriculum** — **20 plain-English lessons** and **5 real-world mini projects** with real-life analogies, line-by-line code walkthroughs, auto-graded coding challenges, and concept quizzes.
- **Beginner-Friendly AI Tutor** — Built-in Gemini tutor (`/api/tutor`) that explains errors gently, gives progressive hints without spoiling answers, and walks through code line by line.
- **Gamified Dashboard & Mastery Tracking** — Earn **2,250+ XP**, climb **8 learner levels**, maintain daily streaks with configurable study goals (`10m–45m/day`), and unlock **8 achievement badges**.

---

## 📸 Visual Tour

<table>
  <tr>
    <td width="50%">
      <h4 align="center">1. Courses Landing & Google Sign-In Entry</h4>
      <img src="./docs/screenshots/courses-google-signin.png" alt="PyStep Courses Landing with Google Sign-In CTA" width="100%" />
      <p align="center"><sub>Split hero with <b>Sign in with Google to Start</b>, guest preview option, live progress strip, and difficulty filters.</sub></p>
    </td>
    <td width="50%">
      <h4 align="center">2. Start Learning Authentication Gate</h4>
      <img src="./docs/screenshots/google-signin-modal.png" alt="PyStep Sign in with Google Modal" width="100%" />
      <p align="center"><sub>Prompts learners to sign in with Google before starting a lesson or project, preserving guest XP seamlessly.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h4 align="center">3. Split Lesson Workspace & Live Python Runner</h4>
      <img src="./docs/screenshots/lesson-workspace.png" alt="PyStep Split Lesson Workspace and Live Python Console" width="100%" />
      <p align="center"><sub>Plain-English guide, real-life analogy, line-by-line explanation, live editor, console output, and instant XP/badge rewards.</sub></p>
    </td>
    <td width="50%">
      <h4 align="center">4. Personalized Learner Dashboard</h4>
      <img src="./docs/screenshots/dashboard.png" alt="PyStep Personalized Learner Dashboard" width="100%" />
      <p align="center"><sub>Tracks level progress, XP, daily goal streak, chapter mastery matrix, recent activity feed, and unlocked badges.</sub></p>
    </td>
  </tr>
</table>

---

## 🧭 Learner Journey Flow

```mermaid
flowchart TD
    A[Visit PyStep] --> B{Signed in with Google?}
    B -- No --> C[Courses Overview & Hero]
    C --> D[Click 'Sign in with Google to Start' or Lesson]
    D --> E[Google OAuth Popup / Auth Gate]
    E -- Google Sign-In --> F[Merge Guest XP + Load Firestore Profile]
    E -- Preview as Guest --> G[Browser LocalStorage Mode]
    B -- Yes --> F
    F --> H[Personalized Dashboard & Next Lesson]
    G --> H

    H --> I[Lesson Workspace]
    I --> I1[1. Learn: Plain-English Guide + Run Example]
    I --> I2[2. Practice: Auto-Graded Coding Challenge]
    I --> I3[3. Quiz: Concept Check]
    I --> I4[4. AI Tutor: Hints & Error Explanations]

    I1 & I2 & I3 --> J[Earn XP + Update Streak + Unlock Badges]
    J --> K[Chapter Mini Project]
    K --> L[(Cloud Sync to Firestore)]
```

---

## 🏗 System Architecture

```mermaid
flowchart LR
    subgraph Client ["Browser SPA (React 19 + Vite + Tailwind v4)"]
        UI[Views: Courses, Lesson, Projects, Practice Lab, Dashboard, Progress]
        PY[Pure-TS Python Engine<br/>pythonInterpreter.ts & challengeRunner.ts]
        GAME[Gamification & Local Storage<br/>XP, Levels, Streaks, Badges]
        AUTH_CTX[AuthContext<br/>Google OAuth Popup]
        SYNC[learningSync.ts<br/>Real-time Listeners & Debounced Saves]
    end

    subgraph Server ["Node.js + Express (server.ts)"]
        API["POST /api/tutor"]
        HEALTH["GET /api/health"]
    end

    subgraph Cloud ["External Cloud Services"]
        FB_AUTH[(Firebase Auth<br/>Google Provider)]
        FS[(Cloud Firestore<br/>Hardened Owner Rules)]
        GEMINI[(Google Gemini API<br/>@google/genai)]
    end

    UI --> PY
    UI --> GAME
    UI --> AUTH_CTX
    UI --> SYNC
    UI -- "Error / Hint / Question" --> API
    API --> GEMINI
    AUTH_CTX <--> FB_AUTH
    SYNC <--> FS
```

---

## 📚 5-Chapter Curriculum

PyStep guides learners from `print("Hello, world!")` to Object-Oriented Programming and recursion across **20 lessons** and **5 hands-on mini projects**:

| Chapter | Level | Lessons | Mini Project | Chapter XP |
| :--- | :--- | :--- | :--- | :---: |
| **1. First Steps in Python** | Absolute Beginner | `1.1` `print()` · `1.2` Variables · `1.3` Numbers & Math · `1.4` f-Strings & `input()` | **Smart Restaurant Tip Calculator** | **330 XP** |
| **2. Making Decisions & Loops** | Beginner | `2.1` Booleans & Comparisons · `2.2` `if/elif/else` · `2.3` `for` & `range()` · `2.4` `while` & `break` | **Secret Number Guessing Game** | **410 XP** |
| **3. Storing Collections** | Intermediate | `3.1` Lists · `3.2` Loop & Slice Lists · `3.3` Dictionaries · `3.4` Tuples & Sets | **Daily Grocery & Budget Tracker** | **440 XP** |
| **4. Reusable Building Blocks** | Intermediate | `4.1` `def` Functions · `4.2` Parameters & `return` · `4.3` String Methods · `4.4` `try/except` | **Word & Reading-Time Analyzer** | **480 XP** |
| **5. Advanced Python & OOP** | Advanced | `5.1` Comprehensions & Lambdas · `5.2` Classes & Objects · `5.3` Inheritance & `super()` · `5.4` Recursion | **Mini Bank Account System (OOP)** | **590 XP** |

> Plus **+30 XP** per lesson quiz!

---

## 🐍 In-Browser Python Engine

PyStep ships a custom, dependency-free Python 3 interpreter in [`src/engine/pythonInterpreter.ts`](./src/engine/pythonInterpreter.ts) and automated challenge evaluator in [`src/engine/challengeRunner.ts`](./src/engine/challengeRunner.ts):

| Feature | Supported Capabilities |
| :--- | :--- |
| **Data Types & Structures** | `int`, `float`, `str` (slicing, methods, f-strings with format specs), `bool`, `list`, `dict`, `tuple`, `set` |
| **Control Flow** | `if` / `elif` / `else`, `for` loops, `while` loops, `break`, `continue`, `try` / `except` |
| **Functions & Functional** | `def`, default parameters, closures, `lambda`, list comprehensions with `if` filters, recursion |
| **Object-Oriented Python** | `class`, `__init__`, instance methods, `self`, single inheritance, `super()` |
| **Interactive & Safe** | Interactive `input()` prompt queue, structured error line numbers, configurable `maxSteps` loop guard |

---

## 🔐 Google Sign-In & Firestore Data Model

Authentication uses **Firebase Auth (Google OAuth)** via `signInWithPopup`, verified against hardened **Cloud Firestore Security Rules** ([`firestore.rules`](./firestore.rules)) and validated against [`firebase-blueprint.json`](./firebase-blueprint.json):

```text
/users/{userId}                        # Profile: uid, displayName, photoURL, dailyGoalMinutes
  ├── /progress/main                   # XP, streakDays, lastActiveDate, completed ID arrays
  ├── /savedCode/{itemId}              # Debounced code snapshots per lesson or mini project
  └── /activity/{activityId}           # Chronological milestone feed (lesson, challenge, quiz, project)
```

- **Owner-only access** with verified-email enforcement (`isVerifiedOwner(userId)`).
- **Schema & size validation** in security rules (bounded arrays, field allowlists, immutable audit fields, server timestamps).
- **Automatic guest-to-cloud merge** (`mergeUserProgress`) so learners never lose progress earned before signing in with Google.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** `20+`
- A **Firebase project** with Google Authentication & Firestore enabled (configured in `firebase-applet-config.json`)
- A **Gemini API key** (optional, required only for the AI Tutor backend endpoint `/api/tutor`)

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

### 3. Run Locally

```bash
# Start Express + Vite dev server on http://localhost:3000
npm run dev
```

### 4. Run Tests, Lint & Production Build

```bash
# Run Python engine, curriculum & gamification unit tests
npx tsx --test src/engine/python.test.ts

# Type-check TypeScript
npm run lint

# Build client bundle for production
npm run build

# Start production server
npm start
```

---

## 📁 Project Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/            # Bug report & lesson/feature GitHub templates
│   └── PULL_REQUEST_TEMPLATE.md   # Contributor pull request checklist
├── docs/screenshots/              # README visual previews
├── public/                        # Static favicon assets
├── src/
│   ├── assets/images/             # Hero illustration asset
│   ├── components/
│   │   ├── AiTutorPanel.tsx       # Gemini-powered beginner tutor UI
│   │   ├── CodeEditorPanel.tsx    # Python editor + console + input() prompt
│   │   ├── CoursesView.tsx        # Landing hero, progress strip, 5-chapter roadmap
│   │   ├── DashboardView.tsx      # Personalized KPIs, daily goal, activity & badges
│   │   ├── GoogleIcon.tsx         # Reusable Google OAuth brand icon
│   │   ├── LessonWorkspace.tsx    # Split Learn / Practice / Quiz / AI Tutor view
│   │   ├── LoginModal.tsx         # Google Sign-In & Guest preview modal
│   │   ├── PlaygroundView.tsx     # Free-form Practice Lab with starter templates
│   │   ├── ProgressView.tsx       # XP, level milestones, 8 badges & reset controls
│   │   ├── ProjectWorkspace.tsx   # Guided real-world mini project builder
│   │   ├── ProjectsView.tsx       # Mini projects gallery
│   │   └── TopBar.tsx             # Responsive header & Google account control
│   ├── contexts/AuthContext.tsx   # Firebase Google Auth provider & hooks
│   ├── data/curriculum.ts         # 5 chapters, 20 lessons, quizzes, 5 mini projects
│   ├── engine/
│   │   ├── challengeRunner.ts     # Automated test case & keyword grader
│   │   ├── pythonInterpreter.ts   # Pure-TS Python 3 interpreter
│   │   └── python.test.ts         # Node:test unit suite (10/10 tests)
│   ├── services/learningSync.ts   # Firestore bootstrap, real-time sync & activity log
│   ├── utils/gamification.ts      # Levels, streaks, badges, localStorage & merge logic
│   ├── App.tsx                    # Root app state, auth gate & view router
│   └── firebase.ts                # Firebase SDK init & structured error handler
├── CONTRIBUTING.md                # Open-source guide for editing & pull requests
├── LICENSE                        # MIT License (open for anyone to edit & reuse)
├── firebase-blueprint.json        # Entity & Firestore collection schemas
├── firestore.rules                # Hardened Firestore security rules
├── server.ts                      # Express server + Gemini AI Tutor proxy (/api/tutor)
└── package.json
```

---

## 🤝 Open Source & Contributing

**PyStep is completely open source under the [MIT License](./LICENSE) — anyone is free to fork, edit, customize, and contribute!**

Whether you're a teacher adapting lessons for your class, a developer improving the Python engine, or a learner fixing a typo:

1. **Fork** this repository on GitHub (or click **Edit** directly in GitHub on any file like [`src/data/curriculum.ts`](./src/data/curriculum.ts)).
2. Create your branch (`git checkout -b feat/my-edit`) and make your changes.
3. Verify your edits pass all lesson & engine tests (`npx tsx --test src/engine/python.test.ts` and `npm run lint`).
4. Open a **Pull Request** — see [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the full step-by-step guide.

---

## 📄 License

This project is open source and available under the **[MIT License](./LICENSE)**. Anyone can freely use, modify, edit, and distribute this project.

<div align="center">

Built with ❤️ as an open-source project for absolute beginners learning Python step by step.

</div>
