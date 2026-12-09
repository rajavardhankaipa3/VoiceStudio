const express = require("express");

const protect = require("../middleware/authMiddleware");

const adminOnly = require("../middleware/adminMiddleware");

const {
  getAdminProfile,
  getAllUsers,
  getUserById,
  updateUserStatus,
} = require("../controllers/adminController");

const router = express.Router();

// ==========================================
// Protect All Admin Routes
// ==========================================

router.use(protect);
router.use(adminOnly);

// ==========================================
// Administrator Profile
// ==========================================

router.get("/me", getAdminProfile);

// ==========================================
// User Management
// ==========================================

router.get("/users", getAllUsers);

router.get("/users/:id", getUserById);

router.patch("/users/:id/status", updateUserStatus);

module.exports = router;