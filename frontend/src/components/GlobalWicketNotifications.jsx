import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BellRing, X } from "lucide-react";
import API from "../services/api";

const MATCH_ID = "demo";

function GlobalWicketNotifications() {

  const [alerts, setAlerts] = useState([]);
  const lastSeqRef = useRef(0);
  const notifiedWicketsRef = useRef(new Set());
  const timersRef = useRef([]);
  const ballsInitializedRef = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    let socket;
    let reconnectTimer;

    const showNotification = (ball) => {
      if (!ball?.isWicket || notifiedWicketsRef.current.has(ball.seq)) {
        return;
      }

      notifiedWicketsRef.current.add(ball.seq);

      const alert = {
        id: ball.seq,
        batsman: ball.dismissedBatsman || ball.batsman,
        bowler: ball.bowler,
        innings: ball.innings,
        over: ball.over,
        ballNumber: ball.ballNumber,
        wicketType: ball.wicketType || "Wicket",
      };

      setAlerts((previous) => [...previous, alert]);

      const timer = setTimeout(() => {
        setAlerts((previous) =>
          previous.filter((item) => item.id !== alert.id)
        );
      }, 6000);

      timersRef.current.push(timer);
    };

    const connectSocket = () => {
      if (!active) return;

      const wsBase = API.defaults.baseURL
        .replace(/^http/, "ws")
        .replace(/\/api\/?$/, "");

      socket = new WebSocket(
        `${wsBase}/ws?matchId=${MATCH_ID}&since=${lastSeqRef.current}`
      );

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "ball" && data.ball) {
            const ball = data.ball;

            if (ballsInitializedRef.current) {
              showNotification(ball);
            }

            lastSeqRef.current = Math.max(
              lastSeqRef.current,
              ball.seq
            );
          }
        } catch (error) {
          console.error("Global wicket notification error:", error);
        }
      };

      socket.onclose = () => {
        if (!active) return;

        reconnectTimer = setTimeout(connectSocket, 2000);
      };

      socket.onerror = () => socket.close();
    };

    const initialize = async () => {
      try {
        const response = await API.get(
          `/matches/${MATCH_ID}/latest-balls`
        );

        if (!active) return;

        const recentBalls = response.data.balls || [];

        lastSeqRef.current = recentBalls.reduce(
          (max, ball) => Math.max(max, ball.seq),
          0
        );

        ballsInitializedRef.current = true;
      } catch (error) {
        console.error("Unable to initialize wicket notifications:", error);
      }

      if (active) connectSocket();
    };

    initialize();

    return () => {
      active = false;
      clearTimeout(reconnectTimer);
      timersRef.current.forEach(clearTimeout);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, []);

  const dismissAlert = (id) => {
    setAlerts((previous) =>
      previous.filter((alert) => alert.id !== id)
    );
  };

  return (
    <div className="global-wicket-alerts" aria-live="polite">
      {alerts.map((alert) => (
        <div
            className="global-wicket-alert"
            key={alert.id}
            role="button"
            tabIndex={0}
            onClick={() =>
                navigate("/match/demo", {
                state: { wicket: alert },
                })
            }
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                navigate("/match/demo", {
                    state: { wicket: alert },
                });
                }
            }}
            style={{ cursor: "pointer" }}
            >
          <div className="global-wicket-icon">
            <BellRing size={23} />
          </div>

          <div className="global-wicket-content">
            <strong>WICKET ALERT!</strong>
            <h3>{alert.batsman} is OUT!</h3>
            <p>Bowler: {alert.bowler}</p>
            <small>
              Innings {alert.innings} · Over {alert.over}.{alert.ballNumber}
              {" · "}{alert.wicketType}
            </small>
          </div>

         <button
            onClick={(event) => {
                event.stopPropagation();
                dismissAlert(alert.id);
            }}
            aria-label="Dismiss notification"
            className="global-wicket-close"
            >
            <X size={18} />
            </button>
        </div>
      ))}
    </div>
  );
}

export default GlobalWicketNotifications;
