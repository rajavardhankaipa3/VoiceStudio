
import axios from "axios";

// ==========================================
// 1. Server Configuration
// ==========================================

export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  "http://localhost:5000";

const API = axios.create({
  baseURL: `${SERVER_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
});

// ==========================================
// 2. Attach JWT Token to API Requests
// ==========================================

API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ==========================================
// 3. Authentication APIs
// ==========================================

// Register User

export const registerUser = async (userData) => {
  const response = await API.post(
    "/auth/register",
    userData
  );

  return response.data;
};

// Login User

export const loginUser = async (credentials) => {
  const response = await API.post(
    "/auth/login",
    credentials
  );

  return response.data;
};

// Get Current User

export const getCurrentUser = async () => {
  const response = await API.get("/auth/me");

  return response.data;
};

// ==========================================
// 4. Text-to-Speech APIs
// ==========================================

// Get Available Voices

export const getVoices = async (language) => {
  const response = await API.get("/voices", {
    params: { language },
  });

  return response.data;
};

// Generate Speech

export const generateSpeech = async (
  text,
  language,
  voice,
  settings = {}
) => {
  const formatPercentage = (value = 0) => {
    return `${value >= 0 ? "+" : ""}${value}%`;
  };

  const response = await API.post(
    "/tts",
    {
      text,
      language,
      voice,
      rate: formatPercentage(settings.rate),
      pitch: formatPercentage(settings.pitch),
      volume: formatPercentage(settings.volume),
    },
    {
      timeout: 120000,
    }
  );

  return response.data;
};

// ==========================================
// 5. Speech History APIs
// ==========================================

// Get All Speech History

export const getSpeechHistory = async () => {
  const response = await API.get("/history");

  return response.data;
};

// Get Individual Speech History

export const getSpeechHistoryById = async (id) => {
  const response = await API.get(`/history/${id}`);

  return response.data;
};

// Get Protected History Audio

export const getHistoryAudio = async (id) => {
  const response = await API.get(
    `/history/${id}/audio`,
    {
      responseType: "blob",
      timeout: 120000,
    }
  );

  return response.data;
};

// Delete Speech History

export const deleteSpeechHistory = async (id) => {
  const response = await API.delete(
    `/history/${id}`
  );

  return response.data;
};

// ==========================================
// 6. Favorites APIs
// ==========================================

// Get All Favorites

export const getFavorites = async () => {
  const response = await API.get("/favorites");

  return response.data;
};

// Add or Remove Favorite

export const toggleFavorite = async (id) => {
  const response = await API.patch(
    `/favorites/${id}`
  );

  return response.data;
};

// ==========================================
// 7. AI Text Enhancement APIs
// ==========================================

// Enhance Text Using AI

export const enhanceText = async (text, mode) => {
  const response = await API.post(
    "/ai/enhance",
    {
      text,
      mode,
    }
  );

  return response.data;
};

// ==========================================
// 8. Document Extraction APIs
// ==========================================

// Extract Text from PDF, DOCX or TXT

export const extractDocument = async (file) => {
  const formData = new FormData();

  formData.append("file", file);

  const response = await API.post(
    "/documents/extract",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 120000,
    }
  );

  return response.data;
};

// ==========================================
// 9. Daily Usage Statistics API
// ==========================================

// Get Current User Daily Usage

export const getDailyUsage = async () => {
  const response = await API.get("/usage");

  return response.data;
};

// ==========================================
// 10. Administrator APIs
// ==========================================

// Get Administrator Profile

export const getAdminProfile = async () => {
  const response = await API.get("/admin/me");

  return response.data;
};

// Get All Users with Search, Filters and Pagination

export const getAdminUsers = async (filters = {}) => {
  const response = await API.get(
    "/admin/users",
    {
      params: filters,
    }
  );

  return response.data;
};

// Get Individual User Details

export const getAdminUserById = async (id) => {
  const response = await API.get(
    `/admin/users/${id}`
  );

  return response.data;
};

// Activate or Deactivate User Account

export const updateAdminUserStatus = async (
  id,
  isActive
) => {
  const response = await API.patch(
    `/admin/users/${id}/status`,
    {
      isActive,
    }
  );

  return response.data;
};

// ==========================================
// 11. Automatic Daily Usage Refresh
// ==========================================

const notifyUsageUpdate = (config) => {
  const method = config?.method?.toLowerCase();

  const url = config?.url?.split("?")[0];

  const usageEndpoints = [
    "/tts",
    "/ai/enhance",
    "/documents/extract",
  ];

  if (
    method === "post" &&
    usageEndpoints.includes(url)
  ) {
    window.dispatchEvent(
      new CustomEvent("voice-studio:usage-updated")
    );
  }
};

// ==========================================
// 12. Response Interceptor
// ==========================================

API.interceptors.response.use(
  (response) => {
    notifyUsageUpdate(response.config);

    return response;
  },

  (error) => {
    notifyUsageUpdate(error.config);

    return Promise.reject(error);
  }
);

// ==========================================
// 13. Export Axios Instance
// ==========================================

export default API;
