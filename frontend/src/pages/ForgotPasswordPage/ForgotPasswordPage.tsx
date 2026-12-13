import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch, ApiError } from "../../api/client";
import "./ForgotPasswordPage.css";

type Step = "email" | "code";

function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("email");
  const [personalEmail, setPersonalEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleEmail = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!personalEmail.trim()) {
      setError("Enter your personal email.");
      return;
    }
    setIsLoading(true);
    try {
      await apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: { personalEmail: personalEmail.trim().toLowerCase() },
      });
      setSuccess(
        "If a verified account exists for that email, a reset code has been sent."
      );
      setStep("code");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not process password reset."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!code || code.length !== 6 || !/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code.");
      return;
    }
    if (!newPassword || newPassword.length < 8 || newPassword.length > 72) {
      setError("Password must be between 8 and 72 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setIsLoading(true);
    try {
      await apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: {
          personalEmail: personalEmail.trim().toLowerCase(),
          code,
          newPassword,
        },
      });
      setSuccess("Password reset successfully. Please log in again.");
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not reset password."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <header className="auth-header">
          <Link to="/" className="auth-logo">
            <span className="auth-logo-mark">a/</span>
            <span className="auth-logo-name">afterUniversity</span>
          </Link>
          <h1>Forgot password</h1>
          <p>
            {step === "email"
              ? "Enter your personal email to receive a reset code."
              : "Enter the code and choose a new password."}
          </p>
        </header>

        <form className="auth-form" onSubmit={step === "email" ? handleEmail : handleReset}>
          {success && (
            <div className="auth-success" role="status">
              <p>{success}</p>
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              <p>{error}</p>
            </div>
          )}

          {step === "code" && (
            <p className="form-sub-note">
              A reset code was sent to{" "}
              <strong>{personalEmail.trim().toLowerCase()}</strong>
            </p>
          )}

          {step === "email" && (
            <>
              <div className="form-group">
                <label htmlFor="personalEmail">Personal email</label>
                <input
                  id="personalEmail"
                  type="email"
                  value={personalEmail}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  disabled={isLoading}
                  autoComplete="email"
                  required
                />
              </div>
              <button type="submit" className="auth-button" disabled={isLoading}>
                {isLoading ? "Sending..." : "Send reset code"}
              </button>
            </>
          )}

          {step === "code" && (
            <>
              <div className="form-group">
                <label htmlFor="code">Reset code</label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  disabled={isLoading}
                  autoComplete="one-time-code"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="newPassword">New password</label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="new-password"
                  required
                />
                <span className="field-hint">8 to 72 characters</span>
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm new password</label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLoading}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button type="submit" className="auth-button" disabled={isLoading}>
                {isLoading ? "Resetting..." : "Reset password"}
              </button>

              <p className="form-back">
                <button
                  type="button"
                  className="back-link"
                  onClick={() => {
                    setStep("email");
                    setError("");
                    setSuccess("");
                  }}
                  disabled={isLoading}
                >
                  Enter a different email
                </button>
              </p>
            </>
          )}
        </form>

        <footer className="auth-footer">
          <p>
            Remember your password?{" "}
            <Link to="/login">Log in</Link>
          </p>
        </footer>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;
