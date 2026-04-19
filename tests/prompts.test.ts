/**
 * Tests for prompt construction.
 */

import { describe, it, expect } from "vitest";
import {
  buildGeneratePrompt,
  buildRefinePrompt,
  buildBatchMergePrompt,
} from "../server/prompts.js";

describe("buildGeneratePrompt", () => {
  it("includes the input text", () => {
    const prompt = buildGeneratePrompt("Some input text about learning");
    expect(prompt).toContain("Some input text about learning");
  });

  it("includes maxNotes constraint", () => {
    const prompt = buildGeneratePrompt("text", { maxNotes: 5 });
    expect(prompt).toContain("at most 5 notes");
  });

  it("defaults to 10 maxNotes", () => {
    const prompt = buildGeneratePrompt("text");
    expect(prompt).toContain("at most 10 notes");
  });

  it("includes MOC instruction when enabled", () => {
    const prompt = buildGeneratePrompt("text", { generateMOC: true });
    expect(prompt).toContain("Generate a MOC");
  });

  it("excludes MOC instruction when disabled", () => {
    const prompt = buildGeneratePrompt("text", { generateMOC: false });
    expect(prompt).toContain("Do NOT generate a MOC");
  });

  it("includes existing tags when provided", () => {
    const prompt = buildGeneratePrompt("text", {
      existingTags: ["ml", "learning", "cs"],
    });
    expect(prompt).toContain("ml, learning, cs");
    expect(prompt).toContain("reuse them");
  });

  it("omits tag hint when no existing tags", () => {
    const prompt = buildGeneratePrompt("text", { existingTags: [] });
    expect(prompt).not.toContain("reuse them");
  });

  it("includes JSON schema example", () => {
    const prompt = buildGeneratePrompt("text");
    expect(prompt).toContain('"filename"');
    expect(prompt).toContain('"wikilinks"');
    expect(prompt).toContain('"frontmatter"');
  });
});

describe("buildRefinePrompt", () => {
  it("includes the notes JSON", () => {
    const json = '{"notes": []}';
    const prompt = buildRefinePrompt(json, "add more links");
    expect(prompt).toContain(json);
  });

  it("includes the user instruction", () => {
    const prompt = buildRefinePrompt("{}", "make titles shorter");
    expect(prompt).toContain("make titles shorter");
  });
});

describe("buildBatchMergePrompt", () => {
  it("includes chunk results", () => {
    const chunks = "--- Chunk 1 ---\n[...]";
    const prompt = buildBatchMergePrompt(chunks, 20);
    expect(prompt).toContain("Chunk 1");
  });

  it("includes note limit", () => {
    const prompt = buildBatchMergePrompt("chunks", 15);
    expect(prompt).toContain("under 15 notes");
  });
});
