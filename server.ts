import dotenv from "dotenv";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { clerkMiddleware } from "@clerk/express";
import { registerLearningRoutes } from "./learning-api";

dotenv.config({ path: ".env.development.local", override: false });
dotenv.config({ override: false });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const rawApiKey = process.env.GEMINI_API_KEY?.trim() || "";
const hasValidEnvKey = Boolean(rawApiKey && rawApiKey !== "MY_GEMINI_API_KEY");

const ai = hasValidEnvKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

interface TutorRequestBody {
  mode?: "explain_error" | "hint" | "ask" | "explain_code";
  question?: string;
  code?: string;
  error?: string;
  lessonTitle?: string;
  challengeGoal?: string;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
}

const TUTOR_SYSTEM_INSTRUCTION = `You are a friendly, patient Python coding tutor for complete beginners who have never written code before.
Follow these strict rules in every answer:
1. Use VERY simple English. Use short sentences and everyday words.
2. Never use scary technical jargon without explaining it in 5 plain words first (for example, say "a variable is like a labeled box").
3. If the student has an error in their code:
   - Point out the exact line number or mistake gently.
   - Explain WHY it happened in simple everyday terms.
   - Show how to fix it clearly.
4. If the student asks for a HINT on a challenge:
   - Do NOT give away the full final solution immediately unless they ask again.
   - Give a small, clear next step and a tiny example.
5. Keep your answers concise, structured with short bullet points or short code snippets, and encouraging.`;

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(
    clerkMiddleware({
      publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
      secretKey: process.env.CLERK_SECRET_KEY,
    })
  );
  registerLearningRoutes(app);

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, tutorAvailable: Boolean(ai) });
  });

  app.post("/api/tutor", async (req: Request, res: Response) => {
    try {
      const body = req.body as TutorRequestBody;
      const mode = body.mode || "ask";
      const code = typeof body.code === "string" ? body.code.slice(0, 4000) : "";
      const errorText = typeof body.error === "string" ? body.error.slice(0, 1500) : "";
      const question = typeof body.question === "string" ? body.question.slice(0, 1000) : "";
      const lessonTitle = typeof body.lessonTitle === "string" ? body.lessonTitle.slice(0, 200) : "Python Practice";
      const challengeGoal = typeof body.challengeGoal === "string" ? body.challengeGoal.slice(0, 600) : "";

      if (!ai) {
        res.status(503).json({
          error: "The AI Tutor needs a GEMINI_API_KEY configured in Settings > Secrets to respond.",
        });
        return;
      }

      const historyText = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.text}`)
            .join("\n")
        : "";

      const promptParts: string[] = [];
      promptParts.push(`Lesson: ${lessonTitle}`);
      if (challengeGoal) {
        promptParts.push(`Current Challenge Goal: ${challengeGoal}`);
      }
      if (code.trim()) {
        promptParts.push(`Student's Python code:\n\`\`\`python\n${code}\n\`\`\``);
      }
      if (errorText.trim()) {
        promptParts.push(`Error message from Python:\n${errorText}`);
      }
      if (historyText) {
        promptParts.push(`Recent conversation:\n${historyText}`);
      }

      if (mode === "explain_error") {
        promptParts.push(
          "Task: Explain this Python error in very simple English. Tell the student what went wrong and how to fix it step by step."
        );
      } else if (mode === "hint") {
        promptParts.push(
          "Task: Give the student one helpful hint for their current code and challenge goal without spoiling the whole answer."
        );
      } else if (mode === "explain_code") {
        promptParts.push(
          "Task: Explain what the student's current Python code does, line by line, in super simple English."
        );
      } else {
        if (!question.trim()) {
          res.status(400).json({ error: "Please enter a question for the AI Tutor." });
          return;
        }
        promptParts.push(`Student's question: ${question}`);
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: promptParts.join("\n\n"),
        config: {
          systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: "AI Tutor returned an empty reply. Please try again." });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const message = err instanceof Error ? err.message : "Failed to reach AI Tutor.";
      console.error(`AI Tutor error (status=${status || 502}):`, message);

      if (status === 400 || status === 401 || status === 403 || message.includes("API_KEY_INVALID")) {
        res.status(503).json({
          error: "Please check your GEMINI_API_KEY in Settings > Secrets so the AI Tutor can respond.",
        });
        return;
      }
      if (status === 429 || message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "The AI Tutor is receiving many requests right now. Please wait a moment and try again.",
        });
        return;
      }
      res.status(502).json({
        error: "Could not reach the AI Tutor right now. Please try again in a moment.",
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PyStep server running on http://localhost:${PORT}`);
  });
}

createApp();
