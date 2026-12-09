const {
  generateSpeech
} = require("../services/ttsService");

const {
  uploadAudio,
  deleteAudio
} = require("../services/cloudinaryService");

const {
  validateVoiceSettings
} = require("../utils/voiceSettings");

const SpeechHistory = require(
  "../models/SpeechHistory"
);

const voices = require("../utils/voices");

const fs = require("fs");
const path = require("path");

const MAX_CHARACTERS = 500;

// Get available voices

const getVoices = (req, res) => {

  const { language } = req.query;

  const filteredVoices = language
    ? voices.filter(
        (item) => item.language === language
      )
    : voices;

  return res.status(200).json({
    success: true,
    voices: filteredVoices
  });

};

// Generate speech and upload to Cloudinary

const convertTextToSpeech = async (req, res) => {

  let filePath = null;
  let cloudPublicId = null;
  let historySaved = false;

  try {

    const {
      text,
      language,
      voice,
      rate,
      pitch,
      volume
    } = req.body || {};

    // Validate text

    if (
      typeof text !== "string" ||
      !text.trim()
    ) {

      return res.status(400).json({
        success: false,
        message: "Text is required."
      });

    }

    const cleanText = text.trim();

    if (cleanText.length > MAX_CHARACTERS) {

      return res.status(400).json({
        success: false,
        message:
          "Text must not exceed 500 characters."
      });

    }

    // Validate language and voice

    const selectedVoice = voices.find(
      (item) =>
        item.id === voice &&
        item.language === language
    );

    if (!selectedVoice) {

      return res.status(400).json({
        success: false,
        message:
          "Invalid language or voice selection."
      });

    }

    // Validate customization settings

    let settings;

    try {

      settings = validateVoiceSettings({
        rate,
        pitch,
        volume
      });

    } catch (error) {

      return res.status(400).json({
        success: false,
        message: error.message
      });

    }

    // Generate temporary local MP3

    const fileName = await generateSpeech(
      cleanText,
      language,
      voice,
      settings.rate,
      settings.pitch,
      settings.volume
    );

    filePath = path.join(
      __dirname,
      "../audio",
      fileName
    );

    // Upload audio to Cloudinary

    const cloudAudio = await uploadAudio(
      filePath
    );

    cloudPublicId = cloudAudio.publicId;

    // Save speech history in MongoDB

    const history = await SpeechHistory.create({

      user: req.user._id,

      text: cleanText,

      language,

      voice,

      rate: settings.rate,

      pitch: settings.pitch,

      volume: settings.volume,

      storageType: "cloudinary",

      cloudinaryPublicId:
        cloudAudio.publicId,

      audioFormat:
        cloudAudio.format || "mp3",

      audioSize:
        cloudAudio.bytes || 0,

      audioDuration:
        cloudAudio.duration || 0,

      characterCount: cleanText.length,

      audioExpiresAt: null,

      isFavorite: false

    });

    historySaved = true;

    // Return protected audio endpoint

    return res.status(200).json({

      success: true,

      message:
        "Speech generated and stored successfully.",

      historyId: history._id,

      audioUrl:
        `/api/history/${history._id}/audio`,

      storageType: history.storageType,

      audioFormat: history.audioFormat,

      audioSize: history.audioSize,

      audioDuration: history.audioDuration,

      audioExpiresAt: null,

      voiceSettings: {

        rate: history.rate,

        pitch: history.pitch,

        volume: history.volume

      }

    });

  } catch (error) {

    // Remove cloud audio if database saving fails

    if (cloudPublicId && !historySaved) {

      try {

        await deleteAudio(cloudPublicId);

      } catch (cleanupError) {

        console.error(
          "Cloud cleanup failed:",
          cleanupError.name
        );

      }

    }

    console.error(
      "Speech generation error:",
      error.name
    );

    return res.status(500).json({

      success: false,

      message:
        "Unable to generate or store speech. Please try again."

    });

  } finally {

    // Remove temporary local MP3

    if (filePath) {

      await fs.promises
        .unlink(filePath)
        .catch((error) => {

          if (error.code !== "ENOENT") {

            console.error(
              "Temporary audio cleanup failed:",
              error.code
            );

          }

        });

    }

  }

};

module.exports = {
  getVoices,
  convertTextToSpeech
};