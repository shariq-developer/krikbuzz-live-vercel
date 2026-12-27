
import { Link } from "react-router-dom";

function Footer() {
  return (

    <footer className="site-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            KRIK<span>BUZZ</span>
            <small>LIVE</small>
          </Link>
          <p>
            Your ultimate destination for live cricket, AI insights and fan
            engagement.
          </p>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/predictions">Predictions</Link>
          <Link to="/leaderboard">Leaderboard</Link>
          <Link to="/ask-match">Ask Match</Link>
        </div>

        <div className="footer-developer">
          <h3>Designed & Developed by</h3>
          <h2>Mohd Shariq</h2>

          <div className="footer-socials">
            <a href="https://github.com/shariq-developer" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="https://www.linkedin.com/in/shariq-tech/" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href="mailto:mohdshariq1879@gmail.com" aria-label="Email">
              Email
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 Krikbuzz Live. All rights reserved.</p>
        <span>Made with passion for cricket.</span>
      </div>
    </footer>
  );
}

export default Footer;
