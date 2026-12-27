
const prisma = require("../config/db");

// Convert actual runs into a prediction bucket
const getBucket = (runs) => {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
};

// Calculate points for one prediction
const calculatePoints = (predictedBucket, actualBucket) => {
  const buckets = ["0-5", "6-10", "11+"];

  const predictedIndex = buckets.indexOf(predictedBucket);
  const actualIndex = buckets.indexOf(actualBucket);

  if (predictedIndex === actualIndex) return 10;

  if (Math.abs(predictedIndex - actualIndex) === 1) return 3;

  return 0;
};

// Score predictions for a completed over
const scoreCompletedOver = async (matchId, innings, over) => {
  try {
    // Get all balls from the completed over
    const balls = await prisma.ball.findMany({
      where: {
        matchId,
        innings,
        over,
      },
    });

    if (balls.length === 0) return;

    // Calculate total runs in the over
    const totalRuns = balls.reduce(
      (total, ball) => total + ball.totalRuns,
      0
    );

    const actualBucket = getBucket(totalRuns);

    // Get all predictions for this over
    const predictions = await prisma.prediction.findMany({
      where: {
        matchId,
        innings,
        over,
      },
    });

    // Update points for each prediction
    for (const prediction of predictions) {
      const points = calculatePoints(
        prediction.bucket,
        actualBucket
      );

      await prisma.prediction.update({
        where: { id: prediction.id },
        data: { points },
      });
    }

    console.log(
      `Over scored: ${innings}.${over} | Runs: ${totalRuns} | Bucket: ${actualBucket}`
    );
  } catch (error) {
    console.error("Prediction scoring error:", error.message);
  }
};

module.exports = { scoreCompletedOver };
