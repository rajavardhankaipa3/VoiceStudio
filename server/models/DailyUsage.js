const mongoose = require("mongoose");

const dailyUsageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },

    speechCount: {
      type: Number,
      default: 0,
      min: 0
    },

    characterCount: {
      type: Number,
      default: 0,
      min: 0
    },

    aiCount: {
      type: Number,
      default: 0,
      min: 0
    },

    documentCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true,
    collection: "daily_usage"
  }
);

// Prevent duplicate daily records for each user

dailyUsageSchema.index(
  { user: 1, date: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "DailyUsage",
  dailyUsageSchema
);