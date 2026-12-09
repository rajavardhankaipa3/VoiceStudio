import { useEffect, useRef, useState } from "react";
import { getQuotaErrorMessage } from "./utils/usageErrors";

import {
  getVoices,
  generateSpeech,
  getHistoryAudio
} from "./services/api";

import AIEnhancement from "./components/AIEnhancement";
import DocumentUpload from "./components/DocumentUpload";
import VoiceCustomization from "./components/VoiceCustomization";

import "./App.css";

const MAX_CHARACTERS = 500;

const DEFAULT_SETTINGS = {
  rate: 0,
  pitch: 0,
  volume: 0
};

const languages = [
  { code: "en-US", name: "English (United States)" },
  { code: "en-IN", name: "English (India)" },
  { code: "hi-IN", name: "Hindi" },
  { code: "te-IN", name: "Telugu" },
  { code: "ta-IN", name: "Tamil" },
  { code: "es-ES", name: "Spanish" },
  { code: "fr-FR", name: "French" },
  { code: "de-DE", name: "German" }
];

export default function VoiceStudio() {

  // State variables

  const [text, setText] = useState("");
  const [language, setLanguage] = useState("en-US");
  const [voice, setVoice] = useState("");
  const [voices, setVoices] = useState([]);

  const [voicesLoading, setVoicesLoading] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [audioUrl, setAudioUrl] = useState("");
  const [historyId, setHistoryId] = useState("");

  const [error, setError] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [success, setSuccess] = useState("");

  const [resetKey, setResetKey] = useState(0);

  // Voice customization settings

  const [voiceSettings, setVoiceSettings] =
    useState({ ...DEFAULT_SETTINGS });

  const [generatedSettings, setGeneratedSettings] =
    useState(null);
  const [audioMetadata, setAudioMetadata] =
    useState(null);

  // References

  const audioUrlRef = useRef("");
  const mountedRef = useRef(false);
  const generatingRef = useRef(false);

  // Text statistics

  const characterCount = text.length;

  const wordCount = text.trim()
    ? text.trim().split(/\s+/).length
    : 0;

  const progress =
    (characterCount / MAX_CHARACTERS) * 100;

  // Component lifecycle

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = "";
      }

    };

  }, []);

  // Load available voices

  useEffect(() => {

    let cancelled = false;

    const loadVoices = async () => {

      try {

        setVoicesLoading(true);
        setVoiceError("");
        setVoices([]);
        setVoice("");

        const data = await getVoices(language);

        if (cancelled) return;

        const availableVoices = Array.isArray(
          data.voices
        )
          ? data.voices
          : [];

        setVoices(availableVoices);

        if (availableVoices.length > 0) {

          setVoice(availableVoices[0].id);

        } else {

          setVoiceError(
            "No voices are available for this language."
          );

        }

      } catch (err) {

        if (cancelled) return;

        setVoices([]);
        setVoice("");

        setVoiceError(
          err.response?.data?.message ||
          "Unable to load available voices."
        );

      } finally {

        if (!cancelled) {
          setVoicesLoading(false);
        }

      }

    };

    loadVoices();

    return () => {
      cancelled = true;
    };

  }, [language]);

  // Clear generated audio

 const clearAudio = () => {

  if (audioUrlRef.current) {
    URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = "";
  }

  setAudioUrl("");
  setHistoryId("");
  setGeneratedSettings(null);
  setAudioMetadata(null);

};

  // Handle text input

  const handleTextChange = (event) => {

    const value = event.target.value;

    if (value.length <= MAX_CHARACTERS) {

      setText(value);
      setError("");
      setSuccess("");

      clearAudio();

    }

  };

  // Apply extracted document text

  const handleApplyDocumentText = (documentText) => {

    if (generatingRef.current) return;

    if (
      typeof documentText !== "string" ||
      !documentText.trim()
    ) {

      setError("Document text is empty.");
      return;

    }

    if (documentText.length > MAX_CHARACTERS) {

      setError(
        "Document text must not exceed 500 characters."
      );

      return;

    }

    setText(documentText);

    clearAudio();

    setError("");

    setSuccess(
      "Document text applied successfully. Ready for AI enhancement or speech generation."
    );

  };

  // Apply AI-enhanced text

  const handleApplyEnhancedText = (enhancedText) => {

    if (generatingRef.current) return;

    if (
      typeof enhancedText !== "string" ||
      !enhancedText.trim()
    ) {

      setError("Enhanced text is empty.");
      return;

    }

    if (enhancedText.length > MAX_CHARACTERS) {

      setError(
        "Enhanced text must not exceed 500 characters."
      );

      return;

    }

    setText(enhancedText);

    clearAudio();

    setError("");

    setSuccess(
      "AI-enhanced text applied successfully."
    );

  };

  // Language selection

  const handleLanguageChange = (event) => {

    setLanguage(event.target.value);
    setVoice("");
    setVoices([]);
    setVoicesLoading(true);

    setError("");
    setSuccess("");

    clearAudio();

  };

  // Voice selection

  const handleVoiceChange = (event) => {

    setVoice(event.target.value);

    setError("");
    setSuccess("");

    clearAudio();

  };

  // Handle voice customization

  const handleVoiceSettingsChange = (settings) => {

    if (generatingRef.current) return;

    setVoiceSettings(settings);

    setError("");
    setSuccess("");

    clearAudio();

  };

  // Generate customized speech

  const handleGenerate = async () => {

    if (
      generatingRef.current ||
      voicesLoading
    ) return;

    setError("");
    setSuccess("");

    const cleanText = text.trim();

    // Validate text

    if (!cleanText) {

      setError(
        "Please enter some text to generate speech."
      );

      return;

    }

    if (cleanText.length > MAX_CHARACTERS) {

      setError(
        "Text must not exceed 500 characters."
      );

      return;

    }

    // Validate language

    if (!language) {

      setError("Please select a language.");
      return;

    }

    // Validate voice

    if (
      !voice ||
      !voices.some((item) => item.id === voice)
    ) {

      setError("Please select a valid voice.");
      return;

    }

    let speechSaved = false;

    generatingRef.current = true;

    try {

      setLoading(true);

      clearAudio();

      // Send text and voice customization settings

      const data = await generateSpeech(
        cleanText,
        language,
        voice,
        voiceSettings
      );

      if (!mountedRef.current) return;

      if (!data.success || !data.historyId) {

        throw new Error(
          data.message ||
          "Speech generation failed."
        );

      }

      speechSaved = true;

     setHistoryId(data.historyId);

// Save cloud audio metadata

setAudioMetadata({
  storageType: data.storageType || "local",
  audioFormat: data.audioFormat || "mp3",
  audioSize: data.audioSize || 0,
  audioDuration: data.audioDuration || 0,
  audioExpiresAt: data.audioExpiresAt || null
});

// Save settings returned by backend

setGeneratedSettings(
  data.voiceSettings || null
);

      // Retrieve protected audio

      const audioBlob = await getHistoryAudio(
        data.historyId
      );

      if (!mountedRef.current) return;

      if (
        !(audioBlob instanceof Blob) ||
        audioBlob.size === 0
      ) {

        throw new Error(
          "The generated audio is empty."
        );

      }

      const objectUrl =
        URL.createObjectURL(audioBlob);

      audioUrlRef.current = objectUrl;

      setAudioUrl(objectUrl);

      setSuccess(
        "Speech generated successfully and saved to your history."
      );

    } catch (err) {

      if (!mountedRef.current) return;

      const status = err.response?.status;

      const responseMessage =
        err.response?.data?.message;

      if (status === 401) {

        setError(
          "Your session has expired. Please log in again."
        );

      } else if (status === 429) {

  setError(
    getQuotaErrorMessage(err) ||
    "Too many requests. Please wait a moment and try again."
  );

      } else if (status === 410) {

        setError(
          "The generated audio is no longer available."
        );

      } else if (speechSaved) {

        setError(
          "Speech was saved to your history, but audio playback could not be loaded. Please check your History page."
        );

      } else {

        setError(
          responseMessage ||
          err.message ||
          "Unable to generate speech."
        );

      }

    } finally {

      generatingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }

    }

  };

  // Download MP3

  const handleDownload = () => {

    if (!audioUrl) {

      setError("Please generate speech first.");
      return;

    }

    const link = document.createElement("a");

    link.href = audioUrl;

    link.download =
      `voice-studio-${historyId || Date.now()}.mp3`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

  };

  // Reset application inputs

  const handleClear = () => {

    if (generatingRef.current) return;

    setText("");

    setError("");
    setSuccess("");

    setVoiceSettings({ ...DEFAULT_SETTINGS });

    clearAudio();

    setResetKey((previous) => previous + 1);

  };

  return (

    <div className="app-container">

      {/* Application Header */}

      <header className="app-header">

        <div className="logo-icon">
          🎙️
        </div>

        <h1>Voice Studio</h1>

        <p>
          Transform text and documents into
          natural-sounding speech with AI-powered
          enhancement and advanced voice customization.
        </p>

        <div className="feature-badges">

          <span>✨ AI Powered</span>
          <span>📄 Document Upload</span>
          <span>🌍 Multilingual</span>
          <span>🎧 Neural Voices</span>
          <span>🎛️ Voice Customization</span>
          <span>🔒 Secure Audio</span>
          <span>⬇️ MP3 Download</span>

        </div>

      </header>

      <main className="main-container">

        <section className="tts-card">

          {/* Text Input */}

          <div className="form-group">

            <label htmlFor="speech-text">
              Enter Your Text
            </label>

            <textarea
              id="speech-text"
              className="text-input"
              placeholder="Type your text, paste content or upload a document..."
              value={text}
              onChange={handleTextChange}
              maxLength={MAX_CHARACTERS}
              rows={7}
              disabled={loading}
            />

            <div className="text-stats">

              <span>
                {wordCount}{" "}
                {wordCount === 1 ? "word" : "words"}
              </span>

              <span>
                {characterCount}/{MAX_CHARACTERS}
                {" "}characters
              </span>

            </div>

            <div className="character-progress">

              <div
                style={{
                  width: `${progress}%`,
                  height: "100%",
                  borderRadius: "inherit",
                  background:
                    progress >= 90
                      ? "#ef4444"
                      : "linear-gradient(90deg, #6366f1, #8b5cf6)",
                  transition: "width 0.2s ease"
                }}
              />

            </div>

          </div>

          {/* Document Upload */}

          <fieldset
            disabled={loading}
            style={{
              border: "none",
              padding: 0,
              margin: 0,
              minWidth: 0
            }}
          >

            <DocumentUpload
              key={`document-${resetKey}`}
              onApply={handleApplyDocumentText}
            />

          </fieldset>

          {/* AI Text Enhancement */}

          <fieldset
            disabled={loading}
            style={{
              border: "none",
              padding: 0,
              margin: 0,
              minWidth: 0
            }}
          >

            <AIEnhancement
              key={`ai-${resetKey}`}
              text={text}
              onApply={handleApplyEnhancedText}
            />

          </fieldset>

          {/* Language and Voice Selection */}

          <div className="selection-row">

            <div className="form-group">

              <label htmlFor="language">
                🌍 Select Language
              </label>

              <select
                id="language"
                value={language}
                onChange={handleLanguageChange}
                disabled={loading}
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

            <div className="form-group">

              <label htmlFor="voice">
                🎤 Select Voice
              </label>

              <select
                id="voice"
                value={voice}
                onChange={handleVoiceChange}
                disabled={
                  loading ||
                  voicesLoading ||
                  voices.length === 0
                }
              >

                {voicesLoading && (
                  <option value="">
                    Loading voices...
                  </option>
                )}

                {!voicesLoading &&
                  voices.length === 0 && (

                    <option value="">
                      No voices available
                    </option>

                  )}

                {voices.map((item) => (

                  <option
                    key={item.id}
                    value={item.id}
                  >

                    {item.name || item.id}

                    {item.gender
                      ? ` (${item.gender})`
                      : ""}

                  </option>

                ))}

              </select>

            </div>

          </div>

          {/* Voice Loading Error */}

          {voiceError && (

            <div
              className="error-message"
              role="alert"
            >
              ⚠️ {voiceError}
            </div>

          )}

          {/* NEW: Voice Customization */}

          <VoiceCustomization
            settings={voiceSettings}
            onChange={handleVoiceSettingsChange}
            disabled={loading}
          />

          {/* Generate and Clear Buttons */}

          <div className="button-group">

            <button
              type="button"
              className="generate-btn"
              onClick={handleGenerate}
              disabled={
                loading ||
                voicesLoading ||
                !voice ||
                !text.trim()
              }
            >

              {loading ? (

                <>
                  <span className="spinner" />
                  Generating Speech...
                </>

              ) : (

                "🎙️ Generate Speech"

              )}

            </button>

            <button
              type="button"
              className="clear-btn"
              onClick={handleClear}
              disabled={loading}
            >
              Clear
            </button>

          </div>

          {/* Loading Animation */}

          {loading && (

            <div
              className="loading-section"
              role="status"
            >

              <div className="sound-wave">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>

              <p>
                Generating your customized speech...
              </p>

            </div>

          )}

          {/* Error Message */}

          {error && (

            <div
              className="error-message"
              role="alert"
            >
              ⚠️ {error}
            </div>

          )}

          {/* Success Message */}

          {success && (

            <div
              className="success-message"
              role="status"
            >
              ✓ {success}
            </div>

          )}

          {/* Generated Audio */}

          {audioUrl && (

            <section className="audio-section">

              <div className="audio-header">

                <h2>🎧 Generated Audio</h2>

                <div className="generated-settings">

  <span className="audio-badge">
    {audioMetadata?.audioFormat?.toUpperCase() || "MP3"}
  </span>

  {audioMetadata?.storageType === "cloudinary" && (
    <span>
      ☁️ Cloud Storage
    </span>
  )}

  {audioMetadata?.storageType === "local" && (
    <span>
      💾 Local Storage
    </span>
  )}

</div>

              </div>
{audioMetadata && (
  <div className="generated-settings">

    <span>
      ⏱️ Duration: {
        audioMetadata.audioDuration > 0
          ? `${Number(audioMetadata.audioDuration).toFixed(2)} sec`
          : "Unavailable"
      }
    </span>

    <span>
      📦 File Size: {
        audioMetadata.audioSize > 0
          ? `${(audioMetadata.audioSize / 1024).toFixed(2)} KB`
          : "Unavailable"
      }
    </span>

  </div>
)}
              {/* Applied Voice Settings */}

              {generatedSettings && (

                <div className="generated-settings">

                  <span>
                    ⚡ Speed: {generatedSettings.rate}
                  </span>

                  <span>
                    🎵 Pitch: {generatedSettings.pitch}
                  </span>

                  <span>
                    🔊 Volume: {generatedSettings.volume}
                  </span>

                </div>

              )}

              {/* Audio Player */}

              <audio
                key={audioUrl}
                className="audio-player"
                controls
                preload="metadata"
                src={audioUrl}
                onError={() => {
                  setError(
                    "Unable to play the generated audio."
                  );
                }}
              >
                Your browser does not support audio playback.
              </audio>

              {/* Download Audio */}

              <button
                type="button"
                className="download-btn"
                onClick={handleDownload}
              >
                ⬇️ Download MP3
              </button>

              <div className="audio-note">

                <p>
                  🔒 Audio is retrieved through an
                  authenticated request and saved
                  in your speech history.
                </p>

               {audioMetadata?.storageType === "cloudinary" ? (
  <p>
    ☁️ Your audio is stored securely in Cloudinary.
    You can access it again from your Speech History.
  </p>
) : (
  <p>
    Local server audio files expire after one hour.
  </p>
)}
                <p>
                  Download your audio to keep
                  a permanent copy.
                </p>

              </div>

            </section>

          )}

        </section>

      </main>

      {/* Footer */}

      <footer className="app-footer">

        <p>
          Voice Studio — AI-Powered
          Text-to-Speech Platform
        </p>

        <p>
          Built with React, Node.js, Express,
          MongoDB, Groq AI, Edge TTS and Cloudinary.
        </p>

        <p>
          © {new Date().getFullYear()} Voice Studio
        </p>

      </footer>

    </div>

  );

}