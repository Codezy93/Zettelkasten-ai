/**
 * Editor component — the main text input area where users paste raw text.
 */

import { useState, type FC } from "react";
import type { GenerateOptions } from "../types/index.js";

interface EditorProps {
  onGenerate: (text: string, options?: GenerateOptions) => void;
  isLoading: boolean;
}

const PLACEHOLDER = `Paste your raw text here — article highlights, lecture notes, book passages, research notes...

Example:
"The spacing effect shows that distributed practice is far superior to massed practice for long-term retention. This connects to Ebbinghaus's forgetting curve, which demonstrates exponential memory decay without review. Spaced repetition systems like Anki exploit this by scheduling reviews at increasing intervals."`;

const Editor: FC<EditorProps> = ({ onGenerate, isLoading }) => {
  const [text, setText] = useState("");
  const [maxNotes, setMaxNotes] = useState(10);
  const [generateMOC, setGenerateMOC] = useState(true);
  const [existingTags, setExistingTags] = useState("");

  const handleSubmit = () => {
    if (!text.trim() || isLoading) return;

    const tags = existingTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    onGenerate(text, {
      maxNotes,
      generateMOC,
      existingTags: tags.length > 0 ? tags : undefined,
    });
  };

  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="editor">
      <div className="editor-header">
        <h2>Input Text</h2>
        <span className="editor-stats">
          {wordCount} words · {charCount} chars
        </span>
      </div>

      <textarea
        className="editor-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={PLACEHOLDER}
        disabled={isLoading}
      />

      <div className="editor-options">
        <label className="option">
          <span>Max notes</span>
          <input
            type="number"
            min={1}
            max={30}
            value={maxNotes}
            onChange={(e) => setMaxNotes(parseInt(e.target.value) || 10)}
          />
        </label>

        <label className="option checkbox">
          <input
            type="checkbox"
            checked={generateMOC}
            onChange={(e) => setGenerateMOC(e.target.checked)}
          />
          <span>Generate MOC</span>
        </label>

        <label className="option tags">
          <span>Existing tags</span>
          <input
            type="text"
            value={existingTags}
            onChange={(e) => setExistingTags(e.target.value)}
            placeholder="ml, learning, cs"
          />
        </label>
      </div>

      <button
        className="btn btn-primary"
        onClick={handleSubmit}
        disabled={!text.trim() || isLoading}
      >
        {isLoading ? (
          <span className="loading-text">
            <span className="spinner" /> Generating...
          </span>
        ) : (
          "✨ Generate Notes"
        )}
      </button>
    </div>
  );
};

export default Editor;
