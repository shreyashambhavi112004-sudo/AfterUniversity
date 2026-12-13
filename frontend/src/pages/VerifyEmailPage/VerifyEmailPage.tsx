import { useState, useEffect, type FormEvent } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { apiFetch } from "../../api/client";
import "./VerifyEmailPage.css";

function VerifyEmailPage() {
  const [searchParams] = useSearchParams();

  const uniEmail = searchParams.get("uni") ?? "";
  const personalEmail = searchParams.get("personal") ?? "";

  const [uniCode, setUniCode] = useState("");
  const [personalCode, setPersonalCode] = useState("");
  const [uniVerified, setUniVerified] = useState(false);
  const [personalVerified, setPersonalVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (uniVerified && personalVerified) {
      setMessage("Both emails verified. You can now log in.");
    }
  }, [uniVerified, personalVerified]);

  const submitVerify = async (
    emailType: "university" | "personal",
    email: string,
    code: string
  ): Promise<void> => {
    if (!email || !code) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<{
        message: string;
        universityEmailVerified: boolean;
        personalEmailVerified: boolean;
      }>("/auth/verify", {
        method: "POST",
        body: { emailType, email, code },
      });
      setUniVerified(data.universityEmailVerified);
      setPersonalVerified(data.personalEmailVerified);
    } catch (err) {
      setError((err instanceof Error ? err.message : "Verification failed") ?? "");
    } finally {
      setLoading(false);
    }
  };

  const resend = async (
    emailType: "university" | "personal",
    email: string
  ): Promise<void> => {
    if (!email) return;
    setLoading(true);
    setError("");
    try {
      await apiFetch<{ message: string }>("/auth/resend-verification", {
        method: "POST",
        body: { emailType, email },
      });
      setMessage(`A new code has been sent to ${email}.`);
    } catch (err) {
      setError((err instanceof Error ? err.message : "Could not resend code") ?? "");
    } finally {
      setLoading(false);
    }
  };

  const handleUniVerify = (e: FormEvent) => {
    e.preventDefault();
    submitVerify("university", uniEmail, uniCode);
  };

  const handlePersonalVerify = (e: FormEvent) => {
    e.preventDefault();
    submitVerify("personal", personalEmail, personalCode);
  };

  const handleUniResend = (e: FormEvent) => {
    e.preventDefault();
    resend("university", uniEmail);
  };

  const handlePersonalResend = (e: FormEvent) => {
    e.preventDefault();
    resend("personal", personalEmail);
  };

  return (
    <main className="verify-page">
      <section className="verify-card">
        <header className="verify-header">
          <Link to="/" className="verify-logo">
            <span className="verify-logo-mark">a/</span>
            <span className="verify-logo-name">afterUniversity</span>
          </Link>
          <h1>Verify your emails</h1>
          <p>Enter the 6-digit codes sent to your email addresses.</p>
        </header>

        {message && (
          <div className="verify-message" role="status">
            <p>{message}</p>
          </div>
        )}

        {error && (
          <div className="verify-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        <div className="verify-grid">
          {/* University email */}
          <section className="verify-section">
            <p className="verify-email-label">University email</p>
            <p className="verify-email-value">{uniEmail || "—"}</p>

            <form onSubmit={handleUniVerify} className="code-form">
              <div className="code-input-row">
                <input
                  className="code-input"
                  inputMode="numeric"
                  maxLength={6}
                  value={uniCode}
                  onChange={(e) => setUniCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  disabled={uniVerified || loading}
                  aria-label="University verification code"
                />
                <button
                  type="submit"
                  className="verify-btn"
                  disabled={!uniCode || uniVerified || loading}
                >
                  {uniVerified ? "✓ Verified" : "Verify"}
                </button>
              </div>
              {!uniVerified && (
                <button type="button" className="resend-btn" onClick={handleUniResend} disabled={loading}>
                  Resend code
                </button>
              )}
            </form>
            {uniVerified && <span className="verified-tick">University email verified</span>}
          </section>

          {/* Personal email */}
          <section className="verify-section">
            <p className="verify-email-label">Personal email</p>
            <p className="verify-email-value">{personalEmail || "—"}</p>

            <form onSubmit={handlePersonalVerify} className="code-form">
              <div className="code-input-row">
                <input
                  className="code-input"
                  inputMode="numeric"
                  maxLength={6}
                  value={personalCode}
                  onChange={(e) => setPersonalCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  disabled={personalVerified || loading}
                  aria-label="Personal verification code"
                />
                <button
                  type="submit"
                  className="verify-btn"
                  disabled={!personalCode || personalVerified || loading}
                >
                  {personalVerified ? "✓ Verified" : "Verify"}
                </button>
              </div>
              {!personalVerified && (
                <button type="button" className="resend-btn" onClick={handlePersonalResend} disabled={loading}>
                  Resend code
                </button>
              )}
            </form>
            {personalVerified && <span className="verified-tick">Personal email verified</span>}
          </section>
        </div>

        {(uniVerified && personalVerified) && (
          <div className="verify-done">
            <p>Go to login</p>
            <Link to="/login" className="verify-link">
              Log in
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}

export default VerifyEmailPage;
