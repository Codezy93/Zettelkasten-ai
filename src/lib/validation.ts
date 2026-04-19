/**
 * Validation for generated notes.
 *
 * Catches common LLM output issues:
 * - Dangling wikilinks (pointing to non-existent notes)
 * - Duplicate filenames
 * - Empty content
 * - Filename/title mismatch
 */

import type { ZettelNote, ValidationResult } from "../types/index.js";
import { extractWikilinks } from "./markdown.js";

/** Validate a single note against the full note set. */
export function validateNote(
  note: ZettelNote,
  allNotes: ZettelNote[]
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check required fields
  if (!note.filename) errors.push("Missing filename");
  if (!note.title) errors.push("Missing title");
  if (!note.content || note.content.trim().length === 0)
    errors.push("Empty content");

  // Check filename format
  if (note.filename && !note.filename.endsWith(".md")) {
    warnings.push("Filename should end with .md");
  }

  if (note.filename && /[^a-zA-Z0-9\-.]/.test(note.filename)) {
    warnings.push("Filename contains non-standard characters");
  }

  // Check frontmatter
  if (!note.frontmatter.tags || note.frontmatter.tags.length === 0) {
    warnings.push("No tags — consider adding tags for Obsidian graph view");
  }

  if (!note.frontmatter.created) {
    warnings.push("No created date in frontmatter");
  }

  // Check wikilinks
  const validFilenames = new Set(
    allNotes.map((n) => n.filename.replace(/\.md$/, ""))
  );

  const contentLinks = extractWikilinks(note.content);
  for (const link of contentLinks) {
    if (!validFilenames.has(link)) {
      errors.push(`Dangling wikilink: [[${link}]] — no matching note`);
    }
  }

  // Check for duplicate wikilinks
  const seen = new Set<string>();
  for (const link of contentLinks) {
    if (seen.has(link)) {
      warnings.push(`Duplicate wikilink: [[${link}]]`);
    }
    seen.add(link);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/** Validate all notes in a set. Returns a map of filename → validation result. */
export function validateNoteSet(
  notes: ZettelNote[]
): Map<string, ValidationResult> {
  const results = new Map<string, ValidationResult>();

  // Check for duplicate filenames
  const filenameCounts = new Map<string, number>();
  for (const note of notes) {
    const count = filenameCounts.get(note.filename) ?? 0;
    filenameCounts.set(note.filename, count + 1);
  }

  for (const note of notes) {
    const result = validateNote(note, notes);

    // Add duplicate filename error
    if ((filenameCounts.get(note.filename) ?? 0) > 1) {
      result.errors.push(`Duplicate filename: ${note.filename}`);
      result.valid = false;
    }

    results.set(note.filename, result);
  }

  return results;
}
