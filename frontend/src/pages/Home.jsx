
import Navbar from "../components/Navbar";
import ScoreCard from "../components/ScoreCard";
import Commentary from "../components/Commentary";
import { Sparkles, Trophy, MessageCircle, Target, Users, Bot } from "lucide-react";
import { Link } from "react-router-dom";

function Home() {
  return (
    <>
      <Navbar />

      <main className="page-container">
        <section className="hero">
          <div>
            <span className="hero-tag">
              <Sparkles size={14} /> CRICKET MEETS ARTIFICIAL INTELLIGENCE
            </span>
            <h1>
              Feel every ball.<br />
              <span>Understand every moment.</span>
            </h1>
            <p>Your live cricket companion, powered by AI.</p>
          </div>
        </section>

        <ScoreCard />

        <div className="dashboard-grid">
          <Commentary />

          <aside className="side-panel">
            <Link to="/predictions" className="feature-link">
              <section className="panel feature-panel">
                <Target size={22} />
                <h3>Predict the Next Over</h3>
                <p>Make your prediction and earn points with every correct call.</p>
                <span className="coming-soon">EXPLORE NOW →</span>
              </section>
            </Link>

            <Link to="/leaderboard" className="feature-link">
              <section className="panel feature-panel">
                <Trophy size={22} />
                <h3>Fan Leaderboard</h3>
                <p>Compete with other fans and climb the rankings.</p>
                <span className="coming-soon">EXPLORE NOW →</span>
              </section>
            </Link>

            <Link to="/ask-match" className="feature-link">
              <section className="panel feature-panel">
                <Bot size={22} />
                <h3>Ask the Match</h3>
                <p>Ask questions about the match and get AI-powered answers.</p>
                <span className="coming-soon">EXPLORE NOW →</span>
              </section>
            </Link>

            <Link to="/chat" className="feature-link">
              <section className="panel feature-panel">
                <MessageCircle size={22} />
                <h3>Live Fan Chat</h3>
                <p>Connect with cricket fans and share your match reactions.</p>
                <span className="coming-soon">EXPLORE NOW →</span>
              </section>
            </Link>
          </aside>
        </div>

        {/* <footer className="footer">
          <p ></p>
        </footer> */}
      </main>
    </>
  );
}

export default Home;
