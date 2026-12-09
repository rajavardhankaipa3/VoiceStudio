const adminOnly = (req, res, next) => {
  // Verify authenticated user

  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  // Verify account status

  if (!req.user.isActive) {
    return res.status(401).json({
      success: false,
      message: "User account unavailable.",
    });
  }

  // Verify administrator role

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      code: "ADMIN_ACCESS_REQUIRED",
      message: "Administrator access required.",
    });
  }

  // Allow administrator access

  return next();
};

module.exports = adminOnly;