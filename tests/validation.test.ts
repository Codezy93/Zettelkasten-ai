/**
 * Tests for note validation logic.
 */

import { describe, it, expect } from "vitest";
import { validateNote, validateNoteSet } from "../src/lib/validation.js";
import type { ZettelNote } from "../src/types/index.js";

function makeNote(overrides: Partial<ZettelNote> = {}): ZettelNote {
  return {
    filename: "Test-Note.md",
    title: "Test Note",
    content: "# Test Note\n\nSome content.",
    frontmatter: { tags: ["test"], created: "2025-01-01" },
    wikilinks: [],
    isAtomic: true,
    ...overrides,
  };
}

describe("validateNote", () => {
  it("passes for a valid note", () => {
    const note = makeNote();
    const result = validateNote(note, [note]);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("fails for empty content", () => {
    const note = makeNote({ content: "" });
    const result = validateNote(note, [note]);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Empty content");
  });

  it("fails for missing filename", () => {
    const note = makeNote({ filename: "" });
    const result = validateNote(note, [note]);
    expect(result.valid).toBe(false);
  });

  it("warns about missing tags", () => {
    const note = makeNote({ frontmatter: { tags: [], created: "2025-01-01" } });
    const result = validateNote(note, [note]);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("detects dangling wikilinks", () => {
    const note = makeNote({
      content: "# Test\n\nSee [[Nonexistent-Note]] for more.",
    });
    const result = validateNote(note, [note]);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("Dangling wikilink"))).toBe(true);
  });

  it("passes when wikilinks point to valid notes", () => {
    const note1 = makeNote({
      filename: "Note-A.md",
      content: "# A\n\nSee [[Note-B]].",
    });
    const note2 = makeNote({
      filename: "Note-B.md",
      content: "# B\n\nSee [[Note-A]].",
    });
    const result = validateNote(note1, [note1, note2]);
    expect(result.valid).toBe(true);
  });

  it("warns about non-standard filename characters", () => {
    const note = makeNote({ filename: "Bad File (Name).md" });
    const result = validateNote(note, [note]);
    expect(result.warnings.some((w) => w.includes("non-standard"))).toBe(true);
  });
});

describe("validateNoteSet", () => {
  it("detects duplicate filenames", () => {
    const notes = [
      makeNote({ filename: "Dupe.md", title: "Dupe 1" }),
      makeNote({ filename: "Dupe.md", title: "Dupe 2" }),
    ];
    const results = validateNoteSet(notes);
    const dupeResult = results.get("Dupe.md");
    expect(dupeResult?.valid).toBe(false);
    expect(dupeResult?.errors.some((e) => e.includes("Duplicate"))).toBe(true);
  });

  it("returns results for all notes", () => {
    const notes = [
      makeNote({ filename: "A.md" }),
      makeNote({ filename: "B.md" }),
      makeNote({ filename: "C.md" }),
    ];
    const results = validateNoteSet(notes);
    expect(results.size).toBe(3);
  });
});
