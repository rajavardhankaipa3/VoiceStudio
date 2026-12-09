const mongoose = require("mongoose");

const speechHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    language: {
      type: String,
      required: true
    },

    voice: {
      type: String,
      required: true
    },

    rate: {
      type: String,
      default: "+0%",
      match: /^[+-]\d{1,3}%$/
    },

    pitch: {
      type: String,
      default: "+0%",
      match: /^[+-]\d{1,3}%$/
    },

    volume: {
      type: String,
      default: "+0%",
      match: /^[+-]\d{1,3}%$/
    },

    // Audio storage information

    storageType: {
      type: String,
      enum: ["local", "cloudinary"],
      default: "local"
    },

    audioFile: {
      type: String,
      required: function () {
        return this.storageType === "local";
      }
    },

    cloudinaryPublicId: {
      type: String,
      required: function () {
        return this.storageType === "cloudinary";
      }
    },

    audioFormat: {
      type: String,
      default: "mp3"
    },

    audioSize: {
      type: Number,
      default: 0,
      min: 0
    },

    audioDuration: {
      type: Number,
      default: 0,
      min: 0
    },

    characterCount: {
      type: Number,
      required: true,
      min: 1,
      max: 500
    },

    isFavorite: {
      type: Boolean,
      default: false
    },

    audioExpiresAt: {
      type: Date,
      default: null,
      required: function () {
        return this.storageType === "local";
      }
    }
  },

  {
    timestamps: true,
    collection: "speech_history"
  }
);

speechHistorySchema.index({
  user: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "SpeechHistory",
  speechHistorySchema
);