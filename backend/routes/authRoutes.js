
const express = require("express");

const {
  signup,
  login,
  logout,
  updateProfile,
  updatePassword,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Authentication routes
router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", protect, logout);

// Forgot password routes
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Protected profile routes
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, updatePassword);

module.exports = router;
