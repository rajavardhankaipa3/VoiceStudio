const validatePercentage = (
  value,
  name,
  min,
  max
) => {

  if (value === undefined) {
    return "+0%";
  }

  if (
    typeof value !== "string" ||
    !/^[+-]?\d{1,3}%$/.test(value)
  ) {

    throw new Error(
      `${name} must be a valid percentage.`
    );

  }

  const number = Number(
    value.replace("%", "")
  );

  if (
    !Number.isInteger(number) ||
    number < min ||
    number > max
  ) {

    throw new Error(
      `${name} must be between ${min}% and ${max}%.`
    );

  }

  return `${number >= 0 ? "+" : ""}${number}%`;
};

const validateVoiceSettings = (
  settings = {}
) => {

  return {

    rate: validatePercentage(
      settings.rate,
      "Speech speed",
      -50,
      100
    ),

    pitch: validatePercentage(
      settings.pitch,
      "Voice pitch",
      -50,
      50
    ),

    volume: validatePercentage(
      settings.volume,
      "Audio volume",
      -50,
      50
    )

  };
};

module.exports = {
  validateVoiceSettings
};