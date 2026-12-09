import "./VoiceCustomization.css";

const controls = [
  {
    key: "rate",
    label: "Speech Speed",
    icon: "⚡",
    min: -50,
    max: 100,
    step: 5,
    low: "Slow",
    high: "Fast"
  },
  {
    key: "pitch",
    label: "Voice Pitch",
    icon: "🎵",
    min: -50,
    max: 50,
    step: 5,
    low: "Deep",
    high: "High"
  },
  {
    key: "volume",
    label: "Audio Volume",
    icon: "🔊",
    min: -50,
    max: 50,
    step: 5,
    low: "Quiet",
    high: "Loud"
  }
];

export default function VoiceCustomization({
  settings,
  onChange,
  disabled = false
}) {

  const handleChange = (key, value) => {
    onChange({
      ...settings,
      [key]: Number(value)
    });
  };

  const handleReset = () => {
    onChange({
      rate: 0,
      pitch: 0,
      volume: 0
    });
  };

  const formatValue = (value) => {
    return `${value > 0 ? "+" : ""}${value}%`;
  };

  return (
    <section className="vc-card">

      <div className="vc-header">
        <div>
          <h2>🎛️ Voice Customization</h2>

          <p>
            Personalize your speech with advanced
            voice controls.
          </p>
        </div>

        <span className="vc-badge">
          Advanced
        </span>
      </div>

      {controls.map((control) => {

        const value = settings[control.key];

        const progress =
          ((value - control.min) /
          (control.max - control.min)) * 100;

        return (
          <div
            className="vc-control"
            key={control.key}
          >

            <div className="vc-label-row">

              <label htmlFor={`vc-${control.key}`}>
                {control.icon} {control.label}
              </label>

              <span className="vc-value">
                {formatValue(value)}
              </span>

            </div>

            <input
              id={`vc-${control.key}`}
              className="vc-slider"
              type="range"
              min={control.min}
              max={control.max}
              step={control.step}
              value={value}
              disabled={disabled}
              onChange={(event) =>
                handleChange(
                  control.key,
                  event.target.value
                )
              }
              style={{
                "--slider-progress": `${progress}%`
              }}
            />

            <div className="vc-range-labels">

              <span>
                {control.low} ({control.min}%)
              </span>

              <span>
                {control.high} (+{control.max}%)
              </span>

            </div>

          </div>
        );
      })}

      <button
        type="button"
        className="vc-reset-btn"
        onClick={handleReset}
        disabled={disabled}
      >
        ↻ Reset to Default
      </button>

      <div className="vc-note">
        💡 Changes will be applied when you
        generate speech.
      </div>

    </section>
  );
}