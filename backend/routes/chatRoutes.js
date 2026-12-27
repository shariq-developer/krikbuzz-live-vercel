
const chatRateLimit = require("../middleware/chatRateLimit");
const express = require("express");

const {
  getChatMessages,
  sendChatMessage,
} = require("../controllers/chatController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Get recent messages
router.get("/:id/chat", protect, getChatMessages);



// Apply rate limiting to the chat message sending route
router.post("/:id/chat", protect, chatRateLimit, sendChatMessage);

module.exports = router;
