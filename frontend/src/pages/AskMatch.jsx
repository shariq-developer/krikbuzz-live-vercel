
import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Send, Bot, User, Sparkles } from "lucide-react";
import API from "../services/api";

const suggestions = [
  "Who is the top scorer?",
  "How many wickets have fallen?",
  "What is the current run rate?",
  "Give me a complete match summary.",
  "How many total players are in the match?",
  "Which team is playing better?",
];

function AskMatch() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "bot",
      text: "Hello! I'm your AI cricket assistant. Ask me anything about this match!",
    },
  ]);

  const messagesContainerRef = useRef(null);

  // Scroll only the messages panel, not the entire page
  useEffect(() => {
    const container = messagesContainerRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, loading]);

  const handleSend = async (e, selectedQuestion) => {
    e?.preventDefault();

    const text = (selectedQuestion || question).trim();

    if (!text || loading) return;

    setMessages((previous) => [
      ...previous,
      {
        id: Date.now(),
        type: "user",
        text,
      },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await API.post("/matches/demo/ask", {
        question: text,
      });

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          type: "bot",
          text: response.data.answer || "I couldn't generate an answer.",
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 2,
          type: "bot",
          text:
            error.response?.data?.message ||
            "Sorry, I couldn't connect to the match assistant. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="askmatch-page">
      <header className="askmatch-header">
        <Link to="/" className="back-home">
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="askmatch-brand">
          <span>KRIK</span>BUZZ <small>LIVE</small>
        </div>
      </header>

      <main className="askmatch-container">
        <div className="askmatch-heading">
          <span className="askmatch-tag">
            <Sparkles size={15} /> AI MATCH ASSISTANT
          </span>
          <h1>Ask the Match</h1>
          <p>Your personal AI assistant for everything happening in the match.</p>
        </div>

        <section className="askmatch-match-card">
          <span className="askmatch-live">
            <span></span> LIVE MATCH
          </span>
          <h2>India <small>vs</small> Australia</h2>
          <p>Ask questions about the live demo match.</p>
        </section>

        <section className="askmatch-chat-card">
          <div className="askmatch-chat-header">
            <div className="askmatch-bot-icon">
              <Bot size={21} />
            </div>
            <div>
              <h2>Krikbuzz AI</h2>
              <p>Cricket Match Assistant</p>
            </div>
            <span className="askmatch-demo-label">MATCH DATA CONNECTED</span>
          </div>

          <div
            className="askmatch-messages"
            aria-live="polite"
            ref={messagesContainerRef}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`askmatch-message ${
                  msg.type === "user" ? "user-message" : ""
                }`}
              >
                <div className="askmatch-message-icon">
                  {msg.type === "bot" ? <Bot size={17} /> : <User size={17} />}
                </div>

                <div className="askmatch-message-content">
                  <strong>{msg.type === "bot" ? "Krikbuzz AI" : "You"}</strong>
                  <p>{msg.text}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="askmatch-message">
                <div className="askmatch-message-icon">
                  <Bot size={17} />
                </div>
                <div className="askmatch-message-content">
                  <strong>Krikbuzz AI</strong>
                  <p>Analyzing live match data...</p>
                </div>
              </div>
            )}
          </div>

          <div className="askmatch-suggestions">
            <p>Try asking</p>
            <div>
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSend(null, item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <form className="askmatch-input" onSubmit={handleSend}>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask something about the match..."
              maxLength={300}
              aria-label="Ask a question about the match"
            />

            <button
              type="submit"
              disabled={!question.trim() || loading}
              aria-label="Send question"
            >
              <Send size={18} />
            </button>
          </form>
        </section>

        <p className="askmatch-footer">
          Powered by AI. Built for cricket fans.
        </p>
      </main>
    </div>
  );
}

export default AskMatch;
