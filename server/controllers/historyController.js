const mongoose = require("mongoose");
const SpeechHistory = require("../models/SpeechHistory");

const {
  getAudioUrl,
  deleteAudio
} = require("../services/cloudinaryService");

const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");

// Format speech history

const formatHistory = (history) => {

  const storageType = history.storageType || "local";

  const audioAvailable =
    storageType === "cloudinary"
      ? Boolean(history.cloudinaryPublicId)
      : Boolean(
          history.audioExpiresAt &&
          new Date(history.audioExpiresAt).getTime() >
            Date.now()
        );

  return {

    id: history._id,

    text: history.text,

    language: history.language,

    voice: history.voice,

    rate: history.rate || "+0%",

    pitch: history.pitch || "+0%",

    volume: history.volume || "+0%",

    storageType,

    audioFormat: history.audioFormat || "mp3",

    audioSize: history.audioSize || 0,

    audioDuration: history.audioDuration || 0,

    characterCount: history.characterCount,

    isFavorite: history.isFavorite,

    audioExpiresAt: history.audioExpiresAt,

    audioAvailable,

    audioUrl: audioAvailable
      ? `/api/history/${history._id}/audio`
      : null,

    createdAt: history.createdAt,

    updatedAt: history.updatedAt

  };

};

// Get all speech history

const getSpeechHistory = async (req, res) => {

  try {

    const history = await SpeechHistory.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    return res.status(200).json({

      success: true,

      count: history.length,

      history: history.map(formatHistory)

    });

  } catch (error) {

    console.error("History error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve speech history."
    });

  }

};

// Get individual speech record

const getSpeechHistoryById = async (req, res) => {

  try {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {

      return res.status(400).json({
        success: false,
        message: "Invalid history ID."
      });

    }

    const history = await SpeechHistory.findOne({
      _id: id,
      user: req.user._id
    });

    if (!history) {

      return res.status(404).json({
        success: false,
        message: "Speech history not found."
      });

    }

    return res.status(200).json({
      success: true,
      history: formatHistory(history)
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve speech history."
    });

  }

};

// Protected audio retrieval

const getHistoryAudio = async (req, res) => {

  try {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {

      return res.status(400).json({
        success: false,
        message: "Invalid history ID."
      });

    }

    const history = await SpeechHistory.findOne({
      _id: id,
      user: req.user._id
    });

    if (!history) {

      return res.status(404).json({
        success: false,
        message: "Audio not found."
      });

    }

    // Cloudinary audio

    if (history.storageType === "cloudinary") {

      if (!history.cloudinaryPublicId) {

        return res.status(410).json({
          success: false,
          message: "Cloud audio is unavailable."
        });

      }

      const signedUrl = getAudioUrl(
        history.cloudinaryPublicId
      );

      const response = await fetch(signedUrl, {
        signal: AbortSignal.timeout(60000)
      });

      if (response.status === 404) {

        await response.body?.cancel();

        return res.status(410).json({
          success: false,
          message: "Cloud audio is no longer available."
        });

      }

      if (!response.ok || !response.body) {

        await response.body?.cancel();

        return res.status(502).json({
          success: false,
          message: "Unable to retrieve cloud audio."
        });

      }

      res.setHeader(
        "Content-Type",
        "audio/mpeg"
      );

      res.setHeader(
        "Cache-Control",
        "private, no-store"
      );

      await pipeline(
        Readable.fromWeb(response.body),
        res
      );

      return;

    }

    // Legacy local audio

    if (
      !history.audioExpiresAt ||
      new Date(history.audioExpiresAt).getTime() <=
        Date.now()
    ) {

      return res.status(410).json({
        success: false,
        message: "Local audio has expired."
      });

    }

    if (!history.audioFile) {

      return res.status(410).json({
        success: false,
        message: "Audio file is unavailable."
      });

    }

    const filePath = path.join(
      __dirname,
      "../audio",
      path.basename(history.audioFile)
    );

    try {

      await fs.promises.access(filePath);

    } catch {

      return res.status(410).json({
        success: false,
        message: "Audio file is no longer available."
      });

    }

    res.setHeader(
      "Cache-Control",
      "private, no-store"
    );

    res.setHeader(
      "Content-Type",
      "audio/mpeg"
    );

    return res.sendFile(filePath, (error) => {

      if (error && !res.headersSent) {

        res.status(500).json({
          success: false,
          message: "Unable to retrieve local audio."
        });

      } else if (error) {

        res.destroy();

      }

    });

  } catch (error) {

    console.error(
      "Audio retrieval error:",
      error.name
    );

    if (res.headersSent || res.destroyed) {

      if (!res.destroyed) res.destroy();

      return;

    }

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve audio."
    });

  }

};

// Delete speech history and associated audio

const deleteSpeechHistory = async (req, res) => {

  try {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {

      return res.status(400).json({
        success: false,
        message: "Invalid history ID."
      });

    }

    const history = await SpeechHistory.findOne({
      _id: id,
      user: req.user._id
    });

    if (!history) {

      return res.status(404).json({
        success: false,
        message: "Speech history not found."
      });

    }

    // Delete Cloudinary audio

    if (
      history.storageType === "cloudinary" &&
      history.cloudinaryPublicId
    ) {

      const result = await deleteAudio(
        history.cloudinaryPublicId
      );

      if (
        result.result !== "ok" &&
        result.result !== "not found"
      ) {

        throw new Error("Cloud audio deletion failed.");

      }

    } else if (history.audioFile) {

      // Delete legacy local audio

      const filePath = path.join(
        __dirname,
        "../audio",
        path.basename(history.audioFile)
      );

      await fs.promises.unlink(filePath)
        .catch((error) => {

          if (error.code !== "ENOENT") {
            throw error;
          }

        });

    }

    // Delete database record

    await SpeechHistory.deleteOne({
      _id: id,
      user: req.user._id
    });

    return res.status(200).json({
      success: true,
      message: "Speech history deleted successfully."
    });

  } catch (error) {

    console.error(
      "Delete history error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to delete speech history."
    });

  }

};

module.exports = {

  formatHistory,

  getSpeechHistory,

  getSpeechHistoryById,

  getHistoryAudio,

  deleteSpeechHistory

};