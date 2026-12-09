
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const User = require("./models/User");
const DailyUsage = require("./models/DailyUsage");
const aiRoutes = require("./routes/aiRoutes");

const connectDB = require("./config/db");
const ttsRoutes = require("./routes/ttsRoutes");
const historyRoutes = require("./routes/historyRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const documentRoutes = require("./routes/documentRoutes");
const usageRoutes = require("./routes/usageRoutes");
const adminRoutes = require("./routes/adminRoutes");
const app = express();

const PORT = process.env.PORT || 5000;
const CLIENT_URL =
  process.env.CLIENT_URL || "http://localhost:5173";

// ==========================================
// 1. Security Middleware
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// ==========================================
// 2. CORS Configuration
// ==========================================

app.use(
  cors({
    origin: CLIENT_URL,
    methods: ["GET", "POST", "PUT", "DELETE","PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ==========================================
// 3. Body Parser
// ==========================================

app.use(express.json({ limit: "20kb" }));

// ==========================================
// 4. Audio Directory
// ==========================================

const audioDirectory = path.join(__dirname, "audio");

fs.mkdirSync(audioDirectory, {
  recursive: true,
});

// Serve generated audio files


// ==========================================
// 5. Rate Limiting
// ==========================================

const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many requests. Please try again after one minute.",
  },
});

app.use("/api/tts", ttsLimiter);

// ==========================================
// 6. Home Route
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Voice Studio API is running.",
  });
});

// ==========================================
// 7. Health Check Route
// ==========================================

app.get("/api/health", (req, res) => {
  const databaseConnected =
    mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "Voice Studio backend is healthy."
      : "Database connection unavailable.",
    database: databaseConnected
      ? "Connected"
      : "Disconnected",
    uptime: process.uptime(),
  });
});

// ==========================================
// 8. Text-to-Speech Routes
// ==========================================

app.use("/api", ttsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/usage", usageRoutes);
app.use("/api/admin", adminRoutes);
// ==========================================
// 9. Automatic Audio Cleanup
// ==========================================

const AUDIO_MAX_AGE = 60 * 60 * 1000;

const CLEANUP_INTERVAL = 15 * 60 * 1000;

const cleanupOldAudio = async () => {
  try {
    const files = await fs.promises.readdir(
      audioDirectory,
      { withFileTypes: true }
    );

    const now = Date.now();

    for (const file of files) {
      if (
        !file.isFile() ||
        !file.name.toLowerCase().endsWith(".mp3")
      ) {
        continue;
      }

      const filePath = path.join(
        audioDirectory,
        file.name
      );

      try {
        const stats = await fs.promises.stat(filePath);

        if (now - stats.mtimeMs > AUDIO_MAX_AGE) {
          await fs.promises.unlink(filePath);

          console.log(
            `Deleted expired audio: ${file.name}`
          );
        }
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error(
            "Audio cleanup file error:",
            error.message
          );
        }
      }
    }
  } catch (error) {
    console.error(
      "Audio cleanup error:",
      error.message
    );
  }
};

// ==========================================
// 10. Handle Unknown Routes
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// ==========================================
// 11. Global Error Handling
// ==========================================

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request payload is too large.",
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request.",
    });
  }

  console.error("Server error:", err.message);

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// ==========================================
// 12. Connect MongoDB and Start Server
// ==========================================

const startServer = async () => {
  try {
    // Connect to MongoDB Atlas
    await connectDB();
    await User.init();
    await DailyUsage.init();

    console.log("Database models initialized successfully");
    // Remove expired audio files on startup
    await cleanupOldAudio();

    // Start automatic audio cleanup
    const cleanupTimer = setInterval(
      cleanupOldAudio,
      CLEANUP_INTERVAL
    );

    cleanupTimer.unref();

    // Start Express server
    const server = app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("Voice Studio Backend Started");
      console.log(`Server running on port ${PORT}`);
      console.log(`API: http://localhost:${PORT}/api`);
      console.log(`Frontend: ${CLIENT_URL}`);
      console.log("--------------------------------");
    });

    server.on("error", (error) => {
      console.error(
        "Server startup error:",
        error.message
      );

      process.exit(1);
    });

  } catch (error) {
    console.error(
      "Failed to start server:",
      error.name
    );

    process.exit(1);
  }
};

startServer();
