const express = require("express");

const protect = require(
  "../middleware/authMiddleware"
);

const {
  getDailyUsage
} = require("../controllers/usageController");

const router = express.Router();

// Protected usage statistics route

router.get(
  "/",
  protect,
  getDailyUsage
);

module.exports = router;