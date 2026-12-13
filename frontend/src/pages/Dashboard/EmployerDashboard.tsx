import { useState, useEffect, type FormEvent } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiFetch, ApiError } from "../../api/client";
import type {
  MyJobsResponse,
  Job,
  PendingEmployersResponse,
  PendingJobsResponse,
  ApplicantsResponse,
  EmployerStatusResponse,
  JobActionResponse,
} from "../../api/types";
import "./EmployerDashboard.css";

type View =
  | "jobs"
  | "new-job"
  | "edit-job"
  | "applicants"
  | "pending-employers"
  | "pending-jobs";

function EmployerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { id, view } = useParams<{ id?: string; view?: string }>();

  const [myJobs, setMyJobs] = useState<Job[]>([]);
  const [pendingEmployers, setPendingEmployers] = useState<PendingEmployersResponse["employers"]>([]);
  const [pendingJobs, setPendingJobs] = useState<PendingJobsResponse["jobs"]>([]);
  const [applicants, setApplicants] = useState<ApplicantsResponse["applicants"]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Registration approval state
  const [pendingApproval, setPendingApproval] = useState(false);

  const currentView = (view as View) ?? (id ? "applicants" : "jobs");
  const [, setError] = useState("");

  const fetchMyJobs = async () => {
    try {
      const data = await apiFetch<MyJobsResponse>("/jobs/my");
      setMyJobs(data.jobs);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setPendingApproval(true);
      } else {
        setError(err instanceof ApiError ? err.message : "Failed to load jobs.");
      }
    }
  };

  const fetchPendingEmployers = async () => {
    try {
      const data = await apiFetch<PendingEmployersResponse>("/jobs/admin/pending-employers");
      setPendingEmployers(data.employers);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load pending employers.");
    }
  };

  const fetchPendingJobs = async () => {
    try {
      const data = await apiFetch<PendingJobsResponse>("/jobs/admin/pending");
      setPendingJobs(data.jobs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load pending jobs.");
    }
  };

  const fetchApplicants = async (jobId: string) => {
    try {
      const data = await apiFetch<ApplicantsResponse>(`/jobs/${jobId}/applicants`);
      setApplicants(data.applicants);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load applicants.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        if (currentView === "pending-employers") {
          await fetchPendingEmployers();
        } else if (currentView === "pending-jobs") {
          await fetchPendingJobs();
        } else if (currentView === "applicants" && id) {
          await fetchApplicants(id);
        } else {
          await fetchMyJobs();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentView, id]);

  const setMsg = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(""), 4000);
  };

  const updateEmployerStatus = async (
    employerId: string,
    status: "approved" | "rejected"
  ) => {
    setIsActionLoading(true);
    setActionError("");
    try {
      const data = await apiFetch<EmployerStatusResponse>(
        `/jobs/admin/employers/${employerId}`,
        { method: "PUT", body: { status } }
      );
      setMsg(data.message);
      await fetchPendingEmployers();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update employer.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const updateJobModeration = async (
    jobId: string,
    moderationStatus: "approved" | "rejected"
  ) => {
    setIsActionLoading(true);
    setActionError("");
    try {
      const data = await apiFetch<JobActionResponse>(
        `/jobs/admin/${jobId}`,
        { method: "PUT", body: { moderationStatus } }
      );
      setMsg(data.message);
      if (currentView === "pending-jobs") {
        await fetchPendingJobs();
      }
      await fetchMyJobs();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update job.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const deleteJob = async (jobId: string) => {
    if (!window.confirm("Delete this job?")) return;
    setIsActionLoading(true);
    setActionError("");
    try {
      await apiFetch<{ message: string }>(`/jobs/${jobId}`, { method: "DELETE" });
      setMsg("Job deleted.");
      await fetchMyJobs();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not delete job.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const updateApplicationStatus = async (
    applicationId: string,
    status: "applied" | "shortlisted" | "rejected"
  ) => {
    setIsActionLoading(true);
    setActionError("");
    try {
      await apiFetch<{ message: string; application: unknown }>(
        `/jobs/applications/${applicationId}/status`,
        { method: "PUT", body: { status } }
      );
      setMsg(`Application marked as ${status}.`);
      const jobId = id ?? "";
      await fetchApplicants(jobId);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update application.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
    };
    return map[s] ?? s;
  };

  if (loading && myJobs.length === 0 && pendingEmployers.length === 0 && pendingJobs.length === 0) {
    return (
      <main className="employer-dashboard">
        <p className="dashboard-loading">Loading dashboard...</p>
      </main>
    );
  }

  return (
    <main className="employer-dashboard">
      <header className="employer-dashboard__header">
        <div>
          <h1 className="employer-dashboard__title">Employer dashboard</h1>
          {user ? (
            <p className="employer-dashboard__welcome">Welcome back, {user.name}.</p>
          ) : null}
        </div>
        <button className="logout-btn" onClick={logout}>
          Log out
        </button>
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

      {/* Approval banner */}
      {pendingApproval && (
        <div className="approval-banner">
          <p>
            <strong>Your employer account is pending admin approval.</strong> Please
            wait until an admin approves your account before posting jobs.
          </p>
        </div>
      )}

      {/* Tabs */}
      <nav className="dashboard-tabs">
        <Link
          to="/dashboard/employer"
          className={`tab-link ${currentView === "jobs" ? "active" : ""}`}
        >
          My jobs
        </Link>
        {user?.role === "admin" && (
          <>
            <Link
              to="/dashboard/employer?view=pending-employers"
              className={`tab-link ${currentView === "pending-employers" ? "active" : ""}`}
            >
              Pending employers
            </Link>
            <Link
              to="/dashboard/employer?view=pending-jobs"
              className={`tab-link ${currentView === "pending-jobs" ? "active" : ""}`}
            >
              Pending jobs
            </Link>
          </>
        )}
      </nav>

      {/* Content */}
      {currentView === "jobs" && (
        <section className="dashboard-section">
          <div className="section-header">
            <h2>My jobs</h2>
            <Link to="/dashboard/employer/jobs/new" className="primary-btn">
              Post a job
            </Link>
          </div>

          {myJobs.length === 0 && !actionError && (
            <p className="dashboard-empty">You haven't posted any jobs yet.</p>
          )}

          {myJobs.map((job) => (
            <div key={job._id} className="job-row">
              <div className="job-row-main">
                <Link to={`/jobs/${job._id}`} className="job-row-title">
                  {job.title}
                </Link>
                <p className="job-row-company">{job.company}</p>
                <span className={`status-badge status-${job.moderationStatus}`}>
                  {statusBadge(job.moderationStatus)}
                </span>
              </div>
              <div className="job-row-actions">
                <Link
                  to={`/dashboard/employer/jobs/${job._id}/edit`}
                  className="secondary-btn"
                >
                  Edit
                </Link>
                <button
                  className="danger-btn"
                  onClick={() => deleteJob(job._id)}
                  disabled={isActionLoading}
                >
                  Delete
                </button>
                <Link
                  to={`/dashboard/employer/jobs/${job._id}/applicants`}
                  className="secondary-btn"
                >
                  Applicants
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}

      {currentView === "pending-employers" && (
        <section className="dashboard-section">
          <h2>Pending employers</h2>
          {pendingEmployers.length === 0 && (
            <p className="dashboard-empty">No employers are waiting for approval.</p>
          )}
          {pendingEmployers.map((emp) => (
            <div key={emp._id} className="pending-row">
              <div className="pending-row-info">
                <h3>{emp.name}</h3>
                <span className={`status-badge status-${emp.employerStatus}`}>
                  {statusBadge(emp.employerStatus)}
                </span>
              </div>
              <div className="pending-row-actions">
                <button
                  className="approve-btn"
                  onClick={() => updateEmployerStatus(emp._id, "approved")}
                  disabled={isActionLoading}
                >
                  Approve
                </button>
                <button
                  className="reject-btn"
                  onClick={() => updateEmployerStatus(emp._id, "rejected")}
                  disabled={isActionLoading}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {currentView === "pending-jobs" && (
        <section className="dashboard-section">
          <h2>Pending jobs</h2>
          {pendingJobs.length === 0 && (
            <p className="dashboard-empty">No jobs are waiting for moderation.</p>
          )}
          {pendingJobs.map((job) => (
            <div key={job._id} className="pending-row">
              <div className="pending-row-info">
                <h3>{job.title}</h3>
                <p>{job.company}</p>
                <p>{job.description}</p>
                <span className={`status-badge status-${job.moderationStatus}`}>
                  {statusBadge(job.moderationStatus)}
                </span>
              </div>
              <div className="pending-row-actions">
                <button
                  className="approve-btn"
                  onClick={() => updateJobModeration(job._id, "approved")}
                  disabled={isActionLoading}
                >
                  Approve
                </button>
                <button
                  className="reject-btn"
                  onClick={() => updateJobModeration(job._id, "rejected")}
                  disabled={isActionLoading}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {currentView === "applicants" && id && (
        <section className="dashboard-section">
          <Link to="/dashboard/employer" className="back-link">
            ← Back to my jobs
          </Link>
          <h2>Applicants</h2>
          {applicants.length === 0 && (
            <p className="dashboard-empty">No applicants yet.</p>
          )}
          {applicants.map((app) => (
            <div key={app._id} className="applicant-row">
              <div className="applicant-info">
                <h3>{app.student?.name ?? "Unknown"}</h3>
                <p>{app.student?.universityEmail ?? ""}</p>
                <span className={`status-badge status-${app.status}`}>
                  {app.status}
                </span>
                {app.coverNote && (
                  <div className="applicant-cover-note">
                    <p><strong>Cover note:</strong> {app.coverNote}</p>
                  </div>
                )}
                {app.cvUrl && (
                  <p className="applicant-cv">
                    CV: <a href={app.cvUrl} target="_blank" rel="noopener">{app.cvUrl}</a>
                  </p>
                )}
              </div>
              <div className="applicant-actions">
                {app.status === "applied" && (
                  <>
                    <button
                      className="approve-btn"
                      onClick={() => updateApplicationStatus(app._id, "shortlisted")}
                      disabled={isActionLoading}
                    >
                      Shortlist
                    </button>
                    <button
                      className="reject-btn"
                      onClick={() => updateApplicationStatus(app._id, "rejected")}
                      disabled={isActionLoading}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* New job form */}
      {currentView === "new-job" && (
        <NewJobForm
          onBack={() => navigate("/dashboard/employer", { replace: true })}
          onSuccess={() => { navigate("/dashboard/employer", { replace: true }); }}
          isActionLoading={isActionLoading}
          actionError={actionError}
          setActionError={setActionError}
          setMsg={setMsg}
        />
      )}

      {/* Edit job form */}
      {currentView === "edit-job" && id && (
        <EditJobForm
          jobId={id}
          onBack={() => navigate("/dashboard/employer", { replace: true })}
          isActionLoading={isActionLoading}
          actionError={actionError}
          setActionError={setActionError}
          setMsg={setMsg}
        />
      )}
    </main>
  );
}

/* ---------- Shared job form ---------- */

interface JobFormProps {
  initial?: Partial<Job>;
  onBack: () => void;
  onSuccess: () => void;
  isActionLoading: boolean;
  actionError: string;
  setActionError: (msg: string) => void;
  setMsg: (msg: string) => void;
}

function JobForm({ initial, onBack, onSuccess, isActionLoading, actionError, setActionError, setMsg }: JobFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [type, setType] = useState<"internal" | "external">(initial?.type ?? "internal");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [salary, setSalary] = useState(initial?.salary?.toString() ?? "");
  const [skills, setSkills] = useState(initial?.skills?.join(", ") ?? "");
  const [offersSponsorship, setOffersSponsorship] = useState(initial?.offersSponsorship ?? false);
  const [sponsorshipLikelihood, setSponsorshipLikelihood] = useState<"low" | "medium" | "high">(
    initial?.sponsorshipLikelihood ?? "low"
  );
  const [expiresAt, setExpiresAt] = useState(initial?.expiresAt ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !location.trim() || !description.trim()) return;
    setIsSubmitting(true);
    setActionError("");
    try {
      const body: Record<string, unknown> = {
        title: title.trim(),
        company: company.trim(),
        location: location.trim(),
        type,
        description: description.trim(),
        source: "manual",
      };
      if (salary) body.salary = Number(salary);
      if (skills.trim()) body.skills = skills.split(",").map((s) => s.trim()).filter(Boolean);
      body.offersSponsorship = offersSponsorship;
      body.sponsorshipLikelihood = sponsorshipLikelihood;
      if (expiresAt) {
        const d = new Date(expiresAt);
        if (!Number.isNaN(d.getTime())) body.expiresAt = d.toISOString();
      }
      await apiFetch<JobActionResponse>(
        initial?._id ? `/jobs/${initial._id}` : "/jobs",
        { method: initial?._id ? "PUT" : "POST", body }
      );
      setMsg(
        initial?._id ? "Job updated." : "Job posted successfully."
      );
      onSuccess();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not save job.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="dashboard-section form-section">
      <Link to="/dashboard/employer" className="back-link">← Back</Link>
      <h2>{initial?._id ? "Edit job" : "Post a new job"}</h2>
      <form onSubmit={handleSubmit} className="job-form">
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="company">Company *</label>
            <input
              id="company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="type">Type *</label>
            <select
              id="type"
              value={type}
              onChange={(e) => setType(e.target.value as "internal" | "external")}
              disabled={isSubmitting}
            >
              <option value="internal">Internal</option>
              <option value="external">External</option>
            </select>
            <p className="form-hint">Employers must set type to "internal".</p>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isSubmitting}
            rows={5}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="salary">Salary (optional)</label>
            <input
              id="salary"
              type="number"
              min="0"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
          <div className="form-group">
            <label htmlFor="skills">Skills (comma-separated)</label>
            <input
              id="skills"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              disabled={isSubmitting}
              placeholder="React, TypeScript, Node.js"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="offersSponsorship">
              <input
                id="offersSponsorship"
                type="checkbox"
                checked={offersSponsorship}
                onChange={(e) => setOffersSponsorship(e.target.checked)}
                disabled={isSubmitting}
              />
              Offers sponsorship
            </label>
          </div>
          <div className="form-group">
            <label htmlFor="sponsorshipLikelihood">Sponsorship likelihood</label>
            <select
              id="sponsorshipLikelihood"
              value={sponsorshipLikelihood}
              onChange={(e) =>
                setSponsorshipLikelihood(e.target.value as "low" | "medium" | "high")
              }
              disabled={isSubmitting}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="expiresAt">Expires at (optional)</label>
          <input
            id="expiresAt"
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            disabled={isSubmitting}
          />
        </div>

        {actionError && (
          <div className="form-error" role="alert">{actionError}</div>
        )}

        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={isSubmitting || isActionLoading}>
            {isSubmitting ? "Saving..." : initial?._id ? "Update job" : "Post job"}
          </button>
          <button type="button" className="secondary-btn" onClick={onBack} disabled={isSubmitting}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

function NewJobForm(props: Omit<JobFormProps, "initial">) {
  return <JobForm {...props} />;
}

function EditJobForm({ jobId, onBack, isActionLoading, actionError, setActionError, setMsg }: {
  jobId: string;
  onBack: () => void;
  isActionLoading: boolean;
  actionError: string;
  setActionError: (msg: string) => void;
  setMsg: (msg: string) => void;
}) {
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ job: Job }>(`/jobs/${jobId}`).then((data) => {
      if (!cancelled) setJob(data.job);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  if (loading) return <p className="dashboard-loading">Loading job...</p>;
  if (!job) return <p className="dashboard-error">Job not found.</p>;

  return (
    <JobForm
      initial={job}
      onBack={onBack}
      onSuccess={() => {}}
      isActionLoading={isActionLoading}
      actionError={actionError}
      setActionError={setActionError}
      setMsg={setMsg}
    />
  );
}

export default EmployerDashboard;
