const USAGE_LIMITS = Object.freeze({
  speech: 50,
  ai: 20,
  document: 10,
  charactersPerSpeech: 500,
  documentSizeMB: 5
});

const USAGE_FIELDS = Object.freeze({
  speech: "speechCount",
  ai: "aiCount",
  document: "documentCount"
});

// Get current UTC date in YYYY-MM-DD format

const getCurrentDate = () => {
  return new Date().toISOString().slice(0, 10);
};

// Get next daily quota reset time

const getNextResetTime = () => {
  const now = new Date();

  now.setUTCHours(24, 0, 0, 0);

  return now.toISOString();
};

module.exports = {
  USAGE_LIMITS,
  USAGE_FIELDS,
  getCurrentDate,
  getNextResetTime
};