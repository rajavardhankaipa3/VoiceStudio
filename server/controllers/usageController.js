const {
  getUsage
} = require("../services/usageService");

const {
  USAGE_LIMITS
} = require("../config/usageLimits");

// ==========================================
// Get authenticated user's daily usage
// ==========================================

const getDailyUsage = async (req, res) => {

  try {

    const usage = await getUsage(req.user._id);

    return res.status(200).json({

      success: true,

      message: "Daily usage retrieved successfully.",

      usage,

      limits: {
        charactersPerSpeech:
          USAGE_LIMITS.charactersPerSpeech,

        documentSizeMB:
          USAGE_LIMITS.documentSizeMB
      }

    });

  } catch (error) {

    console.error(
      "Usage controller error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve daily usage."
    });

  }

};

module.exports = {
  getDailyUsage
};