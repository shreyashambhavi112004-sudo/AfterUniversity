import { useState, useEffect } from "react";
import { apiFetch, ApiError } from "../../api/client";
import type { PendingEmployersResponse, PendingJobsResponse, JobImportTriggerResponse } from "../../api/types";
import "./AdminDashboard.css";

type Tab = "pending-employers" | "pending-jobs" | "import";

function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("pending-employers");

  const [employers, setEmployers] = useState<PendingEmployersResponse["employers"]>([]);
  const [jobs, setJobs] = useState<PendingJobsResponse["jobs"]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [, setError] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "pending-employers") {
        const data = await apiFetch<PendingEmployersResponse>("/jobs/admin/pending-employers");
        setEmployers(data.employers);
      } else if (tab === "pending-jobs") {
        const data = await apiFetch<PendingJobsResponse>("/jobs/admin/pending");
        setJobs(data.jobs);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [tab]);

  const setMsg = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(""), 4000);
  };

  const handleEmployerStatus = async (employerId: string, status: "approved" | "rejected") => {
    setIsActionLoading(true);
    setActionError("");
    try {
      await apiFetch<{ message: string }>(
        `/jobs/admin/employers/${employerId}`,
        { method: "PUT", body: { status } }
      );
      setMsg(`Employer ${status} successfully.`);
      setEmployers((prev) => prev.filter((e) => e._id !== employerId));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update employer.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleJobModeration = async (jobId: string, moderationStatus: "approved" | "rejected") => {
    setIsActionLoading(true);
    setActionError("");
    try {
      await apiFetch<{ message: string }>(
        `/jobs/admin/${jobId}`,
        { method: "PUT", body: { moderationStatus } }
      );
      setMsg(`Job ${moderationStatus} successfully.`);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update job.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleTriggerImport = async () => {
    if (!window.confirm("Trigger a job import from the configured sources?")) return;
    setIsActionLoading(true);
    setActionError("");
    try {
      const data = await apiFetch<JobImportTriggerResponse>("/job-import/trigger", {
        method: "POST",
      });
      setMsg(data.message);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Import failed.");
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard__header">
        <div>
          <h1 className="admin-dashboard__title">Admin dashboard</h1>
          <p className="admin-dashboard__welcome">Manage pending employers, jobs and imports.</p>
        </div>
      </header>

      {actionError && (
        <div className="dashboard-error" role="alert">
          <p>{actionError}</p>
        </div>
      )}

      {actionSuccess && (
        <div className="dashboard-success" role="status">
          <p>{actionSuccess}</p>
        </div>
      )}

      <nav className="admin-tabs">
        <button
          className={`tab-btn ${tab === "pending-employers" ? "active" : ""}`}
          onClick={() => setTab("pending-employers")}
        >
          Pending employers
        </button>
        <button
          className={`tab-btn ${tab === "pending-jobs" ? "active" : ""}`}
          onClick={() => setTab("pending-jobs")}
        >
          Pending jobs
        </button>
        <button
          className={`tab-btn ${tab === "import" ? "active" : ""}`}
          onClick={() => setTab("import")}
        >
          Job import
        </button>
      </nav>

      <section className="admin-content">
        {loading && (
          <p className="dashboard-loading">Loading...</p>
        )}

        {tab === "pending-employers" && (
          <div className="admin-section">
            <h2>Pending employers</h2>
            {employers.length === 0 && !loading && (
              <p className="dashboard-empty">No employers are waiting for approval.</p>
            )}
            {employers.map((emp) => (
              <div key={emp._id} className="pending-row">
                <div className="pending-row-info">
                  <h3>{emp.name}</h3>
                  <span className="status-badge status-pending">Pending</span>
                </div>
                <div className="pending-row-actions">
                  <button
                    className="approve-btn"
                    onClick={() => handleEmployerStatus(emp._id, "approved")}
                    disabled={isActionLoading}
                  >
                    Approve
                  </button>
                  <button
                    className="reject-btn"
                    onClick={() => handleEmployerStatus(emp._id, "rejected")}
                    disabled={isActionLoading}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "pending-jobs" && (
          <div className="admin-section">
            <h2>Pending jobs</h2>
            {jobs.length === 0 && !loading && (
              <p className="dashboard-empty">No jobs are waiting for moderation.</p>
            )}
            {jobs.map((job) => (
              <div key={job._id} className="pending-row">
                <div className="pending-row-info">
                  <h3>{job.title}</h3>
                  <p>{job.company}</p>
                  <p className="job-desc">{job.description}</p>
                  <span className="status-badge status-pending">Pending</span>
                </div>
                <div className="pending-row-actions">
                  <button
                    className="approve-btn"
                    onClick={() => handleJobModeration(job._id, "approved")}
                    disabled={isActionLoading}
                  >
                    Approve
                  </button>
                  <button
                    className="reject-btn"
                    onClick={() => handleJobModeration(job._id, "rejected")}
                    disabled={isActionLoading}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "import" && (
          <div className="admin-section">
            <h2>Trigger job import</h2>
            <p>
              Import available job listings from the configured sources. This is a placeholder
              integration that adds a small set of sample jobs.
            </p>
            <button
              className="primary-btn"
              onClick={handleTriggerImport}
              disabled={isActionLoading}
            >
              {isActionLoading ? "Importing..." : "Trigger job import"}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
