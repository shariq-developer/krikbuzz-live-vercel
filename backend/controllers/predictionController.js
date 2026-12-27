
const prisma = require("../config/db");

// Submit prediction
const createPrediction = async (req, res) => {
  try {
    const { innings, over, bucket } = req.body;
    const { id: matchId } = req.params;
    const userId = req.user.id;

    // Validate input
    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      !["0-5", "6-10", "11+"].includes(bucket)
    ) {
      return res.status(400).json({
        message: "Invalid prediction details",
      });
    }

    // Check match
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    // Check current innings and over from latest ball
    const latestBall = await prisma.ball.findFirst({
      where: { matchId },
      orderBy: { seq: "desc" },
    });

    if (latestBall) {
      if (
        innings < latestBall.innings ||
        (innings === latestBall.innings && over <= latestBall.over)
      ) {
        return res.status(400).json({
          message: "Prediction is locked for this over",
        });
      }

      if (innings > latestBall.innings + 1) {
        return res.status(400).json({
          message: "Invalid innings",
        });
      }
    }

    const prediction = await prisma.prediction.create({
      data: {
        userId,
        matchId,
        innings,
        over,
        bucket,
      },
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "You have already predicted for this over",
      });
    }

    console.error("Create prediction error:", error.message);

    return res.status(500).json({
      message: "Failed to submit prediction",
    });
  }
};

// Get leaderboard

const getLeaderboard = async (req, res) => {
  try {
    const { id: matchId } = req.params;

    // Check whether match exists
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    // Fetch all registered fans and their predictions
    const users = await prisma.user.findMany({
      where: {
        role: "FAN",
      },
      select: {
        id: true,
        name: true,
        predictions: {
          where: {
            matchId: matchId,
          },
          select: {
            points: true,
          },
        },
      },
    });

    // Calculate total points for every user
    const leaderboard = users
      .map((user) => {
        const totalPoints = user.predictions.reduce(
          (total, prediction) => total + prediction.points,
          0
        );

        return {
          userId: user.id,
          name: user.name,
          points: totalPoints,
        };
      })
      .sort((a, b) => {
        if (b.points !== a.points) {
          return b.points - a.points;
        }

        return a.name.localeCompare(b.name);
      })
      .map((user, index) => ({
        rank: index + 1,
        ...user,
      }));

    return res.status(200).json({
      leaderboard,
    });
  } catch (error) {
    console.error("Leaderboard error:", error);

    return res.status(500).json({
      message: "Unable to fetch leaderboard",
    });
  }
};


module.exports = {
  createPrediction,
  getLeaderboard,
};
