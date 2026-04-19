/**
 * App — root component that orchestrates the full workflow:
 * paste text → generate → preview → refine → export
 */

import { useMemo, type FC } from "react";
import Editor from "./Editor.js";
import NoteList from "./NoteList.js";
import MOCPreview from "./MOCPreview.js";
import ExportPanel from "./ExportPanel.js";
import RefinePanel from "./RefinePanel.js";
import { useGenerate } from "../hooks/useGenerate.js";
import { useExport } from "../hooks/useExport.js";

const App: FC = () => {
  const { result, status, error, generate, refine, clear } = useGenerate();
  const { exportSingle, exportAll, copyToClipboard } = useExport();

  const isLoading = status === "generating" || status === "refining";

  const validTargets = useMemo(() => {
    if (!result) return new Set<string>();
    return new Set(result.notes.map((n) => n.filename.replace(/\.md$/, "")));
  }, [result]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <span className="logo-icon">✍️</span>
          <h1>Zettelkasten AI</h1>
        </div>
        <p className="tagline">
          Paste text. Get atomic, interlinked Obsidian notes.
        </p>
      </header>

      <main className="app-main">
        <Editor
          onGenerate={generate}
          isLoading={isLoading}
        />

        {error && (
          <div className="error-banner">
            <span>❌ {error}</span>
            <button className="btn-dismiss" onClick={clear}>
              Dismiss
            </button>
          </div>
        )}

        {result && (
          <>
            <ExportPanel
              stats={result.stats}
              onExportAll={() => exportAll(result.notes, result.moc)}
            />

            {result.moc && (
              <MOCPreview
                moc={result.moc}
                validTargets={validTargets}
                onExport={() => exportSingle(result.moc!)}
                onCopy={() => copyToClipboard(result.moc!)}
              />
            )}

            <NoteList
              notes={result.notes}
              onExportSingle={exportSingle}
              onCopySingle={copyToClipboard}
            />

            <RefinePanel
              notes={result.notes}
              onRefine={refine}
              isLoading={status === "refining"}
            />
          </>
        )}
      </main>

      <footer className="app-footer">
        <span>
          Built with Claude API · Obsidian-compatible output ·{" "}
          <a
            href="https://github.com/Codezy93/zettelkasten-ai"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </span>
      </footer>
    </div>
  );
};

export default App;
