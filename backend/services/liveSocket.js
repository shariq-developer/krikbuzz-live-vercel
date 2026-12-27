
const { WebSocketServer, WebSocket } = require("ws");
const prisma = require("../config/db");

let wss;

const initializeWebSocket = (server) => {
    wss = new WebSocketServer({
        server,
        path: "/ws"
    });

    console.log("WebSocket server initialized at /ws");

    wss.on("connection", async (socket, request) => {
        try {
            const requestUrl = new URL(
                request.url,
                "http://localhost"
            );

            const matchId = requestUrl.searchParams.get("matchId");
            const sinceValue = requestUrl.searchParams.get("since") || "0";
            const since = Number(sinceValue);
            const channel = requestUrl.searchParams.get("channel") || "live";

                if (
                    !matchId ||
                    !["live", "chat"].includes(channel) ||
                    !Number.isSafeInteger(since) ||
                    since < 0
                )  {
                socket.send(JSON.stringify({
                    type: "error",
                    message: "Valid matchId and since are required"
                }));
                socket.close();
                return;
            }

            const match = await prisma.match.findUnique({
                where: { id: matchId }
            });

            if (!match) {
                socket.send(JSON.stringify({
                    type: "error",
                    message: "Match not found"
                }));
                socket.close();
                return;
            }

            // Store match and channel information
            socket.matchId = matchId;
            socket.channel = channel;

            // Chat connections do not need ball replay
            if (channel === "chat") {
                socket.send(JSON.stringify({
                    type: "connected",
                    channel: "chat",
                    matchId
                }));

                console.log(`Chat WebSocket connected: match ${matchId}`);
                return;
            }
            // Store connection information

            socket.lastSentSeq = since;
            socket.isReplaying = true;
            socket.pendingBalls = [];

            console.log(`WebSocket connected: match ${matchId}, since ${since}`);

            // Fetch missed balls from the database
            const missedBalls = await prisma.ball.findMany({
                where: {
                    matchId,
                    seq: { gt: since }
                },
                orderBy: { seq: "asc" }
            });

            // Send missed balls in sequence order
            for (const ball of missedBalls) {
                if (socket.readyState !== WebSocket.OPEN) return;

                socket.send(JSON.stringify({
                    type: "ball",
                    ball
                }));

                socket.lastSentSeq = ball.seq;
            }

            // Send any new balls received during replay
            socket.pendingBalls.sort((a, b) => a.seq - b.seq);

            for (const ball of socket.pendingBalls) {
                if (socket.readyState !== WebSocket.OPEN) return;

                if (ball.seq > socket.lastSentSeq) {
                    socket.send(JSON.stringify({
                        type: "ball",
                        ball
                    }));

                    socket.lastSentSeq = ball.seq;
                }
            }

            socket.pendingBalls = [];
            socket.isReplaying = false;

            socket.send(JSON.stringify({
                type: "connected",
                matchId,
                lastSeq: socket.lastSentSeq
            }));

        } catch (error) {
            console.error("WebSocket connection error:", error.message);

            if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({
                    type: "error",
                    message: "Unable to connect to live match"
                }));

                socket.close();
            }
        }
    });

    wss.on("error", (error) => {
        console.error("WebSocket server error:", error.message);
    });

    return wss;
};

// Broadcast a newly saved ball to connected users
const broadcastBall = (ball) => {
    if (!wss) return;

    wss.clients.forEach((socket) => {
        if (
            socket.readyState !== WebSocket.OPEN ||
            socket.matchId !== ball.matchId ||
            socket.channel === "chat"
        ) {
            return;
        }

        if (socket.isReplaying) {
            socket.pendingBalls.push(ball);
            return;
        }

        if (ball.seq > socket.lastSentSeq) {
            socket.send(JSON.stringify({
                type: "ball",
                ball
            }));

            socket.lastSentSeq = ball.seq;
        }
    });
};


    const broadcastCommentary = (ball) => {
    if (!wss) return;

    wss.clients.forEach((socket) => {
        if (
        socket.readyState !== WebSocket.OPEN ||
        socket.matchId !== ball.matchId ||
        socket.channel === "chat"
        ) {
        return;
        }

        socket.send(
        JSON.stringify({
            type: "commentary",
            seq: ball.seq,
            commentary: ball.commentary,
        })
        );
    });
    };



// Broadcast a new chat message to connected users
const broadcastChatMessage = (matchId, message) => {
    if (!wss) return;

    wss.clients.forEach((socket) => {
        if (
            socket.readyState !== WebSocket.OPEN ||
            socket.matchId !== matchId
        ) {
            return;
        }

        socket.send(JSON.stringify({
            type: "chat",
            message
        }));
    });
};


module.exports = {
    initializeWebSocket,
    broadcastBall,
    broadcastChatMessage,
    broadcastCommentary
};
