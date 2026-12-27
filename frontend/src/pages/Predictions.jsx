
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Target,
  Clock,
  CheckCircle2,
} from "lucide-react";
import API from "../services/api";

function Predictions() {
  const [selectedBucket, setSelectedBucket] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [match, setMatch] = useState(null);
  const [currentBall, setCurrentBall] = useState(null);

  const options = [
    { value: "0-5", label: "0–5 Runs", description: "Low scoring over" },
    { value: "6-10", label: "6–10 Runs", description: "Moderate scoring over" },
    { value: "11+", label: "11+ Runs", description: "High scoring over" },
  ];

  useEffect(() => {
    const fetchMatchData = async () => {
      try {
         setError("");

        const matchResponse = await API.get("/matches");
        const demoMatch = matchResponse.data.matches.find(
          (item) => item.id === "demo"
        );

        if (!demoMatch) {
          throw new Error("Demo match not found");
        }

        setMatch(demoMatch);

        const ballsResponse = await API.get("/matches/demo/balls");

        const balls = ballsResponse.data.balls;

        if (balls.length > 0) {
          const latest = balls[balls.length - 1];
          setCurrentBall(latest);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load match data"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMatchData();

    const interval = setInterval(fetchMatchData, 3000);

    return () => clearInterval(interval);
  }, []);

  const nextInnings = currentBall ? currentBall.innings : 1;
  const nextOver = currentBall ? currentBall.over + 1 : 1;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedBucket || !match) return;

    try {
      setSubmitting(true);
      setError("");

      await API.post(`/matches/${match.id}/predictions`, {
        innings: nextInnings,
        over: nextOver,
        bucket: selectedBucket,
      });

      setSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit prediction. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="prediction-page">Loading live match...</div>;
  }

  if (error && !match) {
    return <div className="prediction-page">{error}</div>;
  }

  return (
    <div className="prediction-page">
      <header className="prediction-header">
        <Link to="/" className="back-home">
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="prediction-brand">
          <span>KRIK</span>BUZZ
          <small>LIVE</small>
        </div>
      </header>

      <main className="prediction-container">
        <div className="prediction-heading">
          <span className="prediction-tag">
            <Target size={15} /> FAN PREDICTIONS
          </span>

          <h1>Predict the Next Over</h1>
          <p>Make your prediction and prove your cricket knowledge.</p>
        </div>

        <section className="prediction-match-card">
          <div className="prediction-live">
            <span className="live-dot"></span>
            LIVE MATCH
          </div>

          <h2>
            {match?.teamA || "Team A"}{" "}
            <span>vs</span>{" "}
            {match?.teamB || "Team B"}
          </h2>

          <div className="prediction-over-info">
            <Clock size={15} />
            <span>Next over prediction</span>
            <strong>Over {nextOver}</strong>
          </div>
        </section>

        <section className="prediction-form-card">
          <div className="prediction-form-heading">
            <div>
              <h2>Your Prediction</h2>
              <p>How many runs will be scored in the next over?</p>
            </div>
            <Target size={25} />
          </div>

          {error && <p className="prediction-error">{error}</p>}

          {submitted ? (
            <div className="prediction-success">
              <CheckCircle2 size={45} />
              <h3>Prediction Submitted!</h3>
              <p>
                Your prediction: <strong>{selectedBucket} runs</strong>
              </p>
              <span>Good luck! Let's see if you get it right.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="prediction-options">
                {options.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    className={`prediction-option ${
                      selectedBucket === option.value ? "selected" : ""
                    }`}
                    onClick={() => setSelectedBucket(option.value)}
                    disabled={submitting}
                  >
                    <span className="option-radio">
                      {selectedBucket === option.value && "✓"}
                    </span>

                    <strong>{option.label}</strong>
                    <small>{option.description}</small>
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="submit-prediction"
                disabled={!selectedBucket || submitting}
              >
                {submitting ? "Submitting..." : "Submit Prediction"}
              </button>

              <p className="prediction-note">
                Predictions will lock when the over starts.
              </p>
            </form>
          )}
        </section>

        <div className="prediction-footer">
          <p>Think you know cricket? Make every over count.</p>
        </div>
      </main>
    </div>
  );
}

export default Predictions;
