
import { useEffect, useState } from "react";

import Navbar from "../components/Navbar";

import {
  getSpeechHistory,
  getHistoryAudio,
  deleteSpeechHistory,
  getFavorites,
  toggleFavorite,
} from "../services/api";

import "./History.css";

// Format audio file size

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) {
    return "Unavailable";
  }

  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return `${(bytes / 1024).toFixed(2)} KB`;
};

// Format audio duration

const formatDuration = (seconds) => {
  if (!seconds || seconds <= 0) {
    return "Unavailable";
  }

  return `${Number(seconds).toFixed(2)} sec`;
};

// Audio error messages

const getAudioError = (err, action) => {
  const status = err.response?.status;

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 404) {
    return "Audio recording not found.";
  }

  if (status === 410) {
    return "This audio recording is no longer available.";
  }

  if (status === 429) {
    return "Too many requests. Please try again later.";
  }

  if (status === 502) {
    return "Unable to retrieve audio from cloud storage.";
  }

  return `Unable to ${action} audio. Please try again.`;
};

export default function History({
  favoritesOnly = false,
}) {

  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [audioUrl, setAudioUrl] = useState("");
  const [playingId, setPlayingId] = useState(null);

  // ==========================================
  // Load history or favorites
  // ==========================================

  const loadHistory = async () => {

    try {

      setLoading(true);
      setError("");

      const data = favoritesOnly
        ? await getFavorites()
        : await getSpeechHistory();

      setHistory(
        favoritesOnly
          ? data.favorites || []
          : data.history || []
      );

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to load speech records."
      );

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {

    loadHistory();

  }, [favoritesOnly]);

  // ==========================================
  // Release temporary audio URLs
  // ==========================================

  useEffect(() => {

    return () => {

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }

    };

  }, [audioUrl]);

  // ==========================================
  // Search functionality
  // ==========================================

  const filteredHistory = history.filter((item) => {

    const query = search.toLowerCase().trim();

    return (
      (item.text || "").toLowerCase().includes(query) ||
      (item.language || "").toLowerCase().includes(query) ||
      (item.voice || "").toLowerCase().includes(query) ||
      (item.storageType || "").toLowerCase().includes(query)
    );

  });

  // ==========================================
  // Statistics
  // ==========================================

  const totalCharacters = history.reduce(
    (total, item) =>
      total + (Number(item.characterCount) || 0),
    0
  );

  const totalFavorites = history.filter(
    (item) => item.isFavorite
  ).length;

  const totalCloudRecordings = history.filter(
    (item) => item.storageType === "cloudinary"
  ).length;

  // ==========================================
  // Add or remove favorite
  // ==========================================

  const handleFavorite = async (id) => {

    setError("");
    setSuccess("");
    setBusy(true);

    try {

      const data = await toggleFavorite(id);

      setHistory((previous) => {

        const updated = previous.map((item) =>
          item.id === id
            ? {
                ...item,
                isFavorite: data.isFavorite,
              }
            : item
        );

        return favoritesOnly
          ? updated.filter(
              (item) => item.isFavorite
            )
          : updated;

      });

      if (
        favoritesOnly &&
        !data.isFavorite &&
        playingId === id
      ) {

        setAudioUrl("");
        setPlayingId(null);

      }

      setSuccess(
        data.message ||
        "Favorite updated successfully."
      );

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to update favorite."
      );

    } finally {

      setBusy(false);

    }

  };

  // ==========================================
  // Mark unavailable audio
  // ==========================================

  const markAudioUnavailable = (id) => {

    setHistory((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              audioAvailable: false,
            }
          : item
      )
    );

    if (playingId === id) {

      setAudioUrl("");
      setPlayingId(null);

    }

  };

  // ==========================================
  // Play audio
  // ==========================================

  const handlePlay = async (id) => {

    setError("");
    setSuccess("");
    setBusy(true);

    try {

      const blob = await getHistoryAudio(id);

      if (
        !(blob instanceof Blob) ||
        blob.size === 0
      ) {

        throw new Error("Audio file is empty.");

      }

      const url = URL.createObjectURL(blob);

      setAudioUrl(url);
      setPlayingId(id);

    } catch (err) {

      if (err.response?.status === 410) {

        markAudioUnavailable(id);

      }

      setError(getAudioError(err, "play"));

    } finally {

      setBusy(false);

    }

  };

  // ==========================================
  // Download audio
  // ==========================================

  const handleDownload = async (id) => {

    setError("");
    setSuccess("");
    setBusy(true);

    try {

      const blob = await getHistoryAudio(id);

      if (
        !(blob instanceof Blob) ||
        blob.size === 0
      ) {

        throw new Error("Audio file is empty.");

      }

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `voice-studio-${id}.mp3`;

      document.body.appendChild(link);

      link.click();
      link.remove();

      setTimeout(
        () => URL.revokeObjectURL(url),
        1000
      );

      setSuccess("Audio download started.");

    } catch (err) {

      if (err.response?.status === 410) {

        markAudioUnavailable(id);

      }

      setError(getAudioError(err, "download"));

    } finally {

      setBusy(false);

    }

  };

  // ==========================================
  // Delete speech record
  // ==========================================

  const handleDelete = async (id) => {

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this speech and its audio?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setBusy(true);

    try {

      await deleteSpeechHistory(id);

      setHistory((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (playingId === id) {

        setAudioUrl("");
        setPlayingId(null);

      }

      setSuccess("Speech deleted successfully.");

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to delete speech."
      );

    } finally {

      setBusy(false);

    }

  };

  // ==========================================
  // User interface
  // ==========================================

  return (

    <div className="history-page">

      <Navbar />

      <main className="history-container">

        <div className="history-heading">

          <h1>
            {favoritesOnly
              ? "★ Favorite Speeches"
              : "Speech History"}
          </h1>

          <p>
            {favoritesOnly
              ? "Access and manage your favorite speech records."
              : "View and manage your previously generated speech."}
          </p>

        </div>

        {/* Statistics */}

        <div className="history-stats">

          <div className="history-stat-card">

            <span>
              {favoritesOnly
                ? "Favorite Speeches"
                : "Total Speeches"}
            </span>

            <h2>{history.length}</h2>

          </div>

          <div className="history-stat-card">

            <span>Total Characters</span>

            <h2>{totalCharacters}</h2>

          </div>

          <div className="history-stat-card">

            <span>Favorites</span>

            <h2 className="favorite-count">
              {totalFavorites}
            </h2>

          </div>

          <div className="history-stat-card">

            <span>☁️ Cloud Recordings</span>

            <h2>{totalCloudRecordings}</h2>

          </div>

        </div>

        {/* Search and Refresh */}

        <div className="history-toolbar">

          <input
            type="search"
            aria-label="Search speech records"
            placeholder={
              favoritesOnly
                ? "Search favorite speeches..."
                : "Search text, language, voice or storage..."
            }
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

          <button
            onClick={loadHistory}
            disabled={loading || busy}
          >
            Refresh
          </button>

        </div>

        {/* Messages */}

        {error && (

          <div
            className="history-error"
            role="alert"
          >
            {error}
          </div>

        )}

        {success && (

          <div
            className="history-success"
            role="status"
          >
            {success}
          </div>

        )}

        {/* Speech Records */}

        {loading ? (

          <div className="history-empty">
            Loading speech records...
          </div>

        ) : filteredHistory.length === 0 ? (

          <div className="history-empty">

            <h2>
              {search.trim()
                ? "No matching records"
                : favoritesOnly
                  ? "No favorite speeches yet"
                  : "No speech records found"}
            </h2>

            <p>
              {search.trim()
                ? "Try a different search."
                : favoritesOnly
                  ? "Mark speeches as favorites from your History page."
                  : "Generate speech to start building your history."}
            </p>

          </div>

        ) : (

          <div className="history-list">

            {filteredHistory.map((item) => {

              const isCloudAudio =
                item.storageType === "cloudinary";

              const audioAvailable =
                item.audioAvailable === true &&
                (
                  isCloudAudio ||
                  Boolean(
                    item.audioExpiresAt &&
                    new Date(
                      item.audioExpiresAt
                    ).getTime() > Date.now()
                  )
                );

              return (

                <article
                  className={`history-card ${
                    item.isFavorite
                      ? "favorite-card"
                      : ""
                  }`}
                  key={item.id}
                >

                  {/* Speech text and star */}

                  <div className="history-card-header">

                    <p className="history-text">
                      {item.text}
                    </p>

                    <button
                      type="button"
                      className={`favorite-star ${
                        item.isFavorite
                          ? "active"
                          : ""
                      }`}
                      disabled={busy}
                      aria-pressed={item.isFavorite}
                      aria-label={
                        item.isFavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      title={
                        item.isFavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      onClick={() =>
                        handleFavorite(item.id)
                      }
                    >
                      {item.isFavorite ? "★" : "☆"}
                    </button>

                  </div>

                  {/* Basic metadata */}

                  <div className="history-meta">

                    <span>{item.language}</span>

                    <span>{item.voice}</span>

                    <span>
                      {item.characterCount} characters
                    </span>

                    {item.isFavorite && (

                      <span className="favorite-badge">
                        ★ Favorite
                      </span>

                    )}

                  </div>

                  {/* Storage metadata */}

                  <div className="history-meta">

                    <span>
                      {isCloudAudio
                        ? "☁️ Cloud Storage"
                        : "💾 Local Storage"}
                    </span>

                    <span>
                      {(item.audioFormat || "mp3").toUpperCase()}
                    </span>

                    <span>
                      ⏱️ Duration: {
                        formatDuration(item.audioDuration)
                      }
                    </span>

                    <span>
                      📦 Size: {
                        formatFileSize(item.audioSize)
                      }
                    </span>

                  </div>

                  {/* Voice customization metadata */}

                  <div className="history-meta">

                    <span>
                      ⚡ Speed: {item.rate || "+0%"}
                    </span>

                    <span>
                      🎵 Pitch: {item.pitch || "+0%"}
                    </span>

                    <span>
                      🔊 Volume: {item.volume || "+0%"}
                    </span>

                  </div>

                  {/* Created date */}

                  <div className="history-date">

                    {new Date(
                      item.createdAt
                    ).toLocaleString()}

                  </div>

                  {/* Audio availability */}

                  {audioAvailable ? (

                    <p
                      style={{
                        color: "#22c55e",
                        fontSize: "13px",
                        margin: "10px 0"
                      }}
                    >

                      {isCloudAudio
                        ? "☁️ Cloud audio available"
                        : "✓ Local audio available"}

                    </p>

                  ) : (

                    <p className="history-expired">

                      {isCloudAudio
                        ? "Cloud audio is unavailable. Text is still available."
                        : "Local audio expired or unavailable. Text is still available."}

                    </p>

                  )}

                  {/* Action buttons */}

                  <div className="history-actions">

                    <button
                      type="button"
                      disabled={
                        !audioAvailable || busy
                      }
                      onClick={() =>
                        handlePlay(item.id)
                      }
                    >
                      ▶ Play
                    </button>

                    <button
                      type="button"
                      disabled={
                        !audioAvailable || busy
                      }
                      onClick={() =>
                        handleDownload(item.id)
                      }
                    >
                      ↓ Download
                    </button>

                    <button
                      type="button"
                      className={`favorite-button ${
                        item.isFavorite
                          ? "active"
                          : ""
                      }`}
                      disabled={busy}
                      onClick={() =>
                        handleFavorite(item.id)
                      }
                    >

                      {item.isFavorite
                        ? "★ Remove Favorite"
                        : "☆ Add Favorite"}

                    </button>

                    <button
                      type="button"
                      className="history-delete"
                      disabled={busy}
                      onClick={() =>
                        handleDelete(item.id)
                      }
                    >
                      Delete
                    </button>

                  </div>

                  {/* Audio player */}

                  {playingId === item.id &&
                    audioUrl && (

                      <audio
                        key={audioUrl}
                        controls
                        autoPlay
                        src={audioUrl}
                        className="history-audio"
                        onError={() =>
                          setError(
                            "Unable to play this audio recording."
                          )
                        }
                      />

                  )}

                </article>

              );

            })}

          </div>

        )}

      </main>

    </div>

  );

}
