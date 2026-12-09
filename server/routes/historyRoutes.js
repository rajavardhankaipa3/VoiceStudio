const express = require("express");

const protect = require("../middleware/authMiddleware");

const {
  getSpeechHistory,
  getSpeechHistoryById,
  getHistoryAudio,
  deleteSpeechHistory
} = require("../controllers/historyController");

const router = express.Router();

router.use(protect);

router.get("/", getSpeechHistory);

router.get("/:id/audio", getHistoryAudio);

router.get("/:id", getSpeechHistoryById);

router.delete("/:id", deleteSpeechHistory);

module.exports = router;