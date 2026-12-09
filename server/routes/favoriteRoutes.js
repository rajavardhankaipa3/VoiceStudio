
const express = require("express");

const protect = require("../middleware/authMiddleware");

const {
  toggleFavorite,
  getFavorites,
} = require("../controllers/favoriteController");

const router = express.Router();

// Protect all favorite routes

router.use(protect);

// Get all favorite speeches

router.get("/", getFavorites);

// Add or remove favorite

router.patch("/:id", toggleFavorite);

module.exports = router;
