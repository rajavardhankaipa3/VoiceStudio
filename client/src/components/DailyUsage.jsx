
import {
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";

import { getDailyUsage } from "../services/api";

import {
  getUsageErrorMessage,
  formatQuotaResetTime
} from "../utils/usageErrors";

import "./DailyUsage.css";

// ==========================================
// Dashboard Configuration
// ==========================================

const REFRESH_INTERVAL = 30000;

const WARNING_PERCENTAGE = 80;

// ==========================================
// Format Reset Countdown
// ==========================================

const formatCountdown = (resetAt, now) => {

  const resetTime = new Date(resetAt).getTime();

  if (!resetAt || !Number.isFinite(resetTime)) {
    return "--:--:--";
  }

  const difference = Math.max(
    0,
    resetTime - now
  );

  const totalSeconds = Math.ceil(
    difference / 1000
  );

  const hours = Math.floor(
    totalSeconds / 3600
  );

  const minutes = Math.floor(
    (totalSeconds % 3600) / 60
  );

  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) =>
      String(value).padStart(2, "0")
    )
    .join(":");

};

// ==========================================
// Individual Usage Card
// ==========================================

function UsageCard({
  title,
  icon,
  quota,
  type
}) {

  if (!quota) {
    return (
      <div className={`usage-card ${type}`}>
        <h3>{title}</h3>
        <p>Usage unavailable</p>
      </div>
    );
  }

  const percentage = quota.limit > 0
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (quota.used / quota.limit) * 100
          )
        )
      )
    : 0;

  const exhausted = quota.remaining <= 0;

  const nearLimit =
    percentage >= WARNING_PERCENTAGE;

  const status = exhausted
    ? "exhausted"
    : nearLimit
    ? "warning"
    : "normal";

  return (

    <div className={`usage-card ${type} ${status}`}>

      <div className="usage-card-header">

        <div className="usage-card-title">

          <span
            className="usage-icon"
            aria-hidden="true"
          >
            {icon}
          </span>

          <h3>{title}</h3>

        </div>

        <span className="usage-count">

          {quota.used} / {quota.limit}

        </span>

      </div>

      {/* Usage Progress Bar */}

      <div
        className="usage-progress-track"
        role="progressbar"
        aria-label={title}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={
          `${quota.used} of ${quota.limit} requests used`
        }
      >

        <div
          className="usage-progress-fill"
          style={{
            width: `${percentage}%`
          }}
        />

      </div>

      {/* Remaining Usage */}

      <div className="usage-card-footer">

        <span>

          {quota.remaining} requests remaining

        </span>

        <span>{percentage}% used</span>

      </div>

      {/* Daily Limit Exhausted */}

      {exhausted && (

        <div className="usage-limit-message">

          Daily limit reached. Please wait until
          your quota resets.

        </div>

      )}

      {/* Near Limit Warning */}

      {!exhausted && nearLimit && (

        <div className="usage-warning-message">

          You are approaching your daily limit.

        </div>

      )}

    </div>

  );

}

// ==========================================
// Daily Usage Dashboard
// ==========================================

export default function DailyUsage() {

  // Dashboard Data

  const [usage, setUsage] = useState(null);

  const [limits, setLimits] = useState(null);

  // Loading States

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  // Error State

  const [error, setError] = useState("");

  // Countdown and Last Updated

  const [now, setNow] = useState(Date.now());

  const [lastUpdated, setLastUpdated] =
    useState(null);

  // Request Management

  const mountedRef = useRef(false);

  const fetchingRef = useRef(false);

  const pendingRefreshRef = useRef(false);

  const lastResetRef = useRef(null);

  const lifecycleRef = useRef(0);

  // ==========================================
  // Fetch Usage Statistics
  // ==========================================

  const fetchUsage = useCallback(async () => {

    if (!mountedRef.current) return;

    // Queue a refresh if another request
    // is currently running.

    if (fetchingRef.current) {

      pendingRefreshRef.current = true;

      return;

    }

    const lifecycle = lifecycleRef.current;

    fetchingRef.current = true;

    setRefreshing(true);

    setError("");

    try {

      do {

        pendingRefreshRef.current = false;

        try {

          const data = await getDailyUsage();

          if (
            !mountedRef.current ||
            lifecycle !== lifecycleRef.current
          ) {
            return;
          }

          if (!data?.success || !data?.usage) {

            throw new Error(
              "Unable to retrieve daily usage."
            );

          }

          // Update Dashboard Data

          setUsage(data.usage);

          setLimits(data.limits);

          setLastUpdated(new Date());

          setNow(Date.now());

          setError("");

        } catch (err) {

          if (
            !mountedRef.current ||
            lifecycle !== lifecycleRef.current
          ) {
            return;
          }

          const message = err.response || !err.message
            ? getUsageErrorMessage(
                err,
                "Unable to load usage statistics."
              )
            : err.message ===
                "Unable to retrieve daily usage."
              ? err.message
              : getUsageErrorMessage(
                  err,
                  "Unable to load usage statistics."
                );

          setError(message);

        }

      } while (
        mountedRef.current &&
        lifecycle === lifecycleRef.current &&
        pendingRefreshRef.current
      );

    } finally {

      if (
        mountedRef.current &&
        lifecycle === lifecycleRef.current
      ) {

        fetchingRef.current = false;

        setLoading(false);

        setRefreshing(false);

      }

    }

  }, []);

  // ==========================================
  // Initial Load and Automatic Refresh
  // ==========================================

  useEffect(() => {

    mountedRef.current = true;

    lifecycleRef.current += 1;

    fetchingRef.current = false;

    pendingRefreshRef.current = false;

    // Initial API Request

    fetchUsage();

    // Refresh every 30 seconds

    const refreshInterval = setInterval(
      fetchUsage,
      REFRESH_INTERVAL
    );

    // Update countdown every second

    const countdownInterval = setInterval(
      () => setNow(Date.now()),
      1000
    );

    // Refresh when browser receives focus

    window.addEventListener(
      "focus",
      fetchUsage
    );

    // Refresh after API usage

    window.addEventListener(
      "voice-studio:usage-updated",
      fetchUsage
    );

    // Cleanup

    return () => {

      mountedRef.current = false;

      lifecycleRef.current += 1;

      fetchingRef.current = false;

      pendingRefreshRef.current = false;

      clearInterval(refreshInterval);

      clearInterval(countdownInterval);

      window.removeEventListener(
        "focus",
        fetchUsage
      );

      window.removeEventListener(
        "voice-studio:usage-updated",
        fetchUsage
      );

    };

  }, [fetchUsage]);

  // ==========================================
  // Automatic Daily Reset Detection
  // ==========================================

  useEffect(() => {

    if (!usage?.resetAt) return;

    const resetAt = new Date(
      usage.resetAt
    ).getTime();

    if (!Number.isFinite(resetAt)) return;

    if (
      now >= resetAt &&
      lastResetRef.current !== resetAt
    ) {

      lastResetRef.current = resetAt;

      fetchUsage();

    }

  }, [now, usage?.resetAt, fetchUsage]);

  // ==========================================
  // Initial Loading State
  // ==========================================

  if (loading) {

    return (

      <section className="daily-usage-section">

        <div
          className="usage-loading"
          role="status"
        >

          <div
            className="usage-spinner"
            aria-hidden="true"
          />

          <p>
            Loading daily usage statistics...
          </p>

        </div>

      </section>

    );

  }

  // ==========================================
  // Initial Error State
  // ==========================================

  if (!usage) {

    return (

      <section className="daily-usage-section">

        <div
          className="usage-error"
          role="alert"
        >

          <p>

            {error ||
              "Usage statistics unavailable."}

          </p>

          <button
            type="button"
            className="usage-refresh-button"
            onClick={fetchUsage}
            disabled={refreshing}
          >

            {refreshing
              ? "Loading..."
              : "Try Again"}

          </button>

        </div>

      </section>

    );

  }

  // ==========================================
  // Reset Information
  // ==========================================

  const countdown = formatCountdown(
    usage.resetAt,
    now
  );

  const resetTime = formatQuotaResetTime(
    usage.resetAt
  );

  // ==========================================
  // Dashboard Interface
  // ==========================================

  return (

    <section
      className="daily-usage-section"
      aria-labelledby="daily-usage-title"
    >

      {/* Dashboard Header */}

      <div className="daily-usage-header">

        <div>

          <span className="usage-section-label">

            ACCOUNT OVERVIEW

          </span>

          <h2 id="daily-usage-title">

            Daily Usage

          </h2>

          <p>

            Monitor your daily Voice Studio limits.

          </p>

        </div>

        <button
          type="button"
          className="usage-refresh-button"
          onClick={fetchUsage}
          disabled={refreshing}
        >

          {refreshing
            ? "Refreshing..."
            : "\u21BB Refresh"}

        </button>

      </div>

      {/* Refresh Error */}

      {error && (

        <div
          className="usage-error"
          role="alert"
        >

          {error} Previously loaded usage is shown.

        </div>

      )}

      {/* Usage Cards */}

      <div className="usage-cards-grid">

        <UsageCard
          title="Speech Generation"
          icon={"\u{1F399}\uFE0F"}
          quota={usage.speech}
          type="speech"
        />

        <UsageCard
          title="AI Enhancement"
          icon={"\u2728"}
          quota={usage.ai}
          type="ai"
        />

        <UsageCard
          title="Document Extraction"
          icon={"\u{1F4C4}"}
          quota={usage.document}
          type="document"
        />

      </div>

      {/* Usage Summary */}

      <div className="usage-summary-grid">

        <div className="usage-summary-card">

          <span>Characters Submitted</span>

          <strong>

            {(usage.characterCount ?? 0)
              .toLocaleString("en-IN")}

          </strong>

          <small>

            Characters counted toward today's speech usage

          </small>

        </div>

        <div className="usage-summary-card">

          <span>Quota Resets In</span>

          <strong className="usage-countdown">

            {countdown}

          </strong>

          <small>{resetTime}</small>

        </div>

      </div>

      {/* Account Limits */}

      <div className="usage-information">

        <h4>Account Limits</h4>

        <div className="usage-information-grid">

          <div>

            Maximum characters per speech

            <strong>

              {limits?.charactersPerSpeech ?? 500}

            </strong>

          </div>

          <div>

            Maximum document size

            <strong>

              {limits?.documentSizeMB ?? 5} MB

            </strong>

          </div>

        </div>

      </div>

      {/* Dashboard Footer */}

      <div className="usage-dashboard-footer">

        <span>

          {"\u25CF"} Automatically refreshes every 30 seconds

        </span>

        {lastUpdated && (

          <span>

            Last updated:{" "}

            {lastUpdated.toLocaleTimeString(
              "en-IN",
              {
                timeZone: "Asia/Kolkata"
              }
            )} IST

          </span>

        )}

      </div>

    </section>

  );

}
