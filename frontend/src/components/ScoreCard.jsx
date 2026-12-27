
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Radio, MapPin, Clock3 } from "lucide-react";
import API from "../services/api";

const MATCH_ID = "demo";

function ScoreCard() {
  const [match, setMatch] = useState(null);
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchSummary = async () => {
      try {
        const response = await API.get(`/matches/${MATCH_ID}/summary`);

        if (!active) return;

        setMatch(response.data.match);
        setScore(response.data.score);
        setError("");
      } catch (err) {
        if (active) {
          setError("Unable to load match score.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchSummary();

    const interval = setInterval(fetchSummary, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const inningsScores = score?.inningsScores || [];

  // Find the latest completed/current innings for each team
  const indiaInnings = inningsScores
    .filter((item) => item.innings % 2 === 1)
    .at(-1);

  const australiaInnings = inningsScores
    .filter((item) => item.innings % 2 === 0)
    .at(-1);

  // Current batting team
  const isIndiaBatting = score?.innings % 2 === 1;

  const indiaScore = isIndiaBatting ? score : indiaInnings;
  const australiaScore = !isIndiaBatting ? score : australiaInnings;

  const formatScore = (teamScore) => {
    if (!teamScore) return "Yet to bat";

    return `${teamScore.runs}/${teamScore.wickets}`;
  };

  const formatOvers = (teamScore) => {
    if (!teamScore) return "--";

    return `${teamScore.overs} Overs`;
  };

  return (
    <section className="score-card" id="live">
      <div className="match-top">
        <div>
          <span className="match-category">
            INTERNATIONAL • T20
          </span>

          <h2>
            {match
              ? `${match.teamA} vs ${match.teamB}`
              : "India vs Australia"}
          </h2>

          <p className="match-venue">
            <MapPin size={14} />
            {match?.venue || "Venue not available"}
          </p>
        </div>

        <span className="live-pill">
          <Radio size={14} /> LIVE
        </span>
      </div>

      {error ? (
        <div className="match-status">
          <Clock3 size={15} />
          {error}
        </div>
      ) : (
        <>
          <div className="teams-score">
            <div className="team">
              <div className="team-logo india">
                {match?.teamAShort || "IND"}
              </div>

              <h3>{match?.teamA || "India"}</h3>

              <strong>
                {loading ? "Loading..." : formatScore(indiaScore)}
              </strong>

              <span>{formatOvers(indiaScore)}</span>

              {isIndiaBatting && (
                <small>Currently Batting</small>
              )}
            </div>

            <div className="versus">
              <span>VS</span>
              <small>
                {score
                  ? `Innings ${score.innings}`
                  : "Loading"}
              </small>
            </div>

            <div className="team">
              <div className="team-logo australia">
                {match?.teamBShort || "AUS"}
              </div>

              <h3>{match?.teamB || "Australia"}</h3>

              <strong>
                {loading ? "Loading..." : formatScore(australiaScore)}
              </strong>

              <span>{formatOvers(australiaScore)}</span>

              {!isIndiaBatting && (
                <small>Currently Batting</small>
              )}
            </div>
          </div>

          <div className="match-status">
            <Clock3 size={15} />
            {loading
              ? "Loading match..."
              : `${score?.battingTeam || "Match"} batting · Live updates every 3 seconds`}
          </div>

          <div className="score-stats">
            <div>
              <span>Run Rate</span>
              <strong>
                {score
                  ? Number(score.runRate).toFixed(2)
                  : "0.00"}
              </strong>
            </div>

            <div>
              <span>Innings</span>
              <strong>{score?.innings || "--"}</strong>
            </div>

            <div>
              <span>Legal Balls</span>
              <strong>{score?.legalBalls ?? "--"}</strong>
            </div>
          </div>
        </>
      )}

      <Link to="/match/demo" className="view-scorecard">
        View Full Scorecard →
      </Link>
    </section>
  );
}

export default ScoreCard;
