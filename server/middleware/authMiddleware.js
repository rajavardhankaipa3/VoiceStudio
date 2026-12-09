
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;

  const match =
    typeof authorization === "string"
      ? authorization.match(/^Bearer\s+(\S+)$/i)
      : null;

  if (!match) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is required.",
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: "Authentication service unavailable.",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(
      match[1],
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
        issuer: "voice-studio",
      }
    );
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }

  if (
    typeof decoded.sub !== "string" ||
    !mongoose.isValidObjectId(decoded.sub)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }

  try {
    const user = await User.findById(decoded.sub)
      .select("-password");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account unavailable.",
      });
    }

    req.user = user;

    return next();

  } catch (error) {
    console.error("Authentication error:", error.name);

    return res.status(500).json({
      success: false,
      message: "Authentication service unavailable.",
    });
  }
};

module.exports = protect;
