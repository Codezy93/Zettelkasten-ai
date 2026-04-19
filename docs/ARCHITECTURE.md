# Architecture

## Overview

Zettelkasten AI is a full-stack TypeScript application that uses a local Ollama LLM to decompose raw text into atomic, interlinked notes compatible with Obsidian. Zero external API dependencies — everything runs on your machine.

## Key Design Decision: Local-First

Using Ollama instead of a cloud API means:
- **No API keys** — zero cost, zero signup
- **Privacy** — your notes never leave your machine
- **Offline capable** — works without internet after initial model download
- **Consistent with Second Brain** — both projects use Ollama, sharing the same local infrastructure

The tradeoff is that local models (llama3.2, mistral) need more careful prompt engineering and a more resilient parser than cloud APIs.

## Parser Resilience

Local models produce more variable output than cloud APIs. The parser handles:
- Markdown code fences wrapping the JSON
- Preamble/trailing text around the JSON
- Alternative key names (`note_list` instead of `notes`)
- Missing fields (fills sensible defaults)
- Trailing commas in JSON
- The `format: "json"` Ollama flag constrains output at the token sampling level

## Data Flow

```
User text → Editor → POST /api/generate → Express server
    → buildGeneratePrompt() → Ollama /api/generate (format: json)
    → JSON response → parser (clean → parse → normalize → validate)
    → React state → NoteList/Preview → Export as .md/.zip
```
