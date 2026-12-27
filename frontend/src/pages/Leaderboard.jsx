
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Trophy, Medal, Target } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

function Leaderboard() {
  const { user } = useAuth();

  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = async () => {
    try {
      const response = await API.get("/matches/demo/leaderboard");

      setPlayers(response.data.leaderboard || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load leaderboard"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    const interval = setInterval(fetchLeaderboard, 5000);

    return () => clearInterval(interval);
  }, []);

  const topPoints = players.length > 0 ? players[0].points : 0;

  // Find the logged-in user using AuthContext
  const currentUser = players.find(
    (player) => player.userId === user?.id
  );

  return (
    <div className="leaderboard-page">
      <header className="leaderboard-header">
        <Link to="/" className="back-home">
          <ArrowLeft size={18} /> Back to Home
        </Link>

        <div className="leaderboard-brand">
          <span>KRIK</span>BUZZ <small>LIVE</small>
        </div>
      </header>

      <main className="leaderboard-container">
        <div className="leaderboard-heading">
          <span className="leaderboard-tag">
            <Trophy size={15} /> FAN CHAMPIONS
          </span>

          <h1>Leaderboard</h1>
          <p>Compete with fans and prove your cricket knowledge.</p>
        </div>

        <section className="leaderboard-stats">
          <div>
            <Trophy />
            <strong>{topPoints.toLocaleString()}</strong>
            <span>Top Points</span>
          </div>

          <div>
            <Target />
            <strong>{players.length}</strong>
            <span>Registered Fans</span>
          </div>

          <div>
            <Medal />
            <strong>{players.length > 0 ? "#1" : "—"}</strong>
            <span>Top Rank</span>
          </div>
        </section>

        <section className="leaderboard-table-card">
          <div className="leaderboard-table-heading">
            <div>
              <h2>Overall Rankings</h2>
              <p>Live player rankings</p>
            </div>

            <span className="leaderboard-live-label">
              LIVE RANKINGS
            </span>
          </div>

          {loading ? (
            <p>Loading leaderboard...</p>
          ) : error ? (
            <p className="leaderboard-error">{error}</p>
          ) : players.length === 0 ? (
            <p>No registered fans yet.</p>
          ) : (
            <div className="leaderboard-table-wrap">
              <table className="leaderboard-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Player</th>
                    <th>Points</th>
                  </tr>
                </thead>

                <tbody>
                  {players.map((player) => (
                    <tr
                      key={player.userId}
                      className={
                        player.userId === user?.id
                          ? "current-player"
                          : ""
                      }
                    >
                      <td>
                        <span className="player-rank">
                          {player.rank <= 3
                            ? ["🥇", "🥈", "🥉"][player.rank - 1]
                            : `#${player.rank}`}
                        </span>
                      </td>

                      <td className="player-name">
                        {player.name}
                        {player.userId === user?.id && (
                          <small> (You)</small>
                        )}
                      </td>

                      <td className="player-points">
                        {player.points.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {currentUser && (
          <section className="your-ranking-card">
            <div>
              <span>Your Current Position</span>
              <h2>
                #{currentUser.rank} <small>Keep going!</small>
              </h2>
            </div>

            <div className="your-ranking-points">
              <strong>{currentUser.points}</strong>
              <span>Total Points</span>
            </div>
          </section>
        )}

        <p className="leaderboard-footer">
          Every prediction counts. Keep playing and climb the rankings!
        </p>
      </main>
    </div>
  );
}

export default Leaderboard;
