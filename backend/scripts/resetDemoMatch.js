
const prisma = require("../config/db");

const resetDemoMatch = async () => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: "demo" },
    });

    if (!match) {
      console.log("Demo match not found.");
      return;
    }

    const results = await prisma.$transaction([
      prisma.chatMessage.deleteMany({
        where: { matchId: "demo" },
      }),

      prisma.prediction.deleteMany({
        where: { matchId: "demo" },
      }),

      prisma.ball.deleteMany({
        where: { matchId: "demo" },
      }),
    ]);

    console.log("Demo match data reset successfully!");
    console.log("Chat messages deleted:", results[0].count);
    console.log("Predictions deleted:", results[1].count);
    console.log("Balls deleted:", results[2].count);
    console.log("User accounts and demo match preserved.");
  } catch (error) {
    console.error("Reset failed:", error.message);
  } finally {
    await prisma.$disconnect();
  }
};

resetDemoMatch();
