
const express = require("express");
const router = express.Router();

const { protect, adminOnly } = require("../middleware/authMiddleware");

const {
  startDemoSimulator,
  pauseDemoSimulator,
  stopDemoSimulator,
} = require("../services/ballSimulator");

const { askMatch } = require("../controllers/askController");

const {
  getMatches,
  getMatchBalls,
  getLatestMatchBalls,
  getMatchSummary,
  getFullScorecard,
} = require("../controllers/matchController");

const {
  createPrediction,
  getLeaderboard,
} = require("../controllers/predictionController");

// Get all matches
router.get("/", getMatches);

// Get match balls
router.get("/:id/balls", getMatchBalls);

// Get latest match balls
router.get("/:id/latest-balls", getLatestMatchBalls);

// Get match summary
router.get("/:id/summary", getMatchSummary);

// Get full scorecard
router.get("/:id/scorecard", getFullScorecard);

// Submit prediction
router.post("/:id/predictions", protect, createPrediction);

// Get leaderboard
router.get("/:id/leaderboard", getLeaderboard);

// Start or resume demo simulator (ADMIN ONLY)
router.post("/:id/simulate", protect, adminOnly, async (req, res) => {
  try {
    if (req.params.id !== "demo") {
      return res.status(404).json({ message: "Match not found" });
    }

    const result = await startDemoSimulator();

    if (result.status === "demo_not_found") {
      return res.status(404).json({ message: "Demo match not found" });
    }

    return res.status(200).json({
      message: `Simulator ${result.status}`,
      status: result.status,
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to start simulator" });
  }
});

// Pause demo simulator (ADMIN ONLY)
router.post("/:id/pause", protect, adminOnly, (req, res) => {
  if (req.params.id !== "demo") {
    return res.status(404).json({ message: "Match not found" });
  }

  const result = pauseDemoSimulator();

  return res.status(200).json({
    message: `Simulator ${result.status}`,
    status: result.status,
  });
});

// Stop demo simulator (ADMIN ONLY)
router.post("/:id/stop", protect, adminOnly, (req, res) => {
  if (req.params.id !== "demo") {
    return res.status(404).json({ message: "Match not found" });
  }

  const result = stopDemoSimulator();

  return res.status(200).json({
    message: `Simulator ${result.status}`,
    status: result.status,
  });
});

// Ask AI about the match
router.post("/:id/ask", protect, askMatch);

module.exports = router;
