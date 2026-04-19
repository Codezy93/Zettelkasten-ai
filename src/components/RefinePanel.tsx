/**
 * RefinePanel — allows users to request changes to generated notes.
 */

import { useState, type FC } from "react";
import type { ZettelNote } from "../types/index.js";

interface RefinePanelProps {
  notes: ZettelNote[];
  onRefine: (notes: ZettelNote[], instruction: string) => void;
  isLoading: boolean;
}

const SUGGESTIONS = [
  "Add more connections between related notes",
  "Split any notes that cover multiple concepts",
  "Make the titles more specific",
  "Add missing links between the notes",
  "Simplify the language in all notes",
];

const RefinePanel: FC<RefinePanelProps> = ({ notes, onRefine, isLoading }) => {
  const [instruction, setInstruction] = useState("");

  const handleRefine = () => {
    if (!instruction.trim() || isLoading) return;
    onRefine(notes, instruction);
    setInstruction("");
  };

  const handleSuggestion = (suggestion: string) => {
    setInstruction(suggestion);
  };

  return (
    <div className="refine-panel">
      <h3>Refine Notes</h3>
      <p className="refine-hint">
        Edit the instruction below and click Refine to update all notes.
      </p>

      <div className="refine-suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            className="suggestion-chip"
            onClick={() => handleSuggestion(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="refine-input-row">
        <input
          type="text"
          className="refine-input"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="Describe what to change..."
          onKeyDown={(e) => e.key === "Enter" && handleRefine()}
          disabled={isLoading}
        />
        <button
          className="btn btn-refine"
          onClick={handleRefine}
          disabled={!instruction.trim() || isLoading}
        >
          {isLoading ? "Refining..." : "🔄 Refine"}
        </button>
      </div>
    </div>
  );
};

export default RefinePanel;
