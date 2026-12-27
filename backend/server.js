
const chatRoutes = require("./routes/chatRoutes");
require("dotenv").config();
const http = require("http");
const { initializeWebSocket } = require("./services/liveSocket");

const matchRoutes = require("./routes/matchRoutes");


const { startDemoSimulator } = require("./services/ballSimulator");

const { protect } = require("./middleware/authMiddleware");

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");


const prisma = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Database connection test
app.get("/api/db-test", async (req, res) => {
  try {
    await prisma.$connect();

    const users = await prisma.user.count();

    res.json({
      status: "connected",
      database: "krikbuzz_live",
      totalUsers: users
    });
  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed"
    });
  }
});

//Authentication routes
app.use("/api/auth", authRoutes);

// Match routes
app.use("/api/matches", matchRoutes);

// Chat routes
app.use("/api/matches", chatRoutes);

// Protected route

// Protected route - Get current user details
app.get("/api/auth/me", protect, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.status(200).json({
      message: "User details fetched successfully",
      user
    });

  } catch (error) {
    console.error("Get user error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch user details"
    });
  }
});


const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket
initializeWebSocket(server);

// Start server
server.listen(PORT, () => {
  console.log(`Krikbuzz server running on port ${PORT}`);

  startDemoSimulator();
});
