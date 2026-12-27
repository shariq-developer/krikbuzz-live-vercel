
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  UserCircle,
  Mail,
  ShieldCheck,
  CalendarDays,
  ArrowLeft,
  Pencil,
  Save,
  X,
  LockKeyhole,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Profile() {
  const navigate = useNavigate();
  const { user, loading, updateProfile, changePassword, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // Password change state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);



  if (loading) {
    return <div className="profile-loading">Loading profile...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const startEditing = () => {
    setName(user.name);
    setEmail(user.email);
    setError("");
    setSuccess("");
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim()) {
      setError("Name and email are required");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updateProfile(name.trim(), email.trim());

      setIsEditing(false);
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update profile"
      );
    } finally {
      setSaving(false);
    }
  };

  // Password change handlers
  const handlePasswordChange = async (e) => {
  e.preventDefault();

  setPasswordError("");
  setPasswordSuccess("");

  if (newPassword.length < 8) {
    setPasswordError("New password must be at least 8 characters");
    return;
  }

  if (newPassword !== confirmPassword) {
    setPasswordError("New passwords do not match");
    return;
  }

  try {
    setPasswordSaving(true);

    await changePassword(currentPassword, newPassword);

    setPasswordSuccess("Password changed successfully!");

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswordForm(false);
  } catch (err) {
    setPasswordError(
      err.response?.data?.message || "Failed to change password"
    );
  } finally {
    setPasswordSaving(false);
  }
 };

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Not available";

  return (
    <main className="profile-page">
      <Link to="/" className="auth-back">
        <ArrowLeft size={17} /> Back to home
      </Link>

      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            <UserCircle size={48} />
          </div>

          <div>
            <h1>{user.name}</h1>
            <p>Your Krikbuzz account</p>
          </div>
        </div>

        <div className="profile-details">
          <h2>Personal Information</h2>

          {success && <p className="profile-success">{success}</p>}

          {!isEditing ? (
            <>
              <div className="profile-detail">
                <Mail size={20} />
                <div>
                  <span>Email Address</span>
                  <strong>{user.email}</strong>
                </div>
              </div>

              <div className="profile-detail">
                <UserCircle size={20} />
                <div>
                  <span>User ID</span>
                  <strong>{user.id}</strong>
                </div>
              </div>

              <div className="profile-detail">
                <ShieldCheck size={20} />
                <div>
                  <span>Account Role</span>
                  <strong>{user.role}</strong>
                </div>
              </div>

              <div className="profile-detail">
                <CalendarDays size={20} />
                <div>
                  <span>Member Since</span>
                  <strong>{memberSince}</strong>
                </div>
              </div>

              <button
                className="profile-edit-btn"
                onClick={startEditing}
              >
                <Pencil size={17} /> Edit Profile
              </button>
            </>
          ) : (
            <form className="profile-edit-form" onSubmit={handleSave}>
              {error && <p className="profile-error">{error}</p>}

              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
              />

              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
              />

              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="profile-edit-btn"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  className="profile-cancel-btn"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  <X size={17} /> Cancel
                </button>
              </div>
            </form>
          )}
        </div>

     <div className="profile-actions">
  <h2>Manage Account</h2>

  {passwordSuccess && (
    <p className="profile-success">{passwordSuccess}</p>
  )}

  {!showPasswordForm ? (
    <button
      className="profile-edit-btn"
      onClick={() => {
        setPasswordError("");
        setPasswordSuccess("");
        setShowPasswordForm(true);
      }}
    >
      <LockKeyhole size={17} />
      Change Password
    </button>
  ) : (
    <form
      className="profile-edit-form"
      onSubmit={handlePasswordChange}
    >
      {passwordError && (
        <p className="profile-error">{passwordError}</p>
      )}

      <label>Current Password</label>
      <input
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        placeholder="Enter current password"
        required
      />

      <label>New Password</label>
      <input
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="Minimum 8 characters"
        minLength={8}
        required
      />

      <label>Confirm New Password</label>
      <input
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="Confirm new password"
        required
      />

      <div className="profile-form-actions">
        <button
          type="submit"
          className="profile-edit-btn"
          disabled={passwordSaving}
        >
          <Save size={17} />
          {passwordSaving ? "Updating..." : "Update Password"}
        </button>

        <button
          type="button"
          className="profile-cancel-btn"
          onClick={() => {
            setShowPasswordForm(false);
            setPasswordError("");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
          }}
          disabled={passwordSaving}
        >
          <X size={17} /> Cancel
        </button>
{/*  */}

      </div>
    </form>

  )}
  </div>
       <button
          className="profile-logout-btn"
          onClick={handleLogout}
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </main>
  );
}

export default Profile;
