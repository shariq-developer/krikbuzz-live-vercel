
const prisma = require("../config/db");

async function testBall() {
  try {
    const match = await prisma.match.findUnique({
      where: { id: "demo" }
    });

    if (!match) {
      console.log("Demo match not found!");
      return;
    }

    const ball = await prisma.ball.create({
      data: {
        matchId: "demo",
        seq: 1,
        innings: 1,
        over: 1,
        ballNumber: 1,
        batsman: "Rohit Sharma",
        bowler: "Mitchell Starc",
        runs: 4,
        extras: 0,
        totalRuns: 4,
        isWicket: false,
        commentary: "Rohit Sharma hits a beautiful boundary!"
      }
    });

    console.log("Ball saved successfully!");
    console.log(ball);
  } catch (error) {
    console.error("Ball test failed:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testBall();
