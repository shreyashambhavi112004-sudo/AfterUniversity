
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, dashboardPathFor } from "../../context/AuthContext";
import "./LoginPage.css";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const universityEmail = email.trim().toLowerCase();

    if (!universityEmail || !password) {
      setError("Please enter your university email and password.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(universityEmail, password);

      if (result.ok) {
        const path = dashboardPathFor(result.role);
        navigate(path, { replace: true });
        return;
      }

      if (
        result.status === 403 &&
        (result.universityEmailVerified === false ||
          result.personalEmailVerified === false)
      ) {
        setError(
          "Please verify both your university and personal email addresses before logging in."
        );
        // Prefill the verify page with the emails from the login attempt.
        const uni = email.trim().toLowerCase();
        navigate(`/verify?uni=${encodeURIComponent(uni)}&personal=`, { replace: false });
      } else {
        setError(result.message || "Login failed. Please try again.");
      }
    } catch (err) {
      console.error("Login request failed:", err);
      setError(
        "Unable to connect to the server. Please check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-container">
        <header className="login-header">
          <Link to="/" className="login-logo">
            <span className="login-logo-mark">a/</span>
            <span className="login-logo-name">afterUniversity</span>
          </Link>

          <div className="login-heading">
            <p className="login-eyebrow">YOUR NEXT CHAPTER</p>
            <h1>Welcome back.</h1>
            <p className="login-subtitle">
              Sign in to continue your journey after university.
            </p>
          </div>
        </header>

        <form className="login-form" onSubmit={handleLogin}>
          {error && (
            <div className="login-alert" role="alert">
              <span className="login-alert-icon" aria-hidden="true">
                !
              </span>
              <p>{error}</p>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">University email</label>

            <input
              id="email"
              name="universityEmail"
              type="email"
              placeholder="you@university.ac.uk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={isLoading}
            />

            <span className="field-hint">
              Use the university email you registered with.
            </span>
          </div>

          <div className="form-group">
            <div className="password-label">
              <label htmlFor="password">Password</label>

              <Link to="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>

            <div className="password-input-wrapper">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={isLoading}
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                disabled={isLoading}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="login-spinner" aria-hidden="true" />
                Signing you in...
              </>
            ) : (
              <>
                Log in
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>

          <p className="login-security-note">
            <span aria-hidden="true">⌑</span>
            Your account is protected by secure authentication.
          </p>
        </form>

        <footer className="login-footer">
          <p>
            New to afterUniversity?{" "}
            <Link to="/register">Create an account</Link>
          </p>

          <p>
            <Link to="/forgot-password">Forgot your password?</Link>
          </p>
        </footer>
      </section>

      <aside className="login-side-panel">
        <div className="side-panel-content">
          <span className="side-panel-label">
            BEYOND THE GRADUATION
          </span>

          <h2>
            Your degree was just the beginning.
          </h2>

          <p>
            Discover opportunities, build connections, and shape
            the future you want.
          </p>

          <div className="side-panel-decoration" aria-hidden="true">
            <span className="decoration-circle circle-one" />
            <span className="decoration-circle circle-two" />
            <span className="decoration-circle circle-three" />
            <span className="decoration-center">a/</span>
          </div>
        </div>

        <p className="side-panel-footer">
          Made for everything that comes next.
        </p>
      </aside>
    </main>
  );
}

export default LoginPage;