import { useState } from "react";
import { enhanceText } from "../services/api";
import "./AIEnhancement.css";
import { getUsageErrorMessage } from "../utils/usageErrors";

const modes = [
  {
    id: "grammar",
    label: "Correct Grammar",
    icon: "✓"
  },
  {
    id: "summarize",
    label: "Summarize",
    icon: "📝"
  },
  {
    id: "rewrite",
    label: "Professional Rewrite",
    icon: "✍️"
  },
  {
    id: "conversational",
    label: "Conversational",
    icon: "💬"
  }
];

export default function AIEnhancement({
  text,
  onApply
}) {
  const [enhancedText, setEnhancedText] = useState("");
  const [activeMode, setActiveMode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleEnhance = async (mode) => {
    setError("");
    setSuccess("");
    setEnhancedText("");

    if (!text.trim()) {
      setError("Please enter some text first.");
      return;
    }

    if (text.trim().length > 500) {
      setError("Text must not exceed 500 characters.");
      return;
    }

    try {
      setLoading(true);
      setActiveMode(mode);

      const data = await enhanceText(text.trim(), mode);

      if (!data.success || !data.enhancedText) {
        throw new Error("AI enhancement failed.");
      }

      setEnhancedText(data.enhancedText);
      setSuccess("Text enhanced successfully.");

   } catch (err) {

  setError(
    getUsageErrorMessage(
      err,
      "Unable to enhance text."
    )
  );

} finally {

  setLoading(false);

}
  };

  const handleApply = () => {
    if (enhancedText.length > 500) {
      setError(
        "Enhanced text exceeds the 500-character limit."
      );
      return;
    }

    onApply(enhancedText);
    setError("");
    setSuccess("Enhanced text applied successfully.");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(enhancedText);
      setError("");
      setSuccess("Enhanced text copied.");
    } catch {
      setError("Unable to copy text.");
    }
  };

  return (
    <section className="ai-enhancement">

      <div className="ai-heading">
        <span className="ai-icon">✨</span>

        <div>
          <h2>AI Text Enhancement</h2>
          <p>
            Improve your text before generating speech.
          </p>
        </div>
      </div>

      <div className="ai-mode-grid">

        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            disabled={loading}
            className={
              `ai-mode-btn ${
                activeMode === mode.id ? "active" : ""
              }`
            }
            onClick={() => handleEnhance(mode.id)}
          >
            <span>{mode.icon}</span>

            {loading && activeMode === mode.id
              ? "Processing..."
              : mode.label}
          </button>
        ))}

      </div>

      {loading && (
        <div className="ai-loading" role="status">
          <span className="ai-spinner"></span>
          AI is enhancing your text...
        </div>
      )}

      {error && (
        <div className="ai-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="ai-success" role="status">
          ✓ {success}
        </div>
      )}

      {enhancedText && (
        <div className="ai-result">

          <div className="ai-result-heading">
            <label htmlFor="enhanced-text">
              Enhanced Text
            </label>

            <span>
              {enhancedText.length}/500 characters
            </span>
          </div>

          <textarea
            id="enhanced-text"
            value={enhancedText}
            onChange={(e) =>
              setEnhancedText(e.target.value)
            }
            rows={5}
            className="ai-result-text"
          />

          {enhancedText.length > 500 && (
            <p className="ai-error">
              Please shorten the enhanced text to
              500 characters before applying it.
            </p>
          )}

          <div className="ai-actions">

            <button
              type="button"
              className="ai-apply-btn"
              disabled={
                !enhancedText.trim() ||
                enhancedText.length > 500
              }
              onClick={handleApply}
            >
              Use Enhanced Text
            </button>

            <button
              type="button"
              className="ai-copy-btn"
              onClick={handleCopy}
            >
              Copy Text
            </button>

            <button
              type="button"
              className="ai-copy-btn"
              onClick={() => {
                setEnhancedText("");
                setError("");
                setSuccess("");
                setActiveMode("");
              }}
            >
              Clear
            </button>

          </div>

        </div>
      )}

      <div className="ai-footer">
        ✨ Powered by Groq AI
        <span> · Avoid submitting confidential text</span>
      </div>

    </section>
  );
}