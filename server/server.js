
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");

const ttsRoutes = require("./routes/ttsRoutes");

const app = express();

const PORT = process.env.PORT || 5000;

const CLIENT_URL =
  process.env.CLIENT_URL || "http://localhost:5173";

const AUDIO_DIRECTORY = path.join(__dirname, "audio");

// Create audio directory if it does not exist
fs.mkdirSync(AUDIO_DIRECTORY, { recursive: true });

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// Disable Express identification header
app.disable("x-powered-by");

// CORS configuration
app.use(
  cors({
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

// Limit incoming JSON request size
app.use(express.json({ limit: "20kb" }));

// Rate limiter for speech generation
const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many requests. Please try again after one minute.",
  },
});

// Serve generated audio files
app.use(
  "/audio",
  express.static(AUDIO_DIRECTORY, {
    index: false,
    dotfiles: "deny",
  })
);

// Home endpoint
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Voice Studio API is running.",
  });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Voice Studio backend is healthy.",
    uptime: process.uptime(),
  });
});

// Apply rate limiting to speech generation
app.use("/api/tts", ttsLimiter);

// Text-to-Speech routes
app.use("/api", ttsRoutes);

// Automatic audio file cleanup
const AUDIO_MAX_AGE = 60 * 60 * 1000;

const CLEANUP_INTERVAL = 15 * 60 * 1000;

const cleanupAudioFiles = async () => {
  try {
    const files = await fs.promises.readdir(
      AUDIO_DIRECTORY
    );

    const currentTime = Date.now();

    for (const file of files) {
      if (!file.toLowerCase().endsWith(".mp3")) {
        continue;
      }

      const filePath = path.join(
        AUDIO_DIRECTORY,
        file
      );

      try {
        const stats = await fs.promises.lstat(
          filePath
        );

        if (
          stats.isFile() &&
          currentTime - stats.mtimeMs > AUDIO_MAX_AGE
        ) {
          await fs.promises.unlink(filePath);

          console.log("Deleted old audio:", file);
        }
      } catch (error) {
        console.error(
          "Audio cleanup error:",
          error.message
        );
      }
    }
  } catch (error) {
    console.error(
      "Cleanup failed:",
      error.message
    );
  }
};

// Run cleanup at startup
cleanupAudioFiles();

// Run cleanup every 15 minutes
setInterval(
  cleanupAudioFiles,
  CLEANUP_INTERVAL
).unref();

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request.",
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// Start Express server
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Allowed frontend: ${CLIENT_URL}`);
  console.log("Security middleware enabled");
  console.log("Automatic audio cleanup enabled");
});

// Handle server startup errors
server.on("error", (error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
