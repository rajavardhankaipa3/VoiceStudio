
import { useState, useEffect } from "react";
import {
  getVoices,
  generateSpeech,
  SERVER_URL,
} from "./services/api";
import "./App.css";

// Supported languages
const languages = [
  { code: "en-US", name: "English (US)" },
  { code: "en-IN", name: "English (India)" },
  { code: "hi-IN", name: "Hindi" },
  { code: "te-IN", name: "Telugu" },
  { code: "ta-IN", name: "Tamil" },
  { code: "es-ES", name: "Spanish" },
  { code: "fr-FR", name: "French" },
  { code: "de-DE", name: "German" },
];

function App() {
  // Application states
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("en-US");
  const [voices, setVoices] = useState([]);
  const [voice, setVoice] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [voicesLoading, setVoicesLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const maxCharacters = 500;

  // Calculate word count
  const wordCount = text.trim()
    ? text.trim().split(/\s+/).length
    : 0;

  // Calculate character usage percentage
  const characterPercentage =
    (text.length / maxCharacters) * 100;

  // Fetch voices whenever language changes
  useEffect(() => {
    let active = true;

    const fetchVoices = async () => {
      setVoicesLoading(true);
      setVoices([]);
      setVoice("");
      setError("");

      try {
        const data = await getVoices(language);

        const availableVoices = Array.isArray(data)
          ? data
          : data.voices || data.data || [];

        if (!active) return;

        setVoices(availableVoices);

        if (availableVoices.length > 0) {
          setVoice(availableVoices[0].id);
        }
      } catch (err) {
        if (active) {
          setError("Unable to load available voices.");
        }
      } finally {
        if (active) {
          setVoicesLoading(false);
        }
      }
    };

    fetchVoices();

    return () => {
      active = false;
    };
  }, [language]);

  // Generate speech
  const handleGenerate = async () => {
    setError("");
    setSuccess("");

    // Validate text
    if (!text.trim()) {
      setError("Please enter some text.");
      return;
    }

    // Validate character limit
    if (text.length > maxCharacters) {
      setError("Text cannot exceed 500 characters.");
      return;
    }

    // Validate voice
    if (!voice) {
      setError("Please select a voice.");
      return;
    }

    setLoading(true);
    setAudioUrl("");

    try {
      const data = await generateSpeech(
        text,
        language,
        voice
      );

      if (data.success && data.audioUrl) {
        const fullAudioUrl = new URL(
          data.audioUrl,
          SERVER_URL
        ).href;

        setAudioUrl(fullAudioUrl);
        setSuccess("Speech generated successfully!");
      } else {
        setError(
          data.message || "Speech generation failed."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to generate speech. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Download generated MP3
  const handleDownload = async () => {
    if (!audioUrl) return;

    setError("");

    try {
      const response = await fetch(audioUrl);

      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = "voice-studio-audio.mp3";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);
    } catch (err) {
      setError("Unable to download audio.");
    }
  };

  // Clear application
  const handleClear = () => {
    setText("");
    setAudioUrl("");
    setError("");
    setSuccess("");
  };

  return (
    <div className="app">

      {/* Header */}
      <header className="header">
        <h1>🎙️ Voice Studio</h1>

        <p>
          Transform your text into natural speech
        </p>
      </header>

      {/* Main container */}
      <main className="main-container">

        {/* Text input card */}
        <section className="input-card">
          <h2>Text to Speech</h2>

          <label htmlFor="speech-text">
            Enter your text
          </label>

          <textarea
            id="speech-text"
            placeholder="Type or paste your text here..."
            value={text}
            maxLength={maxCharacters}
            disabled={loading}
            onChange={(e) => setText(e.target.value)}
          />

          {/* Word and character count */}
          <div className="text-stats">
            <span>{wordCount} words</span>

            <span
              className={
                text.length >= 450
                  ? "limit-warning"
                  : ""
              }
            >
              {text.length}/{maxCharacters} characters
            </span>
          </div>

          {/* Character progress bar */}
          <div
            className="character-progress"
            role="progressbar"
            aria-label="Character usage"
            aria-valuenow={text.length}
            aria-valuemin={0}
            aria-valuemax={maxCharacters}
          >
            <div
              className={`character-progress-fill ${
                text.length >= 450 ? "warning" : ""
              }`}
              style={{
                width: `${characterPercentage}%`,
              }}
            ></div>
          </div>

          {/* Language and voice settings */}
          <div className="settings">

            {/* Language dropdown */}
            <div className="form-group">
              <label htmlFor="language">
                Language
              </label>

              <select
                id="language"
                value={language}
                disabled={loading}
                onChange={(e) =>
                  setLanguage(e.target.value)
                }
              >
                {languages.map((item) => (
                  <option
                    key={item.code}
                    value={item.code}
                  >
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Voice dropdown */}
            <div className="form-group">
              <label htmlFor="voice">
                Voice
              </label>

              <select
                id="voice"
                value={voice}
                disabled={voicesLoading || loading}
                onChange={(e) =>
                  setVoice(e.target.value)
                }
              >
                {voices.length === 0 && (
                  <option value="">
                    {voicesLoading
                      ? "Loading voices..."
                      : "No voices available"}
                  </option>
                )}

                {voices.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.name} ({item.gender})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <p
              className="error-message"
              role="alert"
            >
              {error}
            </p>
          )}

          {/* Success message */}
          {success && (
            <p
              className="success-message"
              role="status"
            >
              {success}
            </p>
          )}

          {/* Action buttons */}
          <div className="button-group">

            {/* Generate speech button */}
            <button
              className="generate-btn"
              onClick={handleGenerate}
              disabled={
                loading || voicesLoading || !voice
              }
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner"
                    aria-hidden="true"
                  ></span>

                  Generating Speech...
                </>
              ) : (
                "🎙 Generate Speech"
              )}
            </button>

            {/* Clear button */}
            <button
              className="clear-btn"
              onClick={handleClear}
              disabled={loading}
            >
              Clear
            </button>
          </div>
        </section>

        {/* Generated audio card */}
        <section
          className="audio-card"
          aria-busy={loading}
        >
          <h2>Generated Audio</h2>

          {audioUrl ? (
            <>

              {/* Audio player */}
              <audio
                key={audioUrl}
                controls
                src={audioUrl}
                preload="metadata"
                style={{ width: "100%" }}
              >
                Your browser does not support audio.
              </audio>

              {/* Download button */}
              <button
                className="download-btn"
                onClick={handleDownload}
              >
                ⬇ Download MP3
              </button>
            </>
          ) : (
            <div className="audio-placeholder">

              {loading ? (
                <>

                  {/* Animated sound waves */}
                  <div
                    className="sound-wave"
                    aria-hidden="true"
                  >
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>

                  <p role="status">
                    Your audio is being generated...
                  </p>
                </>
              ) : (
                <>

                  {/* Default audio placeholder */}
                  <div
                    className="audio-icon"
                    aria-hidden="true"
                  >
                    🎧
                  </div>

                  <p>
                    Your generated audio will appear here.
                  </p>
                </>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="footer">
        <p>
          © 2026 Voice Studio | Text-to-Speech
        </p>
      </footer>
    </div>
  );
}

export default App;
