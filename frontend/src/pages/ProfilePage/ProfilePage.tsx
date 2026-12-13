import { useState, useEffect, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiFetch, ApiError } from "../../api/client";
import type { AuthUser } from "../../api/client";
import "./ProfilePage.css";

type ChangeEmailStep = "idle" | "requested" | "verified";

function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<AuthUser | null>(user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [changeStep, setChangeStep] = useState<ChangeEmailStep>("idle");
  const [newEmail, setNewEmail] = useState("");
  const [changeCode, setChangeCode] = useState("");
  const [isLoadingAction, setIsLoadingAction] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchProfile = async () => {
      try {
        const data = await apiFetch<{ user: AuthUser }>("/auth/me", { method: "GET" });
        if (!cancelled) {
          setProfile(data.user);
          setUserInContext(data.user);
        }
      } catch {
        // If not authenticated, keep current user (may have been lost)
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const setUserInContext = (u: AuthUser) => {
    // AuthContext is read-only here; just keep local state in sync.
    if (user?.id !== u.id) {
      // profile state handles display; no need to mutate AuthContext.
    }
  };

  if (loading) {
    return (
      <main className="profile-page">
        <section className="profile-card">
          <p>Loading profile...</p>
        </section>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="profile-page">
        <section className="profile-card">
          <p>You are not signed in.</p>
          <button className="auth-button" onClick={() => navigate("/login", { replace: true })}>
            Go to login
          </button>
        </section>
      </main>
    );
  }

  const handleRequestChange = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!newEmail.trim()) {
      setError("Enter a personal email.");
      return;
    }
    setIsLoadingAction(true);
    try {
      await apiFetch<{ message: string }>("/auth/change-personal-email", {
        method: "POST",
        body: { personalEmail: newEmail.trim().toLowerCase() },
      });
      setSuccess("Verification code sent to your new personal email.");
      setChangeStep("requested");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not request email change.");
    } finally {
      setIsLoadingAction(false);
    }
  };

  const handleVerifyChange = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!changeCode || changeCode.length !== 6 || !/^\d{6}$/.test(changeCode)) {
      setError("Enter the 6-digit code.");
      return;
    }
    setIsLoadingAction(true);
    try {
      const data = await apiFetch<{ message: string; user?: AuthUser }>(
        "/auth/verify-personal-email-change",
        { method: "POST", body: { code: changeCode } }
      );
      setSuccess(data.message);
      setChangeStep("verified");
      if (data.user) {
        setProfile(data.user);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not verify email change.");
    } finally {
      setIsLoadingAction(false);
    }
  };

  return (
    <main className="profile-page">
      <section className="profile-card">
        <header className="profile-header">
          <h1>Your profile</h1>
          <button className="logout-btn" onClick={logout}>
            Log out
          </button>
        </header>

        {error && <div className="profile-error" role="alert">{error}</div>}
        {success && <div className="profile-success" role="status">{success}</div>}

        <section className="profile-section">
          <h2>Account details</h2>
          <dl className="profile-details">
            <div>
              <dt>Name</dt>
              <dd>{profile.name}</dd>
            </div>
            <div>
              <dt>University email</dt>
              <dd>{profile.universityEmail}</dd>
            </div>
            <div>
              <dt>Personal email</dt>
              <dd>{profile.personalEmail}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{profile.role}</dd>
            </div>
            <div>
              <dt>University email verified</dt>
              <dd>{profile.universityEmailVerified ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt>Personal email verified</dt>
              <dd>{profile.personalEmailVerified ? "Yes" : "No"}</dd>
            </div>
          </dl>
        </section>

        <section className="profile-section">
          <h2>Change personal email</h2>

          {changeStep === "idle" && (
            <form onSubmit={handleRequestChange} className="profile-form">
              <div className="form-group">
                <label htmlFor="newEmail">New personal email</label>
                <input
                  id="newEmail"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  disabled={isLoadingAction}
                  autoComplete="email"
                  required
                />
              </div>
              <button type="submit" className="auth-button" disabled={isLoadingAction}>
                {isLoadingAction ? "Sending..." : "Request change"}
              </button>
            </form>
          )}

          {changeStep === "requested" && (
            <form onSubmit={handleVerifyChange} className="profile-form">
              <p className="form-sub-note">
                A verification code was sent to{" "}
                <strong>{newEmail.trim().toLowerCase()}</strong>
              </p>
              <div className="form-group">
                <label htmlFor="changeCode">Verification code</label>
                <input
                  id="changeCode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={changeCode}
                  onChange={(e) =>
                    setChangeCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  disabled={isLoadingAction}
                  autoComplete="one-time-code"
                  required
                />
              </div>
              <button type="submit" className="auth-button" disabled={isLoadingAction}>
                {isLoadingAction ? "Verifying..." : "Verify and update"}
              </button>
              <p className="form-back">
                <button
                  type="button"
                  className="back-link"
                  onClick={() => {
                    setChangeStep("idle");
                    setError("");
                    setSuccess("");
                  }}
                  disabled={isLoadingAction}
                >
                  Cancel
                </button>
              </p>
            </form>
          )}

          {changeStep === "verified" && (
            <p className="profile-done">
              Your personal email has been updated.
            </p>
          )}
        </section>
      </section>
    </main>
  );
}

export default ProfilePage;
