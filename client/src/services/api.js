import axios from "axios";

export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

const API = axios.create({
  baseURL: `${SERVER_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
});

// Fetch available voices
export const getVoices = async (language) => {
  const response = await API.get("/voices", {
    params: { language },
  });

  return response.data;
};

// Generate speech
export const generateSpeech = async (
  text,
  language,
  voice
) => {
  const response = await API.post("/tts", {
    text,
    language,
    voice,
  });

  return response.data;
};

export default API;