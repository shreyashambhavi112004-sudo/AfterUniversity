import { useState, useEffect, type FormEvent } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiFetch, ApiError } from "../../api/client";
import type { Job, JobResponse, ApplyResponse } from "../../api/types";
import "./JobDetailPage.css";

function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] = useState("");
  const [isApplying, setIsApplying] = useState(false);

  const [coverNote, setCoverNote] = useState("");
  const [cvUrl, setCvUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchJob = async () => {
      try {
        const data = await apiFetch<JobResponse>(`/jobs/${id}`);
        if (!cancelled) setJob(data.job);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Job not found.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    if (id) fetchJob();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    if (job?.type !== "internal") return;
    setApplyError("");
    setIsApplying(true);
    try {
      const data = await apiFetch<ApplyResponse>(`/jobs/${id}/apply`, {
        method: "POST",
        body: {
          coverNote: coverNote.trim() || undefined,
          cvUrl: cvUrl.trim() || undefined,
        },
      });
      setApplied(true);
      setApplySuccess(data.message);
      setTimeout(() => setApplySuccess(""), 4000);
    } catch (err) {
      setApplyError(err instanceof ApiError ? err.message : "Could not apply.");
    } finally {
      setIsApplying(false);
    }
  };

  if (loading) {
    return (
      <main className="job-detail-page">
        <p className="loading-text">Loading job...</p>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="job-detail-page">
        <div className="not-found">
          <h1>Job not found</h1>
          <p>{error || "We couldn't find that job."}</p>
          <Link to="/jobs" className="back-link">
            Back to jobs
          </Link>
        </div>
      </main>
    );
  }

  const isStudent = user?.role === "student";
  const isOwner = user?.id === job.createdBy;

  return (
    <main className="job-detail-page">
      <section className="job-detail-header">
        <Link to="/jobs" className="back-link">
          ← Jobs
        </Link>
        <span className="job-detail-type">{job.type}</span>
      </section>

      <section className="job-detail-card">
        <h1 className="job-detail-title">{job.title}</h1>
        <p className="job-detail-company">{job.company}</p>
        <p className="job-detail-location">{job.location}</p>

        <div className="job-detail-meta">
          {job.salary !== undefined && (
            <span>
              <strong>Salary:</strong> £{job.salary.toLocaleString()}
            </span>
          )}
          <span>
            <strong>Type:</strong> {job.type}
          </span>
          <span>
            <strong>Source:</strong>{" "}
            {job.source === "scraped" ? `Via ${job.sourceName ?? "scraper"}` : "Manual"}
          </span>
          <span>
            <strong>Moderation:</strong> {job.moderationStatus}
          </span>
        </div>

        {job.offersSponsorship && (
          <div className="job-detail-sponsorship">
            This role offers sponsorship.
          </div>
        )}

        <div className="job-detail-body">
          <h2>Description</h2>
          <p>{job.description}</p>

          {job.skills && job.skills.length > 0 && (
            <>
              <h2>Skills</h2>
              <ul className="job-detail-skills">
                {job.skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </>
          )}

          {job.externalUrl && job.type === "external" && (
            <div className="job-detail-external">
              <p>
                This is an external job. Apply directly on the company site:
              </p>
              <a
                href={job.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="external-link"
              >
                Apply on company site
              </a>
            </div>
          )}
        </div>

        <div className="job-detail-actions">
          {job.type === "external" && isStudent && (
            <div className="apply-external">
              <p>Apply on the company site to be considered.</p>
              {job.externalUrl && (
                <a
                  href={job.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="apply-external-link"
                >
                  Apply on company site
                </a>
              )}
            </div>
          )}

          {job.type === "internal" && isStudent && !applied && user && (
            <form onSubmit={handleApply} className="apply-form">
              <p className="apply-intro">Log in to apply.</p>
              {applyError && (
                <div className="apply-error" role="alert">
                  <p>{applyError}</p>
                </div>
              )}
              {applySuccess && (
                <div className="apply-success" role="status">
                  <p>{applySuccess}</p>
                </div>
              )}
              <div className="form-group">
                <label htmlFor="coverNote">Cover note (optional)</label>
                <textarea
                  id="coverNote"
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value.slice(0, 1000))}
                  disabled={isApplying}
                  rows={4}
                  placeholder="Tell them why you're a good fit..."
                />
              </div>
              <div className="form-group">
                <label htmlFor="cvUrl">CV URL (optional)</label>
                <input
                  id="cvUrl"
                  type="url"
                  value={cvUrl}
                  onChange={(e) => setCvUrl(e.target.value)}
                  disabled={isApplying}
                  placeholder="https://..."
                />
              </div>
              <button
                type="submit"
                className="apply-button"
                disabled={isApplying || (coverNote === "" && cvUrl === "")}
              >
                {isApplying ? "Applying..." : "Apply now"}
              </button>
            </form>
          )}

          {job.type === "internal" && applied && isStudent && (
            <div className="apply-already">
              <p>You have already applied to this job.</p>
            </div>
          )}

          {!user && job.type === "internal" && (
            <div className="apply-login">
              <p>
                <Link to="/login" className="login-link">
                  Log in to apply
                </Link>
              </p>
            </div>
          )}

          {isOwner && job.type === "internal" && (
            <div className="owner-actions">
              <Link to={`/dashboard/employer/jobs/${job._id}/applicants`} className="owner-link">
                View applicants
              </Link>
              <Link to={`/dashboard/employer/jobs/${job._id}/edit`} className="owner-link">
                Edit job
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default JobDetailPage;
