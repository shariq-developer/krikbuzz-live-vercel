
let aiClient;

// Gemini quota cooldown
let aiUnavailableUntil = 0;

const COOLDOWN_TIME = 60 * 60 * 1000; // 1 hour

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

// Fallback commentary when Gemini is unavailable
const generateFallbackCommentary = (ball) => {
  const batsman = ball.batsman || "The batter";
  const bowler = ball.bowler || "The bowler";
  const runs = Number(ball.totalRuns) || 0;
  const over = `${ball.over}.${ball.ballNumber}`;

  if (ball.isWicket) {
    const dismissal = ball.wicketType
      ? ` (${ball.wicketType})`
      : "";

    return `WICKET! ${batsman} is dismissed${dismissal}. ${bowler} gets the breakthrough in over ${over}.`;
  }

  if (runs === 6) {
    return `SIX! ${batsman} smashes 6 runs off ${bowler} in over ${over}.`;
  }

  if (runs === 4) {
    return `FOUR! ${batsman} scores 4 runs off ${bowler} in over ${over}.`;
  }

  if (runs === 0) {
    return `Dot ball! ${bowler} keeps ${batsman} from scoring in over ${over}.`;
  }

  return `${batsman} scores ${runs} run${runs === 1 ? "" : "s"} off ${bowler} in over ${over}.`;
};

const generateCommentary = async (ball) => {
  // Skip Gemini during cooldown.
  if (Date.now() < aiUnavailableUntil) {
    return generateFallbackCommentary(ball);
  }

  try {
    const ai = await getAIClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",

      contents: `
You are a professional cricket commentator.

Generate exactly ONE short commentary line.

Use ONLY the information provided.
Never invent shots, reactions, or match situations.

Batsman: ${ball.batsman}
Bowler: ${ball.bowler}
Runs: ${ball.totalRuns}
Wicket: ${ball.isWicket}
Wicket type: ${ball.wicketType || "None"}
Over: ${ball.over}.${ball.ballNumber}

Rules:
- Clearly announce a wicket.
- Announce 6 runs as a six.
- Announce 4 runs as a four.
- Otherwise describe the actual runs.
- Keep it under 25 words.
- Return commentary text only.
`,

      config: {
        temperature: 0.4,
      },
    });

    const commentary = response.text?.trim();

    if (!commentary) {
      throw new Error("AI returned empty commentary");
    }

    return commentary.replace(/^["']|["']$/g, "");

  } catch (error) {
    const errorMessage = error.message || "";

    // Stop repeated requests when Gemini quota is exhausted.
    if (
      error.status === 429 ||
      error.code === 429 ||
      errorMessage.includes("429") ||
      errorMessage.includes("RESOURCE_EXHAUSTED")
    ) {
      aiUnavailableUntil = Date.now() + COOLDOWN_TIME;

      console.warn(
        "Gemini quota exceeded. Using fallback commentary for 1 hour."
      );
    } else {
      console.warn(
        "Gemini unavailable. Using fallback commentary:",
        errorMessage
      );
    }

    return generateFallbackCommentary(ball);
  }
};

module.exports = { generateCommentary };
