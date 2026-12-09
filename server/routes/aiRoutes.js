const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  enhance
} = require("../controllers/aiController");

const protect = require("../middleware/authMiddleware");

const {
  enforceUsageLimit
} = require("../middleware/usageMiddleware");

const router = express.Router();

// Per-minute rate limit

const aiLimiter = rateLimit({

  windowMs: 60 * 1000,

  max: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many AI requests. Please try again after one minute."
  }

});

// Protected AI enhancement route

router.post(
  "/enhance",
  protect,
  aiLimiter,
  enforceUsageLimit("ai"),
  enhance
);

module.exports = router;