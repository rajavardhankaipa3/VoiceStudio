
const express = require("express");

const {
  getVoices,
  convertTextToSpeech
} = require("../controllers/ttsController");

const router = express.Router();

router.get("/voices", getVoices);

router.post("/tts", convertTextToSpeech);

module.exports = router;
