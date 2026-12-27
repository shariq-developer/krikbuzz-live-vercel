const prisma = require("../config/db");

async function createDemoMatch() {
    try {
        const match = await prisma.match.upsert({
            where: {
                id: "demo"
            },
            update: {},
            create: {
                id: "demo",
                title: "India vs Australia - Live Demo",
                teamA: "India",
                teamB: "Australia",
                teamAShort: "IND",
                teamBShort: "AUS",
                venue: "Demo Cricket Stadium",
                status: "LIVE",
                startTime: new Date()
            }
        });

        console.log("Demo match created successfully!");
        console.log(match);

    } catch (error) {
        console.error("Error creating demo match:", error.message);
    } finally {
        await prisma.$disconnect();
    }
}

createDemoMatch();