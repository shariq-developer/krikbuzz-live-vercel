
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  UserCircle,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const { user, logout, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const goToLiveScores = () => {
    setMenuOpen(false);

    if (location.pathname === "/") {
      document.getElementById("live")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      navigate("/#live");
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <Link to="/" className="brand" onClick={closeMenu}>
        <span className="brand-icon">K</span>
        <span>
          KRIK<span className="brand-green">BUZZ</span>
        </span>
        <small>LIVE</small>
      </Link>

      <nav className="nav-links">
        <Link to="/" onClick={closeMenu}>Home</Link>

        <button onClick={goToLiveScores} className="nav-link-btn">
          Live Scores
        </button>

        <Link to="/predictions" onClick={closeMenu}>Predictions</Link>
        <Link to="/leaderboard" onClick={closeMenu}>Leaderboard</Link>

        {user?.role === "ADMIN" && (
          <Link to="/admin" onClick={closeMenu}>
            Admin Dashboard
          </Link>
        )}
      </nav>


      <div className="nav-actions">
        {!loading && (
          user ? (
            <Link to="/profile" className="user-welcome">
              <UserCircle size={19} />
              <span>{user.name || user.email}</span>
            </Link>
          ) : (
            <Link to="/login" className="login-btn">
              <UserCircle size={17} />
              Login
            </Link>
          )
        )}

        <button
          className="icon-btn mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {menuOpen && (
        <div className="nav-dropdown">
          {user && (
            <div className="menu-user">
              <UserCircle size={22} />
              <span>{user.name || user.email}</span>
            </div>
          )}

          <Link to="/" onClick={closeMenu}>Home</Link>

          <button onClick={goToLiveScores} className="menu-link">
            Live Scores
          </button>

          <Link to="/predictions" onClick={closeMenu}>Predictions</Link>
          <Link to="/leaderboard" onClick={closeMenu}>Leaderboard</Link>
          <Link to="/commentary" onClick={closeMenu }>Commentary</Link>
          <Link to="/chat" onClick={closeMenu}>Fan Chat</Link>
          <Link to="/ask-match" onClick={closeMenu}>Ask Match</Link>

          {user?.role === "ADMIN" && (
            <Link to="/admin" onClick={closeMenu}>Admin Dashboard</Link>
          )}

          {user && (
            <>
              <Link to="/profile" onClick={closeMenu}>My Profile</Link>

              <button onClick={handleLogout} className="menu-logout">
                <LogOut size={17} />
                Logout
              </button>
            </>
          )}

          {!user && !loading && (
            <Link to="/login" onClick={closeMenu}>Login / Signup</Link>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;
