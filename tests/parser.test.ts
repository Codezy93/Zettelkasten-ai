/**
 * Tests for the Ollama response parser.
 */

import { describe, it, expect } from "vitest";
import { cleanJsonResponse, parseGenerateResponse } from "../server/parser.js";

describe("cleanJsonResponse", () => {
  it("strips markdown code fences", () => {
    const raw = '```json\n{"notes": []}\n```';
    expect(cleanJsonResponse(raw)).toBe('{"notes": []}');
  });

  it("strips plain code fences", () => {
    const raw = '```\n{"notes": []}\n```';
    expect(cleanJsonResponse(raw)).toBe('{"notes": []}');
  });

  it("removes preamble text before JSON", () => {
    const raw = 'Here are the notes:\n{"notes": []}';
    expect(cleanJsonResponse(raw)).toBe('{"notes": []}');
  });

  it("removes trailing text after JSON", () => {
    const raw = '{"notes": []} Hope this helps!';
    expect(cleanJsonResponse(raw)).toBe('{"notes": []}');
  });

  it("removes trailing commas", () => {
    const raw = '{"notes": [{"a": 1,},],}';
    expect(cleanJsonResponse(raw)).toBe('{"notes": [{"a": 1}]}');
  });

  it("handles clean JSON unchanged", () => {
    const raw = '{"notes": []}';
    expect(cleanJsonResponse(raw)).toBe('{"notes": []}');
  });
});

describe("parseGenerateResponse", () => {
  const validResponse = JSON.stringify({
    notes: [
      {
        filename: "Test-Note.md",
        title: "Test Note",
        content: "# Test Note\n\nSome content with [[Other-Note]].",
        frontmatter: { tags: ["test"], created: "2025-01-01" },
        wikilinks: ["Other-Note"],
        isAtomic: true,
      },
      {
        filename: "Other-Note.md",
        title: "Other Note",
        content: "# Other Note\n\nRelated to [[Test-Note]].",
        frontmatter: { tags: ["test"], created: "2025-01-01" },
        wikilinks: ["Test-Note"],
        isAtomic: true,
      },
    ],
    moc: {
      filename: "MOC-Test.md",
      title: "Test",
      content: "# Test\n\n- [[Test-Note]]\n- [[Other-Note]]",
      frontmatter: { tags: ["MOC"], created: "2025-01-01" },
      links: ["Test-Note", "Other-Note"],
    },
  });

  it("parses a valid response", () => {
    const result = parseGenerateResponse(validResponse);
    expect(result.success).toBe(true);
    expect(result.data?.notes).toHaveLength(2);
    expect(result.data?.moc).not.toBeNull();
    expect(result.data?.stats.notesGenerated).toBe(2);
  });

  it("normalizes filenames without .md", () => {
    const raw = JSON.stringify({
      notes: [
        {
          filename: "No-Extension",
          title: "No Extension",
          content: "# No Extension\n\nContent.",
          frontmatter: { tags: [], created: "2025-01-01" },
          wikilinks: [],
          isAtomic: true,
        },
      ],
      moc: null,
    });

    const result = parseGenerateResponse(raw);
    expect(result.success).toBe(true);
    expect(result.data?.notes[0].filename).toBe("No-Extension.md");
  });

  it("removes dangling wikilinks", () => {
    const raw = JSON.stringify({
      notes: [
        {
          filename: "Exists.md",
          title: "Exists",
          content: "# Exists\n\nLinks to [[Does-Not-Exist]].",
          frontmatter: { tags: [], created: "2025-01-01" },
          wikilinks: ["Does-Not-Exist"],
          isAtomic: true,
        },
      ],
      moc: null,
    });

    const result = parseGenerateResponse(raw);
    expect(result.success).toBe(true);
    expect(result.data?.notes[0].wikilinks).toHaveLength(0);
  });

  it("handles markdown-wrapped response", () => {
    const wrapped = "```json\n" + validResponse + "\n```";
    const result = parseGenerateResponse(wrapped);
    expect(result.success).toBe(true);
    expect(result.data?.notes).toHaveLength(2);
  });

  it("handles response with preamble text", () => {
    const withPreamble = "Here are the notes:\n\n" + validResponse;
    const result = parseGenerateResponse(withPreamble);
    expect(result.success).toBe(true);
  });

  it("handles response with trailing text", () => {
    const withTrailing = validResponse + "\n\nI hope these notes are helpful!";
    const result = parseGenerateResponse(withTrailing);
    expect(result.success).toBe(true);
  });

  it("returns error for completely invalid input", () => {
    const result = parseGenerateResponse("This is not JSON at all, just regular text.");
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("returns error for empty response", () => {
    const result = parseGenerateResponse("");
    expect(result.success).toBe(false);
  });

  it("handles alternative key names from local models", () => {
    const alt = JSON.stringify({
      note_list: [
        {
          filename: "Alt-Note.md",
          title: "Alt Note",
          content: "# Alt Note\n\nContent.",
          frontmatter: { tags: ["test"], created: "2025-01-01" },
          wikilinks: [],
          isAtomic: true,
        },
      ],
    });

    const result = parseGenerateResponse(alt);
    expect(result.success).toBe(true);
    expect(result.data?.notes).toHaveLength(1);
  });

  it("handles notes with missing fields by filling defaults", () => {
    const minimal = JSON.stringify({
      notes: [
        {
          title: "Minimal Note",
          content: "# Minimal\n\nSome content.",
        },
      ],
      moc: null,
    });

    const result = parseGenerateResponse(minimal);
    expect(result.success).toBe(true);
    expect(result.data?.notes[0].filename).toContain(".md");
    expect(result.data?.notes[0].frontmatter.tags).toEqual([]);
  });

  it("counts wikilinks correctly in stats", () => {
    const result = parseGenerateResponse(validResponse);
    expect(result.data?.stats.wikilinksCreated).toBe(2);
  });
});
