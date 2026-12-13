import { Link } from "react-router-dom";
import type { Job } from "../../api/types";
import "./JobCard.css";

interface JobCardProps {
  job: Job;
}

function JobCard({ job }: JobCardProps) {
  return (
    <article className="job-card">
      <div className="job-card-header">
        <span className="job-card-type">{job.type}</span>
        {job.offersSponsorship && (
          <span className="job-card-sponsorship">Sponsorship</span>
        )}
      </div>

      <Link to={`/jobs/${job._id}`} className="job-card-title-link">
        <h3 className="job-card-title">{job.title}</h3>
      </Link>

      <p className="job-card-company">{job.company}</p>

      <p className="job-card-location">{job.location}</p>

      {job.salary !== undefined && (
        <p className="job-card-salary">£{job.salary.toLocaleString()}</p>
      )}

      <p className="job-card-description">{job.description}</p>

      {job.skills && job.skills.length > 0 && (
        <ul className="job-card-skills">
          {job.skills.slice(0, 5).map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      )}

      <div className="job-card-footer">
        <span className="job-card-source">
          {job.source === "scraped" ? `Via ${job.sourceName ?? "scraper"}` : "Posted manually"}
        </span>
      </div>
    </article>
  );
}

export default JobCard;
