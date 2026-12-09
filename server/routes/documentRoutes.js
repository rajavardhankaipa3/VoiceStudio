const express = require("express");
const rateLimit = require("express-rate-limit");

const protect = require(
  "../middleware/authMiddleware"
);

const uploadDocument = require(
  "../middleware/uploadMiddleware"
);

const {
  enforceUsageLimit
} = require("../middleware/usageMiddleware");

const {
  extractDocument
} = require("../controllers/documentController");

const router = express.Router();

// Per-minute document upload limit

const documentLimiter = rateLimit({

  windowMs: 60 * 1000,

  max: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many document uploads. Please try again after one minute."
  }

});

// Protected document extraction route

router.post(

  "/extract",

  protect,

  documentLimiter,

  uploadDocument,

  enforceUsageLimit("document"),

  extractDocument

);

module.exports = router;