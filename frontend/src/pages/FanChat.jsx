import { useState, useEffect, useRef } from "react";

import { Link } from "react-router-dom";
import { ArrowLeft, Send, Radio, Users } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const MATCH_ID = "demo";

// Add messages without duplicates
const mergeMessages = (previous, incoming) => {
  const combined = [...previous, ...incoming];
  const unique = new Map();

  // Use message ID as the key to ensure uniqueness


  combined.forEach((msg) => {
    unique.set(msg.id, msg);
  });

  return Array.from(unique.values()).sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime()
  );
};

function FanChat() {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [chatConnected, setChatConnected] = useState(false);

  const messagesContainerRef = useRef(null);

  useEffect(() => {
    const container = messagesContainerRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  // Fetch recent messages from database
  useEffect(() => {
    let active = true;

    const fetchMessages = async () => {
      try {
        const response = await API.get(
          `/matches/${MATCH_ID}/chat`
        );

        if (active) {
          setMessages((previous) =>
            mergeMessages(
              previous,
              response.data.messages || []
            )
          );
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load chat messages."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMessages();

    return () => {
      active = false;
    };
  }, []);

  // Connect to live chat using WebSocket
  useEffect(() => {
    let active = true;
    let socket;
    let reconnectTimer;

    const connectChat = () => {
      if (!active) return;

      const wsBase = API.defaults.baseURL
        .replace(/^http/, "ws")
        .replace(/\/api\/?$/, "");

      const wsUrl =
        `${wsBase}/ws?matchId=${MATCH_ID}&channel=chat&since=0`;

      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        console.log("Chat WebSocket connection opened");
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "connected") {
            setChatConnected(true);
          }

          if (data.type === "chat" && data.message) {
            setMessages((previous) =>
              mergeMessages(previous, [data.message])
            );
          }

          if (data.type === "error") {
            console.error("Chat WebSocket:", data.message);
          }
        } catch (err) {
          console.error("Invalid WebSocket message:", err);
        }
      };

      socket.onclose = () => {
        if (!active) return;

        setChatConnected(false);

        reconnectTimer = setTimeout(() => {
          connectChat();
        }, 2000);
      };

      socket.onerror = (err) => {
        console.error("Chat WebSocket error:", err);
        socket.close();
      };
    };

    connectChat();

    return () => {
      active = false;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }

      setChatConnected(false);
    };
  }, []);

  // Send message to backend
  const handleSend = async (e) => {
    e.preventDefault();

    const text = message.trim();

    if (!text || sending) return;

    try {
      setSending(true);
      setError("");

      const response = await API.post(
        `/matches/${MATCH_ID}/chat`,
        { text }
      );

      setMessages((previous) =>
        mergeMessages(previous, [
          response.data.chatMessage
        ])
      );

      setMessage("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to send message. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fanchat-page">
      <header className="fanchat-header">
        <Link to="/" className="back-home">
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="fanchat-brand">
          <span>KRIK</span>BUZZ <small>LIVE</small>
        </div>
      </header>

      <main className="fanchat-container">
        <div className="fanchat-heading">
          <span className="fanchat-tag">
            <Users size={15} /> FAN COMMUNITY
          </span>

          <h1>Live Fan Chat</h1>
          <p>Share your thoughts. Enjoy the match together.</p>
        </div>

        <section className="fanchat-match-info">
          <div>
            <span className="fanchat-live-dot"></span>
            LIVE MATCH
          </div>

          <h2>
            India <span>vs</span> Australia
          </h2>

          <p >Match Discussion</p>
        </section>

        <section className="fanchat-card">
          <div className="fanchat-card-header">
            <div>
              <h2>Match Discussion</h2>
              <p>Chat with cricket fans</p>
            </div>

            <span className="fanchat-online">
              <Radio size={14} />
              {chatConnected ? "Connected to Chat" : "Connecting..."}
            </span>
          </div>

            <div
              className="fanchat-messages"
              aria-live="polite"
              ref={messagesContainerRef}
            >
            {loading ? (
              <p>Loading messages...</p>
            ) : messages.length === 0 ? (
              <p>No messages yet. Start the conversation!</p>
            ) : (
              messages.map((msg) => {
                const senderId = msg.userId || msg.user?.id;
                const own = senderId === user?.id;
                const senderName =
                  msg.user?.name || msg.name || "Fan";

                return (
                  <div
                    key={msg.id}
                    className={`fanchat-message ${
                      own ? "own-message" : ""
                    }`}
                  >
                    <div className="fanchat-avatar">
                      {senderName.charAt(0).toUpperCase()}
                    </div>

                    <div className="fanchat-message-content">
                      <div className="fanchat-message-meta">
                        <strong>
                          {own ? "You" : senderName}
                        </strong>

                        <span>{formatTime(msg.createdAt)}</span>
                      </div>

                      <p>{msg.text}</p>
                    </div>
                  </div>
                );
              })
            )}

          </div>

          {error && (
            <p className="fanchat-guideline" role="alert">
              {error}
            </p>
          )}

          <form className="fanchat-input-area" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Share your thoughts..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={300}
              aria-label="Write a chat message"
              disabled={sending}
            />

            <button
              type="submit"
              disabled={!message.trim() || sending}
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="fanchat-guideline">
            Keep the conversation respectful. Maximum 300 characters.
          </p>
        </section>

        <p className="fanchat-footer">
          One match. Millions of emotions. One cricket community.
        </p>
      </main>
    </div>
  );
}

export default FanChat;
