import { useState, useEffect, type FormEvent } from "react";
import { apiFetch, ApiError } from "../../api/client";
import type { Job, JobsListResponse } from "../../api/types";
import JobCard from "../../components/JobCard/JobCard";
import "./JobsPage.css";

const JOB_TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "internal", label: "Internal" },
  { value: "external", label: "External" },
];

const SPONSORSHIP_OPTIONS = [
  { value: "", label: "Any sponsorship" },
  { value: "yes", label: "Offers sponsorship" },
  { value: "no", label: "No sponsorship" },
];

const SOURCE_OPTIONS = [
  { value: "", label: "All sources" },
  { value: "manual", label: "Manual" },
  { value: "scraped", label: "Scraped" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "salary-desc", label: "Salary: high to low" },
  { value: "salary-asc", label: "Salary: low to high" },
];

function JobsPage() {
  const [keyword, setKeyword] = useState("");
  const [jobType, setJobType] = useState("");
  const [location, setLocation] = useState("");
  const [sponsorship, setSponsorship] = useState("");
  const [source, setSource] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchPerformed, setSearchPerformed] = useState(false);

  const buildParams = (): string => {
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("keyword", keyword.trim());
    if (jobType) params.set("jobType", jobType);
    if (location.trim()) params.set("location", location.trim());
    if (sponsorship) params.set("sponsorship", sponsorship);
    if (source) params.set("source", source);
    if (salaryMin) params.set("salaryMin", salaryMin);
    if (salaryMax) params.set("salaryMax", salaryMax);
    if (sort !== "newest") params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", String(limit));
    return params.toString();
  };

  const fetchJobs = async (): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<JobsListResponse>(`/jobs?${buildParams()}`);
      setJobs(data.jobs);
      setCurrentPage(data.currentPage);
      setTotalPages(data.totalPages);
      setTotalJobs(data.totalJobs);
      setSearchPerformed(true);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : "Failed to load jobs.");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [page]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchJobs();
  };

  const handleFilterChange = () => {
    setPage(1);
    fetchJobs();
  };

  return (
    <main className="jobs-page">
      <section className="jobs-header">
        <h1>Jobs</h1>
        <p>Find graduate and internship opportunities.</p>
      </section>

      <section className="jobs-toolbar">
        <form onSubmit={handleSearch} className="search-form">
          <input
            className="search-input"
            type="text"
            placeholder="Search jobs..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="submit" className="search-button">
            Search
          </button>
        </form>

        <div className="filters">
          <select
            className="filter-select"
            value={jobType}
            onChange={(e) => {
              setJobType(e.target.value);
              handleFilterChange();
            }}
          >
            {JOB_TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={location ? `location:${location}` : ""}
            onChange={(e) => {
              const val = e.target.value;
              setLocation(val.startsWith("location:") ? "" : val);
              handleFilterChange();
            }}
          >
            <option value="">All locations</option>
          </select>

          <select
            className="filter-select"
            value={sponsorship}
            onChange={(e) => {
              setSponsorship(e.target.value);
              handleFilterChange();
            }}
          >
            {SPONSORSHIP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              handleFilterChange();
            }}
          >
            {SOURCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={salaryMin}
            onChange={(e) => {
              setSalaryMin(e.target.value);
              handleFilterChange();
            }}
          >
            <option value="">Min salary</option>
            {["15000", "20000", "25000", "30000", "35000", "40000"].map((v) => (
              <option key={v} value={v}>
                £{Number(v).toLocaleString()}+
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={salaryMax}
            onChange={(e) => {
              setSalaryMax(e.target.value);
              handleFilterChange();
            }}
          >
            <option value="">Max salary</option>
            {["40000", "50000", "60000", "70000", "80000", "90000", "100000"].map((v) => (
              <option key={v} value={v}>
                Up to £{Number(v).toLocaleString()}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              handleFilterChange();
            }}
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="jobs-content">
        {loading && jobs.length === 0 && (
          <p className="jobs-loading">Loading jobs...</p>
        )}

        {error && jobs.length === 0 && (
          <div className="jobs-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        {!loading && searchPerformed && jobs.length === 0 && !error && (
          <p className="jobs-empty">No jobs matched your search.</p>
        )}

        {jobs.length > 0 && (
          <>
            <div className="jobs-grid">
              {jobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>

            <div className="jobs-pagination">
              <span className="jobs-meta">
                Page {currentPage} of {totalPages} ({totalJobs} jobs)
              </span>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  className="pagination-btn"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default JobsPage;
