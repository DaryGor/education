import express from "express";
import cors from "cors";
import { z } from "zod";
import { generateAnswer, retrieve } from "./rag.js";

const app = express();
const port = 4000;

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const chatSchema = z.object({
  question: z.string().min(3)
});

app.post("/chat", async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "question is required and must be at least 3 chars" });
  }

  try {
    const { question } = parsed.data;
    const chunks = await retrieve(question);
    const answer = generateAnswer(question, chunks);

    return res.json({
      answer,
      sources: chunks.map((chunk) => ({
        id: chunk.id,
        title: chunk.title,
        snippet: chunk.text
      }))
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return res.status(500).json({
      error:
        "Knowledge index is unavailable. Run `npm run index:backend` and restart backend.",
      details: message
    });
  }
});

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
