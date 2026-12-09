const DailyUsage = require("../models/DailyUsage");

const {
  USAGE_LIMITS,
  USAGE_FIELDS,
  getCurrentDate,
  getNextResetTime
} = require("../config/usageLimits");

// ==========================================
// Initialize daily usage record
// ==========================================

const initializeUsage = async (userId, date) => {

  try {

    await DailyUsage.updateOne(
      {
        user: userId,
        date
      },
      {
        $setOnInsert: {
          user: userId,
          date,
          speechCount: 0,
          characterCount: 0,
          aiCount: 0,
          documentCount: 0
        }
      },
      {
        upsert: true
      }
    );

  } catch (error) {

    // Another concurrent request may have
    // already created the daily record.

    if (error.code !== 11000) {
      throw error;
    }

  }

};

// ==========================================
// Format usage statistics
// ==========================================

const formatUsage = (record, date) => {

  const speechCount = record?.speechCount || 0;
  const aiCount = record?.aiCount || 0;
  const documentCount = record?.documentCount || 0;

  return {

    date,

    resetAt: new Date(
      new Date(`${date}T00:00:00.000Z`).getTime()
      + 86400000
    ).toISOString(),

    speech: {
      used: speechCount,
      limit: USAGE_LIMITS.speech,
      remaining: Math.max(
        0,
        USAGE_LIMITS.speech - speechCount
      )
    },

    ai: {
      used: aiCount,
      limit: USAGE_LIMITS.ai,
      remaining: Math.max(
        0,
        USAGE_LIMITS.ai - aiCount
      )
    },

    document: {
      used: documentCount,
      limit: USAGE_LIMITS.document,
      remaining: Math.max(
        0,
        USAGE_LIMITS.document - documentCount
      )
    },

    characterCount: record?.characterCount || 0

  };

};

// ==========================================
// Get current daily usage
// ==========================================

const getUsage = async (userId) => {

  const date = getCurrentDate();

  const record = await DailyUsage.findOne({
    user: userId,
    date
  }).lean();

  return formatUsage(record, date);

};

// ==========================================
// Atomically consume daily quota
// ==========================================

const consumeUsage = async (
  userId,
  type,
  characters = 0
) => {

  if (
    !Object.prototype.hasOwnProperty.call(
      USAGE_FIELDS,
      type
    )
  ) {
    throw new Error("Invalid usage type.");
  }

  if (
    !Number.isInteger(characters) ||
    characters < 0 ||
    characters > USAGE_LIMITS.charactersPerSpeech
  ) {
    throw new Error("Invalid character count.");
  }

  const date = getCurrentDate();

  const field = USAGE_FIELDS[type];

  const limit = USAGE_LIMITS[type];

  await initializeUsage(userId, date);

  const increments = {
    [field]: 1
  };

  if (type === "speech") {
    increments.characterCount = characters;
  }

  const updated = await DailyUsage.findOneAndUpdate(
    {
      user: userId,
      date,
      [field]: {
        $lt: limit
      }
    },
    {
      $inc: increments
    },
    {
      returnDocument: "after"
    }
  ).lean();

  // Daily quota exhausted

  if (!updated) {

    const current = await DailyUsage.findOne({
      user: userId,
      date
    }).lean();

    return {
      allowed: false,
      message: `Daily ${type} usage limit reached.`,
      usage: formatUsage(current, date)
    };

  }

  return {
    allowed: true,
    message: "Usage recorded successfully.",
    usage: formatUsage(updated, date)
  };

};

// ==========================================
// Export service functions
// ==========================================

module.exports = {
  getUsage,
  consumeUsage
};