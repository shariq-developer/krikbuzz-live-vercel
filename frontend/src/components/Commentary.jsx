
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Radio, Sparkles } from "lucide-react";
import API from "../services/api";

const MATCH_ID = "demo";

function Commentary() {
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  const lastSeqRef = useRef(0);
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    let socket;
    let reconnectTimer;

    const addBall = (ball) => {
      if (!ball || !Number.isInteger(ball.seq)) return;

      setBalls((previous) => {
        const existing = previous.findIndex(
          (item) => item.seq === ball.seq
        );

        if (existing !== -1) {
          const updated = [...previous];
          updated[existing] = { ...updated[existing], ...ball };
          return updated;
        }

        return [...previous, ball]
          .sort((a, b) => a.seq - b.seq)
          .slice(-20);
      });

      lastSeqRef.current = Math.max(
        lastSeqRef.current,
        ball.seq
      );
    };

    const loadRecentBalls = async () => {
      try {
        const response = await API.get(`/matches/${MATCH_ID}/latest-balls`);

        if (!active) return;

        const recentBalls = (response.data.balls || []).slice(-20);

        setBalls(recentBalls);

        lastSeqRef.current = recentBalls.length
          ? recentBalls[recentBalls.length - 1].seq
          : 0;

        setError("");
      } catch (err) {
        setError("Unable to load live commentary.");
      } finally {
        if (active) setLoading(false);
      }
    };

    const connectSocket = () => {
      if (!active) return;

      const wsBase = API.defaults.baseURL
        .replace(/^http/, "ws")
        .replace(/\/api\/?$/, "");

      socket = new WebSocket(
        `${wsBase}/ws?matchId=${MATCH_ID}&since=${lastSeqRef.current}`
      );

     socket.onopen = () => {
        if (active) setConnected(false);
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "connected") {
            if (active) setConnected(true);
          }

          if (data.type === "error") {
            if (active) {
              setConnected(false);
              setError(data.message);
            }
          }

          if (data.type === "ball") {
            addBall(data.ball);
          }

          if (data.type === "commentary") {
            setBalls((previous) =>
              previous.map((ball) =>
                ball.seq === data.seq
                  ? { ...ball, commentary: data.commentary }
                  : ball
              )
            );
          }
        } catch (err) {
          console.error("Commentary socket error:", err);
        }
      };

      socket.onclose = () => {
        if (!active) return;

        setConnected(false);

        reconnectTimer = setTimeout(connectSocket, 2000);
      };

      socket.onerror = () => socket.close();
    };

    const start = async () => {
      await loadRecentBalls();

      if (active) connectSocket();
    };

    start();

    return () => {
      active = false;
      clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [balls]);

  return (
    <section className="panel commentary-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">BALL BY BALL</span>
          <h2>AI Live Commentary</h2>
        </div>

        <span className="live-text">
          <Radio size={14} />
          {connected ? "LIVE" : "CONNECTING"}
        </span>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading live commentary...</p>
        </div>
      ) : error ? (
        <div className="empty-state">
          <MessageCircle size={25} />
          <p>{error}</p>
        </div>
      ) : balls.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <MessageCircle size={25} />
          </div>
          <h3>Waiting for the action!</h3>
          <p>New ball updates will appear here.</p>
        </div>
      ) : (
        <div className="commentary-feed" ref={containerRef}>
          {[...balls].reverse().map((ball) => (
            <article className="commentary-ball" key={ball.seq}>
              <div className="commentary-ball-top">
                <span>
                  {ball.innings}.{ball.over}.{ball.ballNumber}
                </span>

                <strong className={ball.isWicket ? "wicket-text" : ""}>
                  {ball.isWicket
                    ? "WICKET"
                    : ball.totalRuns === 6
                      ? "SIX!"
                      : ball.totalRuns === 4
                        ? "FOUR!"
                        : `${ball.totalRuns} RUN${ball.totalRuns === 1 ? "" : "S"}`}
                </strong>
              </div>

              <p className="commentary-players">
                {ball.batsman} vs {ball.bowler}
              </p>

              {ball.commentary ? (
                <p className="ai-commentary">
                  <Sparkles size={14} />
                  {ball.commentary}
                </p>
              ) : (
                <p className="commentary-pending">
                  AI commentary is generating...
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default Commentary;
