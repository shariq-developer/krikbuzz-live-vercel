
import ResetPassword from "./pages/ResetPassword";
import ForgotPassword from "./pages/ForgotPassword";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminDashboard from "./pages/AdminDashboard";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Match from "./pages/Match";
import Commentary from "./components/Commentary";
import Predictions from "./pages/Predictions";
import Leaderboard from "./pages/Leaderboard";
import FanChat from "./pages/FanChat";
import AskMatch from "./pages/AskMatch";
import Profile from "./pages/Profile";

import GlobalWicketNotifications from "./components/GlobalWicketNotifications";

import Footer from "./components/Footer";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <GlobalWicketNotifications />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/match/:id" element={<Match />} />
        <Route path="/predictions" element={<Predictions />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/commentary" element={<Commentary />} />
        <Route path="/chat" element={<FanChat />} />
        <Route path="/ask-match" element={<AskMatch />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly={true}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
      <Footer/>
    </BrowserRouter>
  );
}

export default App;
