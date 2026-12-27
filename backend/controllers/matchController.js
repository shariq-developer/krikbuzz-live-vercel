
const prisma = require("../config/db");

// Get all matches
const getMatches = async (req, res) => {
  try {
    const matches = await prisma.match.findMany({
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (error) {
    console.error("Get matches error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch matches",
    });
  }
};

// Get balls after a sequence number
const getMatchBalls = async (req, res) => {
  try {
    const { id } = req.params;
    const since = Number(req.query.since || 0);

    if (!Number.isInteger(since) || since < 0) {
      return res.status(400).json({
        message: "Invalid sequence number",
      });
    }

    const match = await prisma.match.findUnique({
      where: { id },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await prisma.ball.findMany({
      where: {
        matchId: id,
        seq: { gt: since },
      },
      orderBy: { seq: "asc" },
    });

    return res.status(200).json({ balls });
  } catch (error) {
    console.error("Get match balls error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch match balls",
    });
  }
};

// Get latest 20 deliveries
const getLatestMatchBalls = async (req, res) => {
  try {
    const { id } = req.params;

    const match = await prisma.match.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await prisma.ball.findMany({
      where: { matchId: id },
      orderBy: { seq: "desc" },
      take: 20,
    });

    return res.status(200).json({
      balls: balls.reverse(),
    });
  } catch (error) {
    console.error("Latest balls error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch latest balls",
    });
  }
};

// Get live match summary
const getMatchSummary = async (req, res) => {
  try {
    const { id } = req.params;

    const match = await prisma.match.findUnique({
      where: { id },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const lastBall = await prisma.ball.findFirst({
      where: { matchId: id },
      orderBy: { seq: "desc" },
    });

    const currentInnings = lastBall?.innings || 1;

    // Total runs and delivery count per innings
    const inningsStats = await prisma.ball.groupBy({
      by: ["innings"],
      where: { matchId: id },
      _sum: { totalRuns: true },
      _count: { _all: true },
      orderBy: { innings: "asc" },
    });

    // Count only legal deliveries
    const legalBallStats = await prisma.ball.groupBy({
      by: ["innings"],
      where: {
        matchId: id,
        isLegalDelivery: true,
      },
      _count: { _all: true },
    });

    // Count wickets
    const wicketStats = await prisma.ball.groupBy({
      by: ["innings"],
      where: {
        matchId: id,
        isWicket: true,
      },
      _count: { _all: true },
    });

    const inningsScores = inningsStats.map((item) => {
      const runs = item._sum.totalRuns || 0;

      const legalBalls =
        legalBallStats.find(
          (entry) => entry.innings === item.innings
        )?._count._all || 0;

      const wickets =
        wicketStats.find(
          (entry) => entry.innings === item.innings
        )?._count._all || 0;

      const completedOvers = Math.floor(legalBalls / 6);
      const remainingBalls = legalBalls % 6;

      return {
        innings: item.innings,

        battingTeam:
          item.innings % 2 === 1
            ? match.teamA
            : match.teamB,

        battingTeamShort:
          item.innings % 2 === 1
            ? match.teamAShort
            : match.teamBShort,

        runs,
        wickets,
        legalBalls,

        overs: `${completedOvers}.${remainingBalls}`,

        runRate:
          legalBalls > 0
            ? Number(
                (runs / (legalBalls / 6)).toFixed(2)
              )
            : 0,
      };
    });

    const currentScore = inningsScores.find(
      (item) => item.innings === currentInnings
    );

    const score = currentScore || {
      innings: currentInnings,

      battingTeam:
        currentInnings % 2 === 1
          ? match.teamA
          : match.teamB,

      battingTeamShort:
        currentInnings % 2 === 1
          ? match.teamAShort
          : match.teamBShort,

      runs: 0,
      wickets: 0,
      legalBalls: 0,
      overs: "0.0",
      runRate: 0,
    };

    return res.status(200).json({
      match,
      score: {
        ...score,
        firstInningsRuns: inningsScores[0]?.runs || 0,
        inningsScores,
        lastBall,
      },
    });
  } catch (error) {
    console.error("Match summary error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch match summary",
    });
  }
};

// Get complete innings-wise scorecard
const getFullScorecard = async (req, res) => {
  try {
    const { id } = req.params;

    const match = await prisma.match.findUnique({
      where: { id },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await prisma.ball.findMany({
      where: { matchId: id },
      orderBy: { seq: "asc" },
    });

    const inningsMap = {};

    for (const ball of balls) {
      const inningsNo = ball.innings;

      if (!inningsMap[inningsNo]) {
        inningsMap[inningsNo] = {
          innings: inningsNo,

          team:
            inningsNo % 2 === 1
              ? match.teamA
              : match.teamB,

          short:
            inningsNo % 2 === 1
              ? match.teamAShort
              : match.teamBShort,

          totalRuns: 0,
          wickets: 0,
          extras: 0,
          legalBalls: 0,

          extrasBreakdown: {
            wides: 0,
            noBalls: 0,
            byes: 0,
            legByes: 0,
          },

          batting: {},
          bowling: {},
          fallOfWickets: [],

          legalBallsByOver: {},
        };
      }

      const innings = inningsMap[inningsNo];

      const batsman = ball.batsman || "Unknown";
      const bowler = ball.bowler || "Unknown";

      const batterRuns = Number(ball.runs) || 0;
      const extraRuns = Number(ball.extras) || 0;
      const totalRuns = Number(ball.totalRuns) || 0;

      const extraType = ball.extraType || null;

      // Total innings score
      innings.totalRuns += totalRuns;
      innings.extras += extraRuns;

      // Legal delivery count
      if (ball.isLegalDelivery) {
        innings.legalBalls += 1;
      }

      // Extras breakdown
      if (extraType === "WIDE") {
        innings.extrasBreakdown.wides += extraRuns;
      } else if (extraType === "NO_BALL") {
        innings.extrasBreakdown.noBalls += extraRuns;
      } else if (extraType === "BYE") {
        innings.extrasBreakdown.byes += extraRuns;
      } else if (extraType === "LEG_BYE") {
        innings.extrasBreakdown.legByes += extraRuns;
      }

      // Create batting entry
      const createBatter = (name) => ({
        name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        dismissal: "not out",
      });

      if (!innings.batting[batsman]) {
        innings.batting[batsman] = createBatter(batsman);
      }

      const batter = innings.batting[batsman];

      // A wide is not counted as a ball faced.
      // No-balls, byes and leg-byes count as balls faced.
      if (extraType !== "WIDE") {
        batter.balls += 1;
      }

      batter.runs += batterRuns;

      if (batterRuns === 4) {
        batter.fours += 1;
      }

      if (batterRuns === 6) {
        batter.sixes += 1;
      }

      // Create bowling entry
      if (!innings.bowling[bowler]) {
        innings.bowling[bowler] = {
          name: bowler,
          runs: 0,
          wickets: 0,
          balls: 0,
        };
      }

      const bowlerStats = innings.bowling[bowler];

      // Byes and leg-byes are not charged to the bowler.
      const bowlerRuns =
        extraType === "BYE" || extraType === "LEG_BYE"
          ? totalRuns - extraRuns
          : totalRuns;

      bowlerStats.runs += bowlerRuns;

      // Wides and no-balls are not legal balls.
      if (ball.isLegalDelivery) {
        bowlerStats.balls += 1;
      }

      // Handle wickets and dismissed batter correctly.
      if (ball.isWicket) {
        innings.wickets += 1;

        const dismissedBatsman =
          ball.dismissedBatsman || batsman;

        if (!innings.batting[dismissedBatsman]) {
          innings.batting[dismissedBatsman] =
            createBatter(dismissedBatsman);
        }

        const dismissedPlayer =
          innings.batting[dismissedBatsman];

        const dismissal = ball.wicketType || "dismissed";

        dismissedPlayer.dismissal = dismissal;

        // Wickets not credited to the bowler
        const nonBowlerDismissals = [
          "run out",
          "retired hurt",
          "retired out",
          "obstructing the field",
        ];

        if (
          !nonBowlerDismissals.includes(
            dismissal.toLowerCase()
          )
        ) {
          bowlerStats.wickets += 1;
        }

        // Record legal ball position for fall of wickets
        const overKey = ball.over;

        if (!innings.legalBallsByOver[overKey]) {
          innings.legalBallsByOver[overKey] = 0;
        }

        // This wicket's delivery may be legal or illegal.
        if (ball.isLegalDelivery) {
          innings.legalBallsByOver[overKey] += 1;
        }

        innings.fallOfWickets.push({
          score: innings.totalRuns,
          wicket: innings.wickets,
          batsman: dismissedBatsman,
          over: `${Math.max(0, ball.over - 1)}.${innings.legalBallsByOver[overKey]}`,
        });
      } else {
        // Keep legal ball position updated for later wickets.
        const overKey = ball.over;

        if (!innings.legalBallsByOver[overKey]) {
          innings.legalBallsByOver[overKey] = 0;
        }

        if (ball.isLegalDelivery) {
          innings.legalBallsByOver[overKey] += 1;
        }
      }
    }

    const inningsScores = Object.values(inningsMap).map(
      (innings) => {
        const completedOvers = Math.floor(
          innings.legalBalls / 6
        );

        const remainingBalls = innings.legalBalls % 6;

        const batting = Object.values(innings.batting).map(
          (player) => ({
            ...player,

            sr: player.balls
              ? (
                  (player.runs / player.balls) *
                  100
                ).toFixed(2)
              : "0.00",
          })
        );

        const bowling = Object.values(innings.bowling).map(
          (player) => {
            const completed = Math.floor(
              player.balls / 6
            );

            const remaining = player.balls % 6;

            return {
              name: player.name,
              overs: `${completed}.${remaining}`,
              runs: player.runs,
              wickets: player.wickets,

              economy: player.balls
                ? (
                    player.runs /
                    (player.balls / 6)
                  ).toFixed(2)
                : "0.00",
            };
          }
        );

        return {
          innings: innings.innings,
          team: innings.team,
          short: innings.short,

          total: innings.totalRuns,
          wickets: innings.wickets,

          score: `${innings.totalRuns}/${innings.wickets}`,

          overs: `${completedOvers}.${remainingBalls}`,

          extras: innings.extras,
          extrasBreakdown: innings.extrasBreakdown,

          batting,
          bowling,
          fallOfWickets: innings.fallOfWickets,
        };
      }
    );

    return res.status(200).json({
      match,
      inningsScores,
    });
  } catch (error) {
    console.error("Full scorecard error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch full scorecard",
    });
  }
};

module.exports = {
  getMatches,
  getMatchBalls,
  getLatestMatchBalls,
  getMatchSummary,
  getFullScorecard,
};
