const { rateLimit } = require("express-rate-limit");

const chatRateLimit = rateLimit({
  windowMs: 10 * 1000,
  limit: 5,

  // Each logged-in user gets a separate limit
  keyGenerator: (req) => req.user.id,

  // We are intentionally using authenticated user ID
  validate: {
    keyGeneratorIpFallback: false,
  },

  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res) => {
    return res.status(429).json({
      message: "You can send only 5 messages in 10 seconds.",
    });
  },
});

module.exports = chatRateLimit;