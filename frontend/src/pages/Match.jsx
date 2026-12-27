import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Radio,
  Trophy,
  RefreshCw
} from "lucide-react";
import API from "../services/api";

function Match() {
  const [scorecard, setScorecard] = useState(null);
  const [innings, setInnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();
  const [highlightWicket, setHighlightWicket] = useState(null);

  const wicket = location.state?.wicket || null;

  const fetchScorecard = async () => {
    try {
      const response = await API.get("/matches/demo/scorecard");
      const result = response.data;

      setScorecard(result);

      setInnings((current) => {
        const latest = result.inningsScores?.at(-1);
        return current && result.inningsScores?.some(
          (item) => item.innings === current
        ) ? current : latest?.innings || 1;
      });

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load scorecard."
      );
    } finally {
      setLoading(false);
    }
  };

      useEffect(() => {
      if (!wicket) return;

      setHighlightWicket(wicket);
      setInnings(wicket.innings);

      const timer = setTimeout(() => {
        setHighlightWicket(null);
      }, 7000);

      return () => clearTimeout(timer);
    }, [wicket]);

  useEffect(() => {
    fetchScorecard();

    const interval = setInterval(fetchScorecard, 3000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="match-page"><main className="match-container">Loading scorecard...</main></div>;
  }

  if (error && !scorecard) {
    return (
      <div className="match-page">
        <main className="match-container">
          <p>{error}</p>
          <button onClick={fetchScorecard}>Try Again</button>
        </main>
      </div>
    );
  }

  if (!scorecard?.inningsScores?.length) {
    return <div className="match-page"><main className="match-container">No scorecard available yet.</main></div>;
  }

  const match = scorecard.match;
  const inningsList = scorecard.inningsScores;
  const data = inningsList.find((item) => item.innings === innings);

  const latestIndia = [...inningsList].reverse().find(
    (item) => item.team === match.teamA
  );

  const latestAustralia = [...inningsList].reverse().find(
    (item) => item.team === match.teamB
  );

  const current = inningsList[inningsList.length - 1];

  const formatOvers = (overs) => {
    const value = Number(overs || 0);
    return value.toFixed(1);
  };

  return (
    <div className="match-page">
      <header className="match-navbar">
        <Link to="/" className="match-back">
          <ArrowLeft size={18} /> Back to Dashboard
        </Link>

        <Link to="/" className="brand">
          <span className="brand-icon">K</span>
          KRIK<span className="brand-green">BUZZ</span>
          <small>LIVE</small>
        </Link>
      </header>

      <main className="match-container">
        <div className="match-page-heading">
          <div>
            <span className="eyebrow">MATCH CENTRE / SCORECARD</span>
            <h1>{match.teamA} vs {match.teamB}</h1>
            <p>International T20 · Live Demo Match</p>
          </div>

          <span className="live-pill">
            <Radio size={14} /> LIVE
          </span>
        </div>

        <section className="match-detail-banner">
          <div className="detail-top">
            <span>DEMO MATCH</span>
            <span>
              <MapPin size={14} /> {match.venue || "Demo Cricket Stadium"}
            </span>
          </div>

          <div className="detail-teams">
            <div className="detail-team">
              <div className="team-logo india">{match.teamAShort}</div>
              <h2>{match.teamA}</h2>
              <strong>{latestIndia?.score || "Yet to bat"}</strong>
              <span>
                {latestIndia ? `${latestIndia.overs} Overs` : ""}
              </span>
            </div>

            <div className="detail-vs">
              <span>VS</span>
              <small>INNINGS {current.innings}</small>
            </div>

            <div className="detail-team">
              <div className="team-logo australia">{match.teamBShort}</div>
              <h2>{match.teamB}</h2>
              <strong>{latestAustralia?.score || "Yet to bat"}</strong>
              <span>
                {latestAustralia ? `${latestAustralia.overs} Overs` : ""}
              </span>
            </div>
          </div>

          <div className="match-live-message">
            <Radio size={15} />
            {current.team} batting · {current.score} ({current.overs} overs)
          </div>
        </section>

        <section className="scorecard-section">
          <div className="scorecard-heading">
            <div>
              <span className="eyebrow">DETAILED SCORE</span>
              <h2>Full Scorecard</h2>
            </div>

            <RefreshCw size={17} />
          </div>

          <div className="innings-switch">
            {inningsList.map((item) => (
              <button
                key={item.innings}
                className={innings === item.innings ? "active" : ""}
                onClick={() => setInnings(item.innings)}
              >
                {item.innings} {item.short}
              </button>
            ))}
          </div>

          <div className="innings-summary">
            <div>
              <div className="innings-team-name">
                <span className={data.team === match.teamA ? "india-dot" : "australia-dot"} />
                {data.team} Innings {data.innings}
              </div>
              <span className="innings-subtitle">Batting scorecard</span>
            </div>

            <div className="innings-total">
              <strong>{data.score}</strong>
              <span>({data.overs} Overs)</span>
            </div>
          </div>

          <div className="table-scroll">
            <table className="score-table">
              <thead>
                <tr>
                  <th>Batter</th>
                  <th>R</th>
                  <th>B</th>
                  <th>4s</th>
                  <th>6s</th>
                  <th>SR</th>
                </tr>
              </thead>

              <tbody>
                {data.batting.map((player, index) => (
                 <tr
                      key={`${player.name}-${index}`}
                      className={
                        highlightWicket &&
                        player.name === highlightWicket.batsman
                          ? "wicket-highlight-row"
                          : ""
                      }
                    >
                    <td>
                      <strong>{player.name}</strong>
                      <small>{player.dismissal}</small>
                    </td>
                    <td className="number-cell">{player.runs}</td>
                    <td>{player.balls}</td>
                    <td>{player.fours}</td>
                    <td>{player.sixes}</td>
                    <td>{player.sr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="extras-row">
            <span>Extras</span>
            <strong>{data.extras}</strong>
          </div>

          <div className="total-row">
            <strong>Total</strong>
            <strong>{data.score}</strong>
          </div>

          <div className="scorecard-note">
            <span>Fall of Wickets</span>

            {data.fallOfWickets?.length ? (
              <div className="table-scroll">
                <table className="score-table">
                  <thead>
                    <tr>
                      <th>Score</th>
                      <th>Wicket</th>
                      <th>Batter</th>
                      <th>Over</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.fallOfWickets.map((wicket, index) => (
                      <tr
                          key={index}
                          className={
                            highlightWicket &&
                            wicket.batsman === highlightWicket.batsman &&
                            Number(wicket.over) ===
                              Number(`${highlightWicket.over}.${highlightWicket.ballNumber}`)
                              ? "wicket-highlight-row"
                              : ""
                          }
                        >
                        <td>{wicket.score}</td>
                        <td>{wicket.wicket}</td>
                        <td>{wicket.batsman}</td>
                        <td>{wicket.over}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No wickets have fallen yet.</p>
            )}
          </div>
        </section>

        <section className="scorecard-section bowling-section">
          <div className="scorecard-heading">
            <div>
              <span className="eyebrow">BOWLING FIGURES</span>
              <h2>
                {data.team === match.teamA ? match.teamB : match.teamA} Bowling
              </h2>
            </div>
          </div>

          <div className="table-scroll">
            <table className="score-table bowling-table">
              <thead>
                <tr>
                  <th>Bowler</th>
                  <th>O</th>
                  <th>R</th>
                  <th>W</th>
                  <th>ECON</th>
                </tr>
              </thead>

              <tbody>
                {data.bowling.map((player, index) => (
                  <tr key={`${player.name}-${index}`}>
                    <td><strong>{player.name}</strong></td>
                    <td>{player.overs}</td>
                    <td>{player.runs}</td>
                    <td className="number-cell">{player.wickets}</td>
                    <td>{player.economy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="match-page-footer">
          <Trophy size={16} />
          <span>Krikbuzz Live · Every ball tells a story.</span>
        </div>
      </main>
    </div>
  );
}

export default Match;
