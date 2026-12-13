import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiFetch } from "../../api/client";
import "./RegisterPage.css";

function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [universityEmail, setUniversityEmail] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [universityName, setUniversityName] = useState("");
  const [course, setCourse] = useState("");
  const [graduationDate, setGraduationDate] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validate = (): string | null => {
    if (!name.trim()) return "Enter your name.";
    const uni = universityEmail.trim().toLowerCase();
    const per = personalEmail.trim().toLowerCase();
    if (!uni.endsWith(".ac.uk")) return "University email must end in .ac.uk.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(per)) return "Enter a valid personal email.";
    if (uni === per) return "University and personal emails must be different.";
    if (!password) return "Enter a password.";
    if (password.length < 8) return "Password must be at least 8 characters.";
    if (password !== confirmPassword) return "Passwords do not match.";
    return null;
  };

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiFetch<{ message: string; userId?: string }>(
        "/auth/register",
        {
          method: "POST",
          body: {
            name: name.trim(),
            universityEmail: universityEmail.trim().toLowerCase(),
            personalEmail: personalEmail.trim().toLowerCase(),
            password,
            universityName: universityName.trim() || undefined,
            course: course.trim() || undefined,
            graduationDate: graduationDate || undefined,
          },
        }
      );
      setSuccess(data.message);
      if (data.userId) {
        const uni = universityEmail.trim().toLowerCase();
        const per = personalEmail.trim().toLowerCase();
        navigate(`/verify?uni=${encodeURIComponent(uni)}&personal=${encodeURIComponent(per)}`);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Registration failed. Please try again.";
      setError(message);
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
          <h1>Create your account</h1>
          <p>Join afterUniversity as a student.</p>
        </header>

        <form className="auth-form" onSubmit={handleRegister}>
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

          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="universityEmail">University email</label>
            <input
              id="universityEmail"
              type="email"
              value={universityEmail}
              onChange={(e) => setUniversityEmail(e.target.value)}
              disabled={isLoading}
              autoComplete="username"
              required
            />
            <span className="field-hint">Must end in .ac.uk</span>
          </div>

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

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              autoComplete="new-password"
              required
            />
            <span className="field-hint">At least 8 characters</span>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm password</label>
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

          <div className="form-group">
            <label htmlFor="universityName">University name (optional)</label>
            <input
              id="universityName"
              type="text"
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="course">Course (optional)</label>
            <input
              id="course"
              type="text"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="graduationDate">Graduation date (optional)</label>
            <input
              id="graduationDate"
              type="date"
              value={graduationDate}
              onChange={(e) => setGraduationDate(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <button type="submit" className="auth-button" disabled={isLoading}>
            {isLoading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <footer className="auth-footer">
          <p>
            Already have an account?{" "}
            <Link to="/login">Log in</Link>
          </p>
        </footer>
      </section>
    </main>
  );
}

export default RegisterPage;
