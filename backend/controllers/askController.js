
const prisma = require("../config/db");

let aiClient;
let aiUnavailableUntil = 0;

const COOLDOWN_TIME = 60 * 60 * 1000;

const TEAM_SQUADS = {
  India: [
    "Rohit Sharma",
    "Shubman Gill",
    "Virat Kohli",
    "Shreyas Iyer",
    "KL Rahul",
    "Hardik Pandya",
    "Ravindra Jadeja",
    "Axar Patel",
    "Jasprit Bumrah",
    "Mohammed Siraj",
    "Kuldeep Yadav",
  ],
  Australia: [
    "David Warner",
    "Travis Head",
    "Steve Smith",
    "Marnus Labuschagne",
    "Glenn Maxwell",
    "Marcus Stoinis",
    "Alex Carey",
    "Pat Cummins",
    "Mitchell Starc",
    "Josh Hazlewood",
    "Adam Zampa",
  ],
};

const getAIClient = async () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing");
  }

  if (!aiClient) {
    const { GoogleGenAI } = await import("@google/genai");

    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return aiClient;
};

// --------------------------------------------------
// BUILD MATCH DATA FROM DATABASE
// --------------------------------------------------

const buildMatchData = async (matchId) => {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });

  if (!match) {
    throw new Error("Match not found");
  }

  const allBalls = await prisma.ball.findMany({
    where: { matchId },
    orderBy: { seq: "asc" },
  });

  const matchStatistics = {
    totalFours: allBalls.filter((ball) => ball.runs === 4).length,
    totalSixes: allBalls.filter((ball) => ball.runs === 6).length,
    totalRuns: allBalls.reduce(
      (sum, ball) => sum + ball.totalRuns,
      0
    ),
    totalWickets: allBalls.filter((ball) => ball.isWicket).length,
    totalDeliveries: allBalls.length,
  };

  if (!allBalls.length) {
    return {
      match,
      message: "No deliveries have been recorded yet.",
      innings: null,
      matchStatistics,
      teamSquads: TEAM_SQUADS,
      totalPlayers: 22,
      playersPerTeam: 11,
      allInnings: [],
      teamPerformance: [],
    };
  }

  const latestBall = allBalls[allBalls.length - 1];
  const currentInnings = latestBall.innings;

  const inningsBalls = allBalls.filter(
    (ball) => ball.innings === currentInnings
  );

  const totalRuns = inningsBalls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );

  const wickets = inningsBalls.filter(
    (ball) => ball.isWicket
  ).length;

  const legalBalls = inningsBalls.filter(
    (ball) => ball.isLegalDelivery
  ).length;

  const overs =
    Math.floor(legalBalls / 6) + (legalBalls % 6) / 10;

  const runRate = legalBalls
    ? (totalRuns / (legalBalls / 6)).toFixed(2)
    : "0.00";

  const battingStats = {};
  const bowlingStats = {};

  const extras = {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    total: 0,
  };

  // Calculate current innings statistics

  for (const ball of inningsBalls) {
    const batter = ball.batsman;

    if (!battingStats[batter]) {
      battingStats[batter] = {
        name: batter,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
      };
    }

    battingStats[batter].runs += ball.runs;

    if (ball.extraType !== "WIDE") {
      battingStats[batter].balls += 1;
    }

    if (ball.runs === 4) {
      battingStats[batter].fours += 1;
    }

    if (ball.runs === 6) {
      battingStats[batter].sixes += 1;
    }

    // Bowling statistics

    const bowler = ball.bowler;

    if (!bowlingStats[bowler]) {
      bowlingStats[bowler] = {
        name: bowler,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
      };
    }

    bowlingStats[bowler].runs +=
      ball.extraType === "BYE" ||
      ball.extraType === "LEG_BYE"
        ? ball.runs
        : ball.totalRuns;

    if (ball.isLegalDelivery) {
      bowlingStats[bowler].legalBalls += 1;
    }

    if (
      ball.isWicket &&
      ![
        "RUN_OUT",
        "RETIRED_HURT",
        "RETIRED_OUT",
        "OBSTRUCTING_FIELD",
      ].includes(ball.wicketType)
    ) {
      bowlingStats[bowler].wickets += 1;
    }

    // Extras

    extras.total += ball.extras;

    if (ball.extraType === "WIDE") {
      extras.wides += ball.extras;
    }

    if (ball.extraType === "NO_BALL") {
      extras.noBalls += ball.extras;
    }

    if (ball.extraType === "BYE") {
      extras.byes += ball.extras;
    }

    if (ball.extraType === "LEG_BYE") {
      extras.legByes += ball.extras;
    }
  }

  const battingArray = Object.values(battingStats);

  const bowlingArray = Object.values(bowlingStats);

  const topScorer =
    [...battingArray].sort((a, b) => b.runs - a.runs)[0] ||
    null;

  const bestBowler =
    [...bowlingArray].sort(
      (a, b) => b.wickets - a.wickets || a.runs - b.runs
    )[0] || null;

  const latestOver = latestBall.over;

  const lastOverBalls = inningsBalls.filter(
    (ball) => ball.over === latestOver
  );

  const lastOverRuns = lastOverBalls.reduce(
    (sum, ball) => sum + ball.totalRuns,
    0
  );

  // Build summaries of all recorded innings

  const inningsNumbers = [
    ...new Set(allBalls.map((ball) => ball.innings)),
  ].sort((a, b) => a - b);

  const allInnings = inningsNumbers.map((number) => {
    const balls = allBalls.filter(
      (ball) => ball.innings === number
    );

    const legal = balls.filter(
      (ball) => ball.isLegalDelivery
    ).length;

    return {
      innings: number,
      battingTeam: number % 2 === 1
        ? match.teamA
        : match.teamB,
      runs: balls.reduce(
        (sum, ball) => sum + ball.totalRuns,
        0
      ),
      wickets: balls.filter(
        (ball) => ball.isWicket
      ).length,
      overs: `${Math.floor(legal / 6)}.${legal % 6}`,
    };
  });

  const battingTeam = currentInnings % 2 === 1
    ? match.teamA
    : match.teamB;

  // Get each team's latest recorded innings

  const latestTeamInnings = {};

  for (const inningsData of allInnings) {
    latestTeamInnings[inningsData.battingTeam] = inningsData;
  }

  const teamPerformance = Object.entries(
    latestTeamInnings
  ).map(([team, stats]) => {
    const teamBalls = allBalls.filter(
      (ball) =>
        ball.innings === stats.innings &&
        ball.isLegalDelivery
    );

    const teamOvers = teamBalls.length / 6;

    return {
      team,
      runs: stats.runs,
      wickets: stats.wickets,
      overs: stats.overs,
      runRate: teamOvers
        ? Number((stats.runs / teamOvers).toFixed(2))
        : 0,
      innings: stats.innings,
    };
  });

  // Return complete match data

  return {
    match: {
      id: match.id,
      title: match.title,
      teamA: match.teamA,
      teamB: match.teamB,
      teamAShort: match.teamAShort,
      teamBShort: match.teamBShort,
      status: match.status,
      venue: match.venue,
      startTime: match.startTime,
    },

    innings: {
      number: currentInnings,
      battingTeam,
      score: totalRuns,
      wickets,
      legalBalls,
      overs: overs.toFixed(1),
      runRate,

      battingStats: battingArray,

      bowlingStats: bowlingArray.map((bowler) => ({
        ...bowler,
        overs: `${Math.floor(bowler.legalBalls / 6)}.${bowler.legalBalls % 6}`,
        economy: bowler.legalBalls
          ? Number(
              (
                bowler.runs /
                (bowler.legalBalls / 6)
              ).toFixed(2)
            )
          : 0,
      })),

      topScorer,
      bestBowler,
      extras,

      latestRecordedPlayers: {
        batsman: latestBall.batsman,
        nonStriker: latestBall.nonStriker,
        bowler: latestBall.bowler,
      },

      lastOver: {
        over: latestOver,
        runs: lastOverRuns,
        deliveries: lastOverBalls.map((ball) => ({
          batsman: ball.batsman,
          bowler: ball.bowler,
          runs: ball.runs,
          totalRuns: ball.totalRuns,
          extras: ball.extraType,
          wicket: ball.isWicket,
          wicketType: ball.wicketType,
          legal: ball.isLegalDelivery,
        })),
      },

      recentDeliveries: inningsBalls.slice(-30).map((ball) => ({
        over: ball.over,
        ballNumber: ball.ballNumber,
        batsman: ball.batsman,
        bowler: ball.bowler,
        runs: ball.runs,
        totalRuns: ball.totalRuns,
        extras: ball.extraType,
        wicket: ball.isWicket,
        wicketType: ball.wicketType,
      })),
    },

    allInnings,
    teamSquads: TEAM_SQUADS,
    totalPlayers: 22,
    playersPerTeam: 11,
    teamPerformance,
    matchStatistics,
    totalRecordedDeliveries: allBalls.length,
  };
};

// --------------------------------------------------
// DATABASE FALLBACK ANSWERS
// --------------------------------------------------

const getFallbackAnswer = (question, data) => {
  const q = question.toLowerCase().trim();
  const innings = data.innings;

  const unrelatedPatterns = [
    "capital of",
    "weather",
    "politics",
    "president of",
    "prime minister",
    "write a poem",
    "tell me a joke",
    "movie",
    "song",
    "recipe",
    "programming",
    "javascript",
    "python code",
  ];

  if (
    unrelatedPatterns.some((word) => q.includes(word))
  ) {
    return "I'm Krikbuzz AI. I can answer questions related to this India vs Australia demo match only.";
  }

  if (!innings) {
    return data.message ||
      "No match information is available yet.";
  }

  // Complete match summary

  if (
    q.includes("complete match summary") ||
    q.includes("match summary") ||
    q.includes("summarize the match") ||
    q.includes("summary of the match") ||
    q.includes("give me a summary") ||
    q.includes("overall summary")
  ) {
    const inningsSummary = data.allInnings.map((item) =>
      `Innings ${item.innings}: ${item.battingTeam} scored ${item.runs}/${item.wickets} in ${item.overs} overs.`
    );

    const teamSummary = data.teamPerformance.map((team) =>
      `${team.team}: ${team.runs}/${team.wickets}, run rate ${team.runRate}.`
    );

    return [
      `MATCH SUMMARY: ${data.match.teamA} vs ${data.match.teamB}`,
      `Match status: ${data.match.status}`,
      `Venue: ${data.match.venue || "Not available"}`,
      "",
      "Current Innings:",
      `${innings.battingTeam}: ${innings.score}/${innings.wickets} in ${innings.overs} overs.`,
      `Current run rate: ${innings.runRate}.`,
      "",
      "Top Scorer:",
      innings.topScorer
        ? `${innings.topScorer.name} - ${innings.topScorer.runs} runs from ${innings.topScorer.balls} balls.`
        : "Not available.",
      "",
      "Best Bowler:",
      innings.bestBowler
        ? `${innings.bestBowler.name} - ${innings.bestBowler.wickets} wickets.`
        : "Not available.",
      "",
      "Team Performance:",
      ...teamSummary,
      "",
      "Recorded Innings:",
      ...inningsSummary,
    ].join("\n");
  }

  // Whole match statistics

  if (
    q.includes("four") ||
    q.includes("fours") ||
    q.includes("boundary") ||
    q.includes("boundaries")
  ) {
    if (
      q.includes("current innings") ||
      q.includes("this innings")
    ) {
      const total = innings.battingStats.reduce(
        (sum, player) => sum + player.fours,
        0
      );

      return `${total} fours have been hit in the current innings.`;
    }

    return `${data.matchStatistics.totalFours} fours have been hit in the entire match.`;
  }

  if (
    q.includes("six") ||
    q.includes("sixes")
  ) {
    if (
      q.includes("current innings") ||
      q.includes("this innings")
    ) {
      const total = innings.battingStats.reduce(
        (sum, player) => sum + player.sixes,
        0
      );

      return `${total} sixes have been hit in the current innings.`;
    }

    return `${data.matchStatistics.totalSixes} sixes have been hit in the entire match.`;
  }

  if (
    q.includes("total match runs") ||
    q.includes("total runs in the match") ||
    q.includes("runs in the entire match")
  ) {
    return `A total of ${data.matchStatistics.totalRuns} runs have been recorded across all innings.`;
  }

  if (
    q.includes("total wickets in the match") ||
    q.includes("wickets in the entire match")
  ) {
    return `${data.matchStatistics.totalWickets} wickets have fallen across all recorded innings.`;
  }

  // Total players

  if (
    q.includes("total players") ||
    q.includes("how many players") ||
    q.includes("players in the match") ||
    q.includes("players in each team") ||
    q.includes("team members")
  ) {
    return `There are ${data.totalPlayers} players in this match: ${data.match.teamA} has ${data.playersPerTeam} players and ${data.match.teamB} has ${data.playersPerTeam} players.`;
  }

  // Team squads

  if (
    q.includes("squad") ||
    q.includes("team players") ||
    q.includes("all players") ||
    q.includes("playing eleven") ||
    q.includes("playing 11")
  ) {
    return Object.entries(data.teamSquads)
      .map(([team, players]) =>
        `${team} (${players.length} players): ${players.join(", ")}`
      )
      .join("\n\n");
  }

  // Compare teams

  if (
    q.includes("compare") ||
    q.includes("comparison") ||
    q.includes("which team") ||
    q.includes("better team") ||
    q.includes("playing better") ||
    q.includes("performing better") ||
    q.includes("stronger team")
  ) {
    const teams = data.teamPerformance || [];

    if (teams.length < 2) {
      return "There is not enough innings data to compare both teams yet.";
    }

    const teamA = teams.find(
      (t) => t.team === data.match.teamA
    );

    const teamB = teams.find(
      (t) => t.team === data.match.teamB
    );

    if (!teamA || !teamB) {
      return "Complete performance data for both teams is not available yet.";
    }

    let better = null;

    if (teamA.runs > teamB.runs) {
      better = teamA;
    } else if (teamB.runs > teamA.runs) {
      better = teamB;
    } else if (teamA.runRate > teamB.runRate) {
      better = teamA;
    } else if (teamB.runRate > teamA.runRate) {
      better = teamB;
    }

    const comparison =
      `${teamA.team}: ${teamA.runs}/${teamA.wickets} in ${teamA.overs} overs (RR ${teamA.runRate}).\n` +
      `${teamB.team}: ${teamB.runs}/${teamB.wickets} in ${teamB.overs} overs (RR ${teamB.runRate}).`;

    if (!better) {
      return `Both teams have equal runs and run rates in their latest recorded innings.\n${comparison}`;
    }

    return `Based on their latest recorded innings, ${better.team} are ahead in this comparison.\n${comparison}\nThis is a statistical comparison, not a prediction of the match result.`;
  }

  const players = innings.latestRecordedPlayers;
  const batters = innings.battingStats || [];
  const bowlers = innings.bowlingStats || [];

  // Current batting pair

  if (
    q.includes("who is batting") ||
    q.includes("who is playing") ||
    q.includes("which player") ||
    q.includes("playing currently") ||
    q.includes("batsman") ||
    q.includes("striker")
  ) {
    return `The last recorded batting pair is ${players.batsman || "unavailable"} and ${players.nonStriker || "unavailable"}. The last recorded bowler is ${players.bowler || "unavailable"}.`;
  }

  // Best bowler and bowling statistics

  if (
    q.includes("bowler") ||
    q.includes("bowling")
  ) {
    if (
      q.includes("best") ||
      q.includes("top")
    ) {
      const best = innings.bestBowler;

      return best
        ? `${best.name} is the leading wicket-taker in the current innings with ${best.wickets} wickets and ${best.runs} runs conceded.`
        : "Bowling information is not available.";
    }

    return bowlers.length
      ? bowlers.map((b) =>
          `${b.name}: ${b.wickets} wickets, ${b.runs} runs, ${b.overs} overs, economy ${b.economy}.`
        ).join("\n")
      : "Bowling statistics are not available.";
  }

  // Highest strike rate

  if (
    q.includes("strike rate") ||
    q.includes("strike-rate")
  ) {
    const eligible = batters.filter(
      (player) => player.balls > 0
    );

    const best = eligible.sort(
      (a, b) =>
        (b.runs / b.balls) - (a.runs / a.balls)
    )[0];

    return best
      ? `${best.name} has the highest strike rate in the current innings: ${((best.runs / best.balls) * 100).toFixed(2)}.`
      : "Strike rate information is not available.";
  }

  // Most sixes by a player

  if (
    q.includes("most sixes") ||
    q.includes("highest sixes")
  ) {
    const best = [...batters].sort(
      (a, b) => b.sixes - a.sixes
    )[0];

    return best
      ? `${best.name} has hit the most sixes in the current innings: ${best.sixes}.`
      : "Sixes information is not available.";
  }

  // Top scorer

  if (
    q.includes("top scorer") ||
    q.includes("highest scorer") ||
    q.includes("most runs")
  ) {
    return innings.topScorer
      ? `${innings.topScorer.name} is the top scorer with ${innings.topScorer.runs} runs from ${innings.topScorer.balls} balls.`
      : "Batting information is not available.";
  }

  // Batting statistics

  if (
    q.includes("batting") ||
    q.includes("batter") ||
    q.includes("player stats")
  ) {
    return batters.length
      ? batters.map((b) =>
          `${b.name}: ${b.runs} runs from ${b.balls} balls, ${b.fours} fours and ${b.sixes} sixes.`
        ).join("\n")
      : "Batting statistics are not available.";
  }

  // Extras

  if (
    q.includes("extra") ||
    q.includes("wide") ||
    q.includes("no ball") ||
    q.includes("bye")
  ) {
    const e = innings.extras;

    return `Extras in the current innings: ${e.total} total — ${e.wides} wides, ${e.noBalls} no-balls, ${e.byes} byes and ${e.legByes} leg-byes.`;
  }

  // Run rate

  if (
    q.includes("run rate") ||
    q.includes("runrate")
  ) {
    return `The current run rate is ${innings.runRate} runs per over.`;
  }

  // Last over

  if (
    q.includes("last over") ||
    q.includes("previous over")
  ) {
    return `Over ${innings.lastOver.over}: ${innings.lastOver.runs} runs were scored.`;
  }

  // Wickets in current innings

  if (q.includes("wicket")) {
    return `${innings.wickets} wickets have fallen in the current innings.`;
  }

  // Previous innings and scorecard

  if (
    q.includes("previous innings") ||
    q.includes("all innings") ||
    q.includes("innings score") ||
    q.includes("scorecard")
  ) {
    return data.allInnings.map((item) =>
      `Innings ${item.innings} (${item.battingTeam}): ${item.runs}/${item.wickets} in ${item.overs} overs.`
    ).join("\n");
  }

  // Overs and balls

  if (
    q.includes("over") ||
    q.includes("overs") ||
    q.includes("how many balls")
  ) {
    return `The current innings has completed ${innings.overs} overs (${innings.legalBalls} legal deliveries).`;
  }

  // Current score

  if (
    q.includes("score") ||
    q.includes("runs") ||
    q.includes("current situation") ||
    q.includes("match status")
  ) {
    return `${innings.battingTeam} have scored ${innings.score}/${innings.wickets} in ${innings.overs} overs. Run rate: ${innings.runRate}.`;
  }

  return "I couldn't find that information in the available match records. Please try asking about the score, players, batting, bowling, wickets, extras, overs or team performance.";
};

// --------------------------------------------------
// ASK MATCH CONTROLLER
// --------------------------------------------------

const askMatch = async (req, res) => {
  try {
    const { question } = req.body;
    const matchId = req.params.id;

    if (
      typeof question !== "string" ||
      !question.trim()
    ) {
      return res.status(400).json({
        message: "Please enter a valid question.",
      });
    }

    if (question.length > 300) {
      return res.status(400).json({
        message: "Question must not exceed 300 characters.",
      });
    }

    const matchData = await buildMatchData(matchId);

    if (!matchData.innings) {
      return res.json({
        answer: matchData.message,
      });
    }

    // Use database fallback during Gemini cooldown

    if (Date.now() < aiUnavailableUntil) {
      return res.json({
        answer: getFallbackAnswer(question, matchData),
      });
    }

    try {
      const ai = await getAIClient();

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",

        contents: `
You are Krikbuzz AI, an intelligent cricket match assistant.

Your job is to understand the user's question naturally and answer it using ONLY the supplied match database data.

IMPORTANT INSTRUCTIONS:

1. Understand the meaning and intent of the user's question.
2. Do not require exact keywords. Understand different ways of asking the same question.
3. Answer in simple, friendly language.
4. Use only the supplied MATCH DATA.
5. You may calculate totals, averages, comparisons and statistics from the supplied data.
6. For questions about the entire match, use all innings and matchStatistics.
7. For questions about the current innings, use the current innings data.
8. For questions about previous innings, use allInnings.
9. For team comparisons, compare their latest recorded innings and clearly mention that this is the basis.
10. Use teamSquads for squad and player-count questions.
11. Never invent scores, players, statistics, events or results.
12. Never predict future match results.
13. If the requested information is unavailable, say so clearly.
14. If the question is unrelated to this cricket match, politely explain that you only answer match-related questions.
15. Do not claim a player is currently batting unless the supplied data supports it.
16. Do not mention internal APIs, database code, Gemini or technical implementation details.

MATCH DATABASE DATA:

${JSON.stringify(matchData, null, 2)}

USER QUESTION:

${question.trim()}

Now understand the user's intent and provide the most relevant answer.
`,

        config: {
          temperature: 0.2,
        },
      });

      const answer = response.text?.trim();

      if (!answer) {
        throw new Error("AI returned an empty answer");
      }

      return res.json({ answer });

    } catch (aiError) {
      const message = aiError.message || "";

      if (
        aiError.status === 429 ||
        aiError.code === 429 ||
        message.includes("429") ||
        message.includes("RESOURCE_EXHAUSTED")
      ) {
        aiUnavailableUntil = Date.now() + COOLDOWN_TIME;

        console.warn(
          "Ask Match Gemini quota exceeded. Using database fallback."
        );
      } else {
        console.warn(
          "Ask Match AI error:",
          message
        );
      }

      return res.json({
        answer: getFallbackAnswer(question, matchData),
      });
    }

  } catch (error) {
    console.error(
      "Ask Match controller error:",
      error
    );

    return res.status(500).json({
      message: "Unable to process your match question.",
    });
  }
};

module.exports = { askMatch };
