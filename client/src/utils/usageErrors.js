// ==========================================
// Voice Studio Usage Error Utilities
// ==========================================

const RESOURCE_NAMES = {
  speech: "Speech generation",
  ai: "AI enhancement",
  document: "Document extraction"
};

// ==========================================
// Format quota reset time
// ==========================================

export const formatQuotaResetTime = (resetAt) => {

  if (!resetAt) {
    return "the next daily reset";
  }

  const date = new Date(resetAt);

  if (Number.isNaN(date.getTime())) {
    return "the next daily reset";
  }

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }) + " IST";

};

// ==========================================
// Check daily quota exhaustion
// ==========================================

export const isDailyQuotaError = (error) => {

  return (
    error?.response?.status === 429 &&
    error?.response?.data?.code ===
      "DAILY_QUOTA_EXCEEDED"
  );

};

// ==========================================
// Generate user-friendly quota message
// ==========================================

export const getQuotaErrorMessage = (error) => {

  if (!isDailyQuotaError(error)) {
    return null;
  }

  const data = error.response.data;

  const resource =
    RESOURCE_NAMES[data.resource] ||
    "Daily usage";

  const resetTime = formatQuotaResetTime(
    data.resetAt
  );

  const limitMessage = Number.isFinite(data.limit)
    ? `You have reached your daily limit of ${data.limit} requests.`
    : "You have reached your daily usage limit.";

  return (
    `${resource} limit reached. ` +
    `${limitMessage} ` +
    `Please try again after ${resetTime}.`
  );

};

// ==========================================
// General API error handler
// ==========================================

export const getUsageErrorMessage = (
  error,
  fallbackMessage = "Something went wrong. Please try again."
) => {

  const quotaMessage = getQuotaErrorMessage(error);

  if (quotaMessage) {
    return quotaMessage;
  }

  const status = error?.response?.status;

  if (status === 401) {

    return "Your session has expired. Please log in again.";

  }

  if (status === 429) {

    return "Too many requests. Please wait a moment and try again.";

  }

  if (status === 503) {

    return "The service is temporarily unavailable. Please try again later.";

  }

  if (error?.code === "ECONNABORTED") {

    return "The request timed out. Please try again.";

  }

  if (!error?.response) {

    return "Unable to connect to the server. Please check your connection.";

  }

  return (
    error.response.data?.message ||
    fallbackMessage
  );

};