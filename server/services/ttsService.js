
const { EdgeTTS } = require("node-edge-tts");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");

const generateSpeech = async (text, language, voice) => {
  const audioDirectory = path.join(__dirname, "../audio");

  fs.mkdirSync(audioDirectory, { recursive: true });

  const fileName = `${randomUUID()}.mp3`;

  const filePath = path.join(audioDirectory, fileName);

  const tts = new EdgeTTS({
    voice: voice,
    lang: language,
    outputFormat: "audio-24khz-48kbitrate-mono-mp3"
  });

  try {
    await tts.ttsPromise(text, filePath);
    return fileName;
  } catch (error) {
    await fs.promises.unlink(filePath).catch(() => {});
    throw error;
  }
};

module.exports = { generateSpeech };
