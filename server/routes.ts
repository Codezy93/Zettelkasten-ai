/**
 * API route handlers — all generation goes through local Ollama.
 */

import { Router, type Request, type Response } from "express";
import { ollamaGenerate, checkOllamaConnection } from "./ollama.js";
import {
  SYSTEM_PROMPT,
  buildGeneratePrompt,
  buildRefinePrompt,
} from "./prompts.js";
import { parseGenerateResponse } from "./parser.js";
import { processBatch } from "./batch.js";
import type {
  GenerateRequest,
  RefineRequest,
  BatchRequest,
} from "../src/types/index.js";

export function createRouter(ollamaBaseUrl: string, model: string): Router {
  const router = Router();

  // --- POST /api/generate ---
  router.post("/api/generate", async (req: Request, res: Response) => {
    try {
      const { text, options = {} } = req.body as GenerateRequest;

      if (!text || text.trim().length === 0) {
        res.status(400).json({ error: "Text is required" });
        return;
      }

      if (text.length > 50_000) {
        res.status(400).json({
          error: "Text too long. Use /api/batch for documents over 50,000 characters.",
        });
        return;
      }

      const prompt = buildGeneratePrompt(text, options);

      console.log(`[/api/generate] Sending to Ollama (${model})...`);

      const response = await ollamaGenerate(ollamaBaseUrl, {
        model,
        prompt,
        system: SYSTEM_PROMPT,
      });

      console.log(`[/api/generate] Response length: ${response.text.length} chars`);
      console.log(`[/api/generate] Response preview: ${response.text.slice(0, 200)}`);

      const parsed = parseGenerateResponse(response.text);

      if (!parsed.success) {
        console.error(`[/api/generate] Parse failed: ${parsed.error}`);
        res.status(500).json({ error: parsed.error });
        return;
      }

      console.log(`[/api/generate] Success: ${parsed.data!.notes.length} notes generated`);
      res.json(parsed.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("[/api/generate] Error:", message);
      res.status(500).json({ error: message });
    }
  });

  // --- POST /api/refine ---
  router.post("/api/refine", async (req: Request, res: Response) => {
    try {
      const { notes, instruction } = req.body as RefineRequest;

      if (!notes || notes.length === 0) {
        res.status(400).json({ error: "Notes array is required" });
        return;
      }

      if (!instruction || instruction.trim().length === 0) {
        res.status(400).json({ error: "Instruction is required" });
        return;
      }

      const notesJson = JSON.stringify({ notes }, null, 2);
      const prompt = buildRefinePrompt(notesJson, instruction);

      console.log(`[/api/refine] Sending to Ollama (${model})...`);

      const response = await ollamaGenerate(ollamaBaseUrl, {
        model,
        prompt,
        system: SYSTEM_PROMPT,
      });

      const parsed = parseGenerateResponse(response.text);

      if (!parsed.success) {
        console.error(`[/api/refine] Parse failed: ${parsed.error}`);
        res.status(500).json({ error: parsed.error });
        return;
      }

      res.json(parsed.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("[/api/refine] Error:", message);
      res.status(500).json({ error: message });
    }
  });

  // --- POST /api/batch ---
  router.post("/api/batch", async (req: Request, res: Response) => {
    try {
      const { text, chunkSize, options = {} } = req.body as BatchRequest;

      if (!text || text.trim().length === 0) {
        res.status(400).json({ error: "Text is required" });
        return;
      }

      const result = await processBatch(
        ollamaBaseUrl,
        text,
        model,
        chunkSize,
        options
      );

      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("[/api/batch] Error:", message);
      res.status(500).json({ error: message });
    }
  });

  // --- GET /api/health ---
  router.get("/api/health", async (_req: Request, res: Response) => {
    const ollamaOk = await checkOllamaConnection(ollamaBaseUrl);

    res.json({
      status: ollamaOk ? "ok" : "degraded",
      model,
      ollama_connected: ollamaOk,
      ollama_url: ollamaBaseUrl,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
