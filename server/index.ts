/**
 * Express server entry point.
 * Connects to local Ollama — no API keys, no external services.
 */

import "dotenv/config";
import express from "express";
import cors from "cors";
import { createRouter } from "./routes.js";
import { checkOllamaConnection } from "./ollama.js";

const PORT = parseInt(process.env.PORT ?? "3001", 10);
const MODEL = process.env.MODEL ?? "llama3.2";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const router = createRouter(OLLAMA_BASE_URL, MODEL);
app.use(router);

app.listen(PORT, async () => {
  const ollamaOk = await checkOllamaConnection(OLLAMA_BASE_URL);

  console.log(`\n\u2728 Zettelkasten AI server running on http://localhost:${PORT}`);
  console.log(`   Model:  ${MODEL}`);
  console.log(`   Ollama: ${OLLAMA_BASE_URL} ${ollamaOk ? "\u2705 connected" : "\u274C not reachable"}`);
  console.log(`   Health: http://localhost:${PORT}/api/health`);

  if (!ollamaOk) {
    console.log(`\n   \u26A0\uFE0F  Ollama is not running. Start it with: ollama serve`);
    console.log(`   Then pull a model: ollama pull ${MODEL}`);
  }

  console.log();
});
