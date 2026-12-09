
const {
  consumeUsage
} = require("../services/usageService");

const {
  USAGE_LIMITS,
  USAGE_FIELDS
} = require("../config/usageLimits");

// ==========================================
// Supported AI Enhancement Modes
// ==========================================

const VALID_AI_MODES = Object.freeze([
  "grammar",
  "summarize",
  "rewrite",
  "conversational"
]);

// ==========================================
// Daily Quota Enforcement Middleware
// ==========================================

const enforceUsageLimit = (type) => {

  if (
    !Object.prototype.hasOwnProperty.call(
      USAGE_FIELDS,
      type
    )
  ) {
    throw new Error("Invalid usage limit type.");
  }

  return async (req, res, next) => {

    try {

      // 1. Verify authenticated user

      if (!req.user || !req.user._id) {

        return res.status(401).json({
          success: false,
          message: "Authentication required."
        });

      }

      let characters = 0;

      // ======================================
      // 2. Validate Speech Input
      // ======================================

      if (type === "speech") {

        const text = req.body?.text;

        if (
          typeof text !== "string" ||
          !text.trim()
        ) {

          return res.status(400).json({
            success: false,
            message: "Text is required."
          });

        }

        characters = text.trim().length;

        if (
          characters >
          USAGE_LIMITS.charactersPerSpeech
        ) {

          return res.status(400).json({
            success: false,
            message:
              `Text cannot exceed ${USAGE_LIMITS.charactersPerSpeech} characters.`
          });

        }

      }

      // ======================================
      // 3. Validate AI Enhancement Input
      // ======================================

      if (type === "ai") {

        const text = req.body?.text;

        const mode = req.body?.mode;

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

        // Validate text length

        if (
          text.trim().length >
          USAGE_LIMITS.charactersPerSpeech
        ) {

          return res.status(400).json({
            success: false,
            message:
              `Text cannot exceed ${USAGE_LIMITS.charactersPerSpeech} characters.`
          });

        }

        // Validate enhancement mode
        // before consuming daily quota.

        if (
          typeof mode !== "string" ||
          !VALID_AI_MODES.includes(mode)
        ) {

          return res.status(400).json({
            success: false,
            message: "Invalid enhancement mode."
          });

        }

      }

      // ======================================
      // 4. Validate Document Upload
      // ======================================

      if (type === "document") {

        if (!req.file) {

          return res.status(400).json({
            success: false,
            message: "Please upload a document."
          });

        }

      }

      // ======================================
      // 5. Atomically Consume Daily Quota
      // ======================================

      const result = await consumeUsage(
        req.user._id,
        type,
        characters
      );

      const quota = result.usage[type];

      // ======================================
      // 6. Usage Response Headers
      // ======================================

      res.setHeader(
        "X-Usage-Limit",
        quota.limit
      );

      res.setHeader(
        "X-Usage-Remaining",
        quota.remaining
      );

      res.setHeader(
        "X-Usage-Reset",
        result.usage.resetAt
      );

      // ======================================
      // 7. Reject Exhausted Daily Quota
      // ======================================

      if (!result.allowed) {

        const retryAfter = Math.max(
          1,
          Math.ceil(
            (
              new Date(
                result.usage.resetAt
              ).getTime() - Date.now()
            ) / 1000
          )
        );

        res.setHeader(
          "Retry-After",
          retryAfter
        );

        return res.status(429).json({

          success: false,

          code: "DAILY_QUOTA_EXCEEDED",

          message: result.message,

          resource: type,

          limit: quota.limit,

          used: quota.used,

          remaining: quota.remaining,

          resetAt: result.usage.resetAt

        });

      }

      // ======================================
      // 8. Attach Daily Usage Information
      // ======================================

      req.dailyUsage = result.usage;

      // ======================================
      // 9. Continue to Controller
      // ======================================

      return next();

    } catch (error) {

      console.error(
        "Usage middleware error:",
        error.name
      );

      return res.status(503).json({

        success: false,

        message:
          "Unable to verify daily usage. Please try again later."

      });

    }

  };

};

// ==========================================
// Export Middleware
// ==========================================

module.exports = {
  enforceUsageLimit
};
