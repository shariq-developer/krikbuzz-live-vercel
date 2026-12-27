
const prisma = require("../config/db");

const {
  broadcastBall,
  broadcastCommentary,
} = require("./liveSocket");

const { generateCommentary } = require("./aiCommentary");
const { scoreCompletedOver } = require("./predictionScoring");

let simulatorStarted = false;
let simulatorPaused = false;
let simulatorTimer = null;

const indiaBatsmen = [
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
];

const australiaBatsmen = [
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
];

const indiaBowlers = [
  "Jasprit Bumrah",
  "Mohammed Siraj",
  "Ravindra Jadeja",
  "Hardik Pandya",
];

const australiaBowlers = [
  "Mitchell Starc",
  "Pat Cummins",
  "Josh Hazlewood",
  "Adam Zampa",
];

const randomItem = (items) =>
  items[Math.floor(Math.random() * items.length)];

const getBattingPlayers = (innings) =>
  innings % 2 !== 0 ? indiaBatsmen : australiaBatsmen;

const getBowlingPlayers = (innings) =>
  innings % 2 !== 0 ? australiaBowlers : indiaBowlers;

const getWickets = async (innings) => {
  return prisma.ball.count({
    where: {
      matchId: "demo",
      innings,
      isWicket: true,
    },
  });
};

// Find a batter who has not already been dismissed or selected.
const getNextBatter = (battingPlayers, usedPlayers) => {
  return (
    battingPlayers.find((player) => !usedPlayers.has(player)) || null
  );
};

// Recover the striker and non-striker after the previous delivery.

const getBattingState = async (innings, lastBall, legalBallsInOver) => {
  const battingPlayers = getBattingPlayers(innings);

  if (!lastBall) {
    return {
      striker: battingPlayers[0],
      nonStriker: battingPlayers[1],
    };
  }

  const inningsBalls = await prisma.ball.findMany({
    where: {
      matchId: "demo",
      innings,
    },
    select: {
      batsman: true,
      nonStriker: true,
      isWicket: true,
      dismissedBatsman: true,
    },
  });

  const dismissedPlayers = new Set();

  inningsBalls.forEach((ball) => {
    if (ball.isWicket) {
      dismissedPlayers.add(
        ball.dismissedBatsman || ball.batsman
      );
    }
  });

  if (!lastBall.nonStriker) {
    const available = battingPlayers.filter(
      (player) => !dismissedPlayers.has(player)
    );

    return {
      striker:
        available.find((player) => player === lastBall.batsman) ||
        available[0] ||
        null,
      nonStriker:
        available.find(
          (player) => player !== lastBall.batsman
        ) || null,
    };
  }

  let striker = lastBall.batsman;
  let nonStriker = lastBall.nonStriker;

  const usedPlayers = new Set(dismissedPlayers);
  usedPlayers.add(striker);
  usedPlayers.add(nonStriker);

  const runningRuns =
    lastBall.runs +
    (lastBall.extraType === "WIDE"
      ? Math.max(0, lastBall.extras - 1)
      : lastBall.extraType === "BYE" ||
          lastBall.extraType === "LEG_BYE"
        ? lastBall.extras
        : 0);

  const oddRuns = runningRuns % 2 !== 0;
  const overFinished = legalBallsInOver >= 6;

  if (lastBall.isWicket) {
    const dismissed =
      lastBall.dismissedBatsman || lastBall.batsman;

    const replacement = getNextBatter(
      battingPlayers,
      usedPlayers
    );

    if (dismissed === striker) {
      striker = replacement;
    } else {
      nonStriker = replacement;
    }
  }

  // Apply strike rotation after runs and over completion.
  if (oddRuns !== overFinished) {
    [striker, nonStriker] = [nonStriker, striker];
  }

  return { striker, nonStriker };
};

const generateDelivery = (wicketsFallen, striker, nonStriker) => {
  const random = Math.random();

  let runs = 0;
  let extras = 0;
  let extraType = null;
  let isLegalDelivery = true;

  // Wide: does not count as a legal delivery.
  if (random < 0.05) {
    extraType = "WIDE";
    extras = randomItem([1, 1, 1, 2, 2]);
    isLegalDelivery = false;
  }
  // No-ball: one extra run and no legal delivery.
  else if (random < 0.08) {
    extraType = "NO_BALL";
    extras = 1;
    isLegalDelivery = false;
    runs = randomItem([0, 0, 1, 2, 4, 6]);
  }
  // Byes and leg-byes count as legal deliveries.
  else if (random < 0.11) {
    extraType = "BYE";
    extras = randomItem([1, 1, 2, 3, 4]);
  } else if (random < 0.14) {
    extraType = "LEG_BYE";
    extras = randomItem([1, 1, 2, 3, 4]);
  } else {
    runs = randomItem([0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6]);
  }

  const canTakeWicket =
    isLegalDelivery && wicketsFallen < 10;

  const isWicket =
    canTakeWicket && Math.random() < 0.04;

  let wicketType = null;
  let dismissedBatsman = null;

  if (isWicket) {
    wicketType = randomItem([
      "bowled",
      "caught",
      "lbw",
      "run out",
    ]);

    // Run out can dismiss either batter.
    dismissedBatsman =
      wicketType === "run out" && Math.random() < 0.5
        ? nonStriker
        : striker;
  }

  return {
    runs,
    extras,
    extraType,
    isLegalDelivery,
    isWicket,
    wicketType,
    dismissedBatsman,
    totalRuns: runs + extras,
  };
};


const generateBall = async () => {
  const lastBall = await prisma.ball.findFirst({
    where: { matchId: "demo" },
    orderBy: { seq: "desc" },
  });

  const nextSeq = lastBall ? lastBall.seq + 1 : 1;

  let innings = lastBall ? lastBall.innings : 1;
  let over = lastBall ? lastBall.over : 1;

  let previousOverLegalBalls = 0;

  if (lastBall) {
    previousOverLegalBalls = await prisma.ball.count({
      where: {
        matchId: "demo",
        innings: lastBall.innings,
        over: lastBall.over,
        isLegalDelivery: true,
      },
    });

    const previousWickets = await getWickets(lastBall.innings);

    const inningsFinished =
      previousWickets >= 10 ||
      (lastBall.over >= 20 && previousOverLegalBalls >= 6);

    if (inningsFinished) {
      innings += 1;
      over = 1;
    } else if (previousOverLegalBalls >= 6) {
      over += 1;
    }
  }

  const inningsChanged =
    lastBall && innings !== lastBall.innings;

  const currentOverBalls =
    lastBall && !inningsChanged
      ? await prisma.ball.count({
          where: {
            matchId: "demo",
            innings,
            over,
          },
        })
      : 0;

  const ballNumber = currentOverBalls + 1;

  const battingPlayers = getBattingPlayers(innings);
  const bowlingPlayers = getBowlingPlayers(innings);

  const wicketsFallen = await getWickets(innings);

  const legalBallsInOver =
    lastBall && !inningsChanged
      ? previousOverLegalBalls
      : 0;

  const { striker, nonStriker } = await getBattingState(
    innings,
    inningsChanged ? null : lastBall,
    legalBallsInOver
  );

  if (!striker || !nonStriker) {
    throw new Error("No available batter for the next delivery.");
  }

  const bowler =
    bowlingPlayers[(over - 1) % bowlingPlayers.length];

  const delivery = generateDelivery(
    wicketsFallen,
    striker,
    nonStriker
  );

  const ball = await prisma.ball.create({
    data: {
      matchId: "demo",
      seq: nextSeq,
      innings,
      over,
      ballNumber,
      batsman: striker,
      nonStriker,
      bowler,
      runs: delivery.runs,
      extras: delivery.extras,
      totalRuns: delivery.totalRuns,
      extraType: delivery.extraType,
      isLegalDelivery: delivery.isLegalDelivery,
      isWicket: delivery.isWicket,
      wicketType: delivery.wicketType,
      dismissedBatsman: delivery.dismissedBatsman,
      commentary: null,
    },
  });

  broadcastBall(ball);

  generateCommentary(ball)
    .then(async (commentary) => {
      const updatedBall = await prisma.ball.update({
        where: { id: ball.id },
        data: { commentary },
      });

      broadcastCommentary(updatedBall);
    })
    .catch((error) => {
      console.error(
        `Commentary failed for ball ${ball.seq}:`,
        error.message
      );
    });

  if (delivery.isLegalDelivery) {
    const legalBallsAfterDelivery = legalBallsInOver + 1;

    if (legalBallsAfterDelivery === 6) {
      await scoreCompletedOver("demo", innings, over);
    }
  }

  console.log(
    `Ball ${innings}.${over}.${ballNumber} | ` +
    `${striker} & ${nonStriker} | ${bowler} | ` +
    `${delivery.totalRuns} run(s)` +
    (delivery.extraType ? ` (${delivery.extraType})` : "") +
    (delivery.isWicket
      ? ` | WICKET: ${delivery.dismissedBatsman}`
      : "") +
    ` | seq: ${nextSeq}`
  );

  return ball;
};


const startDemoSimulator = async () => {
  if (simulatorStarted && !simulatorPaused) {
    console.log("Ball simulator is already running.");
    return { status: "already_running" };
  }

  if (simulatorStarted && simulatorPaused) {
    simulatorPaused = false;
    console.log("Ball simulator resumed.");
    simulatorTimer = setTimeout(runNextBall, 3000);
    return { status: "resumed" };
  }

  const demoMatch = await prisma.match.findUnique({
    where: { id: "demo" },
  });

  if (!demoMatch) {
    console.log("Demo match not found. Simulator was not started.");
    return { status: "demo_not_found" };
  }

  await prisma.match.update({
    where: { id: "demo" },
    data: { status: "LIVE" },
  });

  simulatorStarted = true;
  simulatorPaused = false;

  console.log("Live ball simulator started.");

  simulatorTimer = setTimeout(runNextBall, 3000);

  return { status: "started" };
};

const runNextBall = async () => {
  if (!simulatorStarted || simulatorPaused) return;

  try {
    await generateBall();
  } catch (error) {
    console.error("Simulator error:", error.message);
  }

  if (simulatorStarted && !simulatorPaused) {
    simulatorTimer = setTimeout(runNextBall, 3000);
  }
};



const pauseDemoSimulator = () => {
  if (!simulatorStarted) {
    return { status: "not_running" };
  }

  if (simulatorPaused) {
    return { status: "already_paused" };
  }

  simulatorPaused = true;

  if (simulatorTimer) {
    clearTimeout(simulatorTimer);
    simulatorTimer = null;
  }

  console.log("Ball simulator paused.");

  return { status: "paused" };
};

const stopDemoSimulator = () => {
    if (!simulatorStarted) {
      return { status: "not_running" };
    }

    simulatorStarted = false;
    simulatorPaused = false;

    if (simulatorTimer) {
      clearTimeout(simulatorTimer);
      simulatorTimer = null;
    }

    console.log("Ball simulator stopped.");

    return { status: "stopped" };
  };


module.exports = {
  startDemoSimulator,
  pauseDemoSimulator,
  stopDemoSimulator,
};
