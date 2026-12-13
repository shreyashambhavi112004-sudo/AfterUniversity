import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { apiFetch, ApiError } from "../../api/client";
import type { MyApplicationsResponse, ApplicationWithJob } from "../../api/types";
import "./StudentDashboard.css";

function StudentDashboard() {
  const { user, logout } = useAuth();

  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [withdrawError, setWithdrawError] = useState("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchApps = async () => {
      try {
        const data = await apiFetch<MyApplicationsResponse>("/jobs/my-applications");
        if (!cancelled) setApplications(data.applications);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load applications.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchApps();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleWithdraw = async (appId: string) => {
    if (!window.confirm("Withdraw this application?")) return;
    setIsWithdrawing(true);
    setWithdrawError("");
    try {
      await apiFetch<{ message: string }>(`/jobs/applications/${appId}/withdraw`, {
        method: "PUT",
      });
      setApplications((prev) =>
        prev.map((a) => (a._id === appId ? { ...a, status: "withdrawn" as const } : a))
      );
    } catch (err) {
      setWithdrawError(err instanceof ApiError ? err.message : "Could not withdraw.");
    } finally {
      setIsWithdrawing(false);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      applied: "Applied",
      shortlisted: "Shortlisted",
      rejected: "Rejected",
      withdrawn: "Withdrawn",
    };
    return map[status] ?? status;
  };

  const canWithdraw = (status: string) => status !== "withdrawn" && status !== "rejected";

  return (
    <main className="student-dashboard">
      <header className="student-dashboard__header">
        <div>
          <h1 className="student-dashboard__title">Student dashboard</h1>
          {user ? (
            <p className="student-dashboard__welcome">Welcome back, {user.name}.</p>
          ) : null}
        </div>
        <button className="logout-btn" onClick={logout}>
          Log out
        </button>
      </header>

      <section className="dashboard-section">
        <h2>My applications</h2>

        {loading && applications.length === 0 && (
          <p className="dashboard-loading">Loading applications...</p>
        )}

        {error && applications.length === 0 && (
          <div className="dashboard-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        {!loading && applications.length === 0 && !error && (
          <p className="dashboard-empty">You haven't applied to any jobs yet.</p>
        )}

        {applications.length > 0 && (
          <div className="apps-table-wrapper">
            <table className="apps-table">
              <thead>
                <tr>
                  <th>Job</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Applied</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <a href={`/jobs/${app.job._id}`} className="app-link">
                        {app.job.title}
                      </a>
                    </td>
                    <td>{app.job.company}</td>
                    <td>
                      <span className={`status-badge status-${app.status}`}>
                        {statusBadge(app.status)}
                      </span>
                    </td>
                    <td>
                      {app.appliedAt
                        ? new Date(app.appliedAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      {canWithdraw(app.status) && (
                        <button
                          className="withdraw-btn"
                          onClick={() => handleWithdraw(app._id)}
                          disabled={isWithdrawing}
                        >
                          {isWithdrawing ? "Withdrawing..." : "Withdraw"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {withdrawError && (
          <div className="dashboard-error" role="alert">
            <p>{withdrawError}</p>
          </div>
        )}
      </section>
    </main>
  );
}

export default StudentDashboard;
