
const { moderateMessage } = require("../services/aiModeration");
const prisma = require("../config/db");

// Get recent chat messages
const getChatMessages = async (req, res) => {
  try {
    const { id: matchId } = req.params;

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const messages = await prisma.chatMessage.findMany({
      where: { matchId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return res.status(200).json({
      messages: messages.reverse(),
    });
  } catch (error) {
    console.error("Get chat error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch chat messages",
    });
  }
};

// Send a chat message


const sendChatMessage = async (req, res) => {
  const totalStart = Date.now();

  try {
    const { id: matchId } = req.params;
    const { text } = req.body;

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty",
      });
    }

    const cleanText = text.trim();

    if (cleanText.length > 300) {
      return res.status(400).json({
        message: "Message cannot exceed 300 characters",
      });
    }

    // Measure match lookup
    const dbCheckStart = Date.now();

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      select: { id: true },
    });

    console.log(
      `Match lookup time: ${Date.now() - dbCheckStart} ms`
    );

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    // Measure AI moderation
    let moderation;

    const moderationStart = Date.now();

    try {
      moderation = await moderateMessage(cleanText);

      console.log(
        `Moderation time: ${Date.now() - moderationStart} ms`
      );
    } catch (aiError) {
      console.error("AI moderation failed:", aiError.message);

      return res.status(503).json({
        message:
          "Message moderation is temporarily unavailable. Please try again.",
      });
    }

    if (!moderation.allowed) {
      console.log("Message rejected by moderation");

      return res.status(422).json({
        message:
          "Your message was blocked because it violates chat guidelines.",
      });
    }

    // Measure database save
    const saveStart = Date.now();

    const chatMessage = await prisma.chatMessage.create({
      data: {
        text: cleanText,
        matchId,
        userId: req.user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    console.log(
      `Database save time: ${Date.now() - saveStart} ms`
    );

    // Measure WebSocket broadcast
    const broadcastStart = Date.now();

    const { broadcastChatMessage } = require("../services/liveSocket");

    broadcastChatMessage(matchId, chatMessage);

    console.log(
      `WebSocket broadcast time: ${Date.now() - broadcastStart} ms`
    );

    console.log(
      `Total chat processing time: ${Date.now() - totalStart} ms`
    );

    return res.status(201).json({
      message: "Message sent successfully",
      chatMessage,
    });

  } catch (error) {
    console.error("Send chat error:", error.message);

    return res.status(500).json({
      message: "Unable to send message",
    });
  }
};


module.exports = {
  getChatMessages,
  sendChatMessage,
};
