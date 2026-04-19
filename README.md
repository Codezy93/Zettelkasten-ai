# ✍️ Zettelkasten AI

**LLM-powered atomic note creation and structuring for Obsidian.**

Paste raw text — highlights, articles, lecture notes, book passages — and Zettelkasten AI decomposes it into structured atomic notes with auto-generated wikilinks, tags, and Map of Content (MOC) hub files. Runs **fully local** with Ollama — no API keys, no cloud, your data never leaves your machine.

![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=black)
![Ollama](https://img.shields.io/badge/Ollama-Local_LLM-black)
![Obsidian](https://img.shields.io/badge/Obsidian-Compatible-7C3AED)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## Quick Start

### Prerequisites

- **Node.js 18+**
- **Ollama** installed and running ([ollama.com](https://ollama.com))

### 1. Clone & Install

```bash
git clone https://github.com/Codezy93/zettelkasten-ai.git
cd zettelkasten-ai
npm install
```

### 2. Pull a Model

```bash
# Recommended
ollama pull llama3.2

# Alternatives
ollama pull mistral
ollama pull phi3
```

### 3. Configure

```bash
cp .env.example .env
```

The defaults work out of the box — just make sure Ollama is running (`ollama serve`).

### 4. Run

```bash
npm run dev
```

Open `http://localhost:5173`. Paste text, click **Generate Notes**, preview, refine, export.

---

## How It Works

1. **Paste** raw text into the editor
2. **Generate** — the local LLM decomposes it into atomic notes with wikilinks
3. **Preview** each note with highlighted wikilinks and validation
4. **Refine** — ask the LLM to add connections, split notes, simplify language
5. **Export** — download as `.md` files or a `.zip`, drop into your Obsidian vault

Every generated note is atomic (one concept), interlinked (`[[wikilinks]]`), tagged (YAML frontmatter), and MOC-ready.

---

## Project Structure

```
zettelkasten-ai/
├── server/
│   ├── index.ts          # Express entry point
│   ├── ollama.ts         # Ollama API client (JSON-constrained output)
│   ├── routes.ts         # API endpoints
│   ├── prompts.ts        # Prompt templates
│   ├── parser.ts         # Resilient JSON parser for local model output
│   └── batch.ts          # Long document chunking + merging
├── src/
│   ├── components/       # React UI (Editor, NotePreview, Export, Refine)
│   ├── hooks/            # useGenerate, useExport
│   ├── lib/              # API client, markdown utils, validation
│   └── types/            # Shared TypeScript types
├── tests/                # Vitest test suite
└── docs/
    └── ARCHITECTURE.md
```

---

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |
| `MODEL` | `llama3.2` | Ollama model name |
| `PORT` | `3001` | Express server port |
| `VITE_API_URL` | `http://localhost:3001` | Frontend API URL |

---

## License

MIT — see [LICENSE](LICENSE).
