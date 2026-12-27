
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Play,
  Pause,
  Square,
  ArrowLeft,
  ShieldCheck,
  Activity,
  Radio
} from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./AdminDashboard.css";

function AdminDashboard() {
  const { user } = useAuth();

  const [status, setStatus] = useState("Unknown");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const controlSimulator = async (action) => {
    try {
      setLoading(true);
      setMessage("");

      const response = await API.post(`/matches/demo/${action}`);

      setStatus(response.data.status);
      setMessage(response.data.message);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to control simulator."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-container">

        <Link to="/" className="admin-back">
          <ArrowLeft size={18} />
          Back to Website
        </Link>

        <header className="admin-header">
          <div className="admin-heading">
            <div className="admin-icon">
              <ShieldCheck size={28} />
            </div>

            <div>
              <span className="admin-label">KRIKBUZZ LIVE</span>
              <h1>Admin Dashboard</h1>
              <p>Welcome back, {user?.name || "Administrator"}</p>
            </div>
          </div>

          <span className="admin-role">ADMIN</span>
        </header>

        <section className="admin-welcome">
          <div>
            <span className="admin-label">CONTROL CENTRE</span>
            <h2>Match Management</h2>
            <p>Monitor and control your live cricket experience.</p>
          </div>

          <Activity size={42} />
        </section>

        <section className="simulator-card">

          <div className="simulator-top">
            <div className="simulator-title">
              <div className="simulator-icon">
                <Radio size={23} />
              </div>

              <div>
                <h2>Demo Match Simulator</h2>
                <p>Automated ball-by-ball match simulation</p>
              </div>
            </div>

            <span className={`simulator-status ${status}`}>
              {status.replace("_", " ")}
            </span>
          </div>

          <div className="simulator-info">
            <div>
              <span>Match ID</span>
              <strong>demo</strong>
            </div>

            <div>
              <span>Delivery Interval</span>
              <strong>3 Seconds</strong>
            </div>

            <div>
              <span>Control Access</span>
              <strong>Administrator</strong>
            </div>
          </div>

          <div className="simulator-controls">
            <button
              className="control-btn start-btn"
              onClick={() => controlSimulator("simulate")}
              disabled={loading}
            >
              <Play size={18} />
              Start / Resume
            </button>

            <button
              className="control-btn pause-btn"
              onClick={() => controlSimulator("pause")}
              disabled={loading}
            >
              <Pause size={18} />
              Pause
            </button>

            <button
              className="control-btn stop-btn"
              onClick={() => controlSimulator("stop")}
              disabled={loading}
            >
              <Square size={18} />
              Stop
            </button>
          </div>

          {loading && <p className="admin-feedback">Processing request...</p>}

          {message && (
            <div className="admin-message" role="status">
              {message}
            </div>
          )}

        </section>

        <footer className="admin-footer">
          Krikbuzz Live · Admin Control Panel · 2026
        </footer>

      </div>
    </div>
  );
}

export default AdminDashboard;
