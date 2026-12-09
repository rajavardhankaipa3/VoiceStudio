const express = require("express");

const {
  getVoices,
  convertTextToSpeech,
} = require("../controllers/ttsController");

const protect = require("../middleware/authMiddleware");

const {
  enforceUsageLimit
} = require("../middleware/usageMiddleware");

const router = express.Router();

// Public route

router.get("/voices", getVoices);

// Protected route with daily usage limit

router.post(
  "/tts",
  protect,
  enforceUsageLimit("speech"),
  convertTextToSpeech
);

module.exports = router;