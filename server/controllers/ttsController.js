
const voices = require("../utils/voices");
const { generateSpeech } = require("../services/ttsService");

const getVoices = (req, res) => {
  const { language } = req.query;

  const availableVoices = language
    ? voices.filter((voice) => voice.language === language)
    : voices;

  res.status(200).json({
    success: true,
    voices: availableVoices
  });
};

const convertTextToSpeech = async (req, res) => {
  try {
    const { text, language, voice } = req.body || {};

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter some text."
      });
    }

    if (text.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Text cannot exceed 500 characters."
      });
    }

    const selectedVoice = voices.find(
      (item) =>
        item.id === voice && item.language === language
    );

    if (!selectedVoice) {
      return res.status(400).json({
        success: false,
        message: "Invalid language or voice selection."
      });
    }

    const fileName = await generateSpeech(
      text.trim(),
      language,
      voice
    );

    res.status(200).json({
      success: true,
      message: "Speech generated successfully.",
      audioUrl: `/audio/${fileName}`
    });

  } catch (error) {
    console.error("TTS Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate speech. Please try again."
    });
  }
};

module.exports = {
  getVoices,
  convertTextToSpeech
};
