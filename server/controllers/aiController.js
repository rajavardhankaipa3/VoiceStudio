const { enhanceText } = require("../services/aiService");

const enhance = async (req, res) => {
  try {
    const { text, mode } = req.body || {};

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Text is required."
      });
    }

    const cleanText = text.trim();

    if (cleanText.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Text must not exceed 500 characters."
      });
    }

    const validModes = [
      "grammar",
      "summarize",
      "rewrite",
      "conversational"
    ];

    if (!validModes.includes(mode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enhancement mode."
      });
    }

    const enhancedText = await enhanceText(cleanText, mode);

    return res.status(200).json({
      success: true,
      message: "Text enhanced successfully.",
      mode,
      originalText: cleanText,
      enhancedText,
      originalLength: cleanText.length,
      enhancedLength: enhancedText.length,
      exceedsSpeechLimit: enhancedText.length > 500
    });

  } catch (error) {
    console.error("AI enhancement error:", error.name, error.status);

    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        message: "AI usage limit reached. Please try again later."
      });
    }

    return res.status(503).json({
      success: false,
      message: "AI enhancement is currently unavailable."
    });
  }
};

module.exports = { enhance };