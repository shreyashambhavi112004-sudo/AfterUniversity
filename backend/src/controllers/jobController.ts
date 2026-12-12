import { Request, Response } from "express";
import mongoose from "mongoose";
import Job from "../models/Jobs.js";
import Application from "../models/Applications.js";
import User from "../models/User.js";
import type { IJob } from "../models/Jobs.js";
import Joi from "joi";

// Job validation schema
const jobSchema = Joi.object({
  title: Joi.string().required().max(200),
  company: Joi.string().required().max(200),
  location: Joi.string().required().max(200),
  type: Joi.string().valid("internal", "external").required(),
  description: Joi.string().required().max(2000),
  salary: Joi.number().min(0),
  skills: Joi.array().items(Joi.string().trim()).max(50),
  employerStatus: Joi.string()
    .valid("pending", "approved", "rejected")
    .default("pending"),
  moderationStatus: Joi.string()
    .valid("pending", "approved", "rejected")
    .default("pending"),
  source: Joi.string().valid("manual", "scraped").required(),
  sourceName: Joi.string().trim(),
  externalUrl: Joi.string().trim(),
  offersSponsorship: Joi.boolean().default(false),
  sponsorshipLikelihood: Joi.string()
    .valid("low", "medium", "high")
    .default("low"),
  expiresAt: Joi.date(),
});

type JobInput = Pick<
  IJob,
  | "title"
  | "company"
  | "location"
  | "type"
  | "description"
  | "salary"
  | "skills"
  | "source"
  | "sourceName"
  | "externalUrl"
  | "offersSponsorship"
  | "sponsorshipLikelihood"
> & { expiresAt?: Date };

// ---------- Helpers ----------

const getUserId = (req: Request): string | undefined =>
  (req as Request & { auth?: { userId: string } }).auth?.userId;

const escapeRegex = (s: string): string =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Read a query param as a single string (blocks ?x[$ne]=... object injection). */
const queryString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

/** Parse a query param as a finite number, or undefined. */
const queryNumber = (value: unknown): number | undefined => {
  const s = queryString(value);
  if (s === undefined) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
};

/** Filter clause: no expiry date, or expiry date in the future. */
const notExpiredClause = () => ({
  $or: [
    { expiresAt: { $exists: false } },
    { expiresAt: null },
    { expiresAt: { $gt: new Date() } },
  ],
});

const isPastExpiry = (expiresAt: unknown): boolean =>
  expiresAt instanceof Date && expiresAt.getTime() <= Date.now();

/**
 * Ensures the caller is an authenticated admin.
 * Sends the error response and returns false if not.
 * (Keep your admin route middleware too — this is defence in depth.)
 */
const requireAdmin = async (req: Request, res: Response): Promise<boolean> => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ message: "Authentication required" });
    return false;
  }
  const user = await User.findById(userId).select("role").lean();
  if (!user || user.role !== "admin") {
    res.status(403).json({ message: "Admin access required" });
    return false;
  }
  return true;
};

/** Sends a 404 and returns false if the id is not a valid ObjectId. */
const ensureValidId = (id: unknown, res: Response, label = "Job"): id is string => {
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: `${label} not found` });
    return false;
  }
  return true;
};

/**
 * CREATE A JOB (employer only, requires approved employerStatus)
 * POST /api/jobs
 */
export const createJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Non-admin users must have approved employerStatus to post jobs
    const isAdmin = user.role === "admin";
    const employerApproved = isAdmin || user.employerStatus === "approved";

    if (!employerApproved) {
      res.status(403).json({
        message:
          "Your employer account is not approved. Please wait for admin approval.",
      });
      return;
    }

    const validation = jobSchema.validate(req.body);
    if (validation.error) {
      res.status(400).json({
        message: validation.error.details.map((d) => d.message).join(", "),
      });
      return;
    }

    // Use the validated value so Joi defaults are applied
    const {
      title,
      company,
      location,
      type,
      description,
      salary,
      skills,
      source,
      sourceName,
      externalUrl,
      offersSponsorship,
      sponsorshipLikelihood,
      expiresAt,
    } = validation.value as JobInput;

    if (type === "external" && !isAdmin) {
      res.status(403).json({ message: "Only admins can create external jobs" });
      return;
    }

    if (expiresAt && isPastExpiry(expiresAt)) {
      res.status(400).json({ message: "expiresAt must be in the future" });
      return;
    }

    // External jobs are auto-approved
    const moderationStatus = type === "external" ? "approved" : "pending";

    const job = await Job.create({
      title,
      company,
      location,
      type,
      description,
      salary,
      skills: skills || [],
      createdBy: userId,
      employerStatus: isAdmin ? "approved" : user.employerStatus,
      moderationStatus,
      source,
      sourceName,
      externalUrl: type === "external" ? externalUrl : undefined,
      offersSponsorship,
      sponsorshipLikelihood,
      expiresAt,
    });

    res.status(201).json({ message: "Job created successfully", job });
  } catch (error: any) {
    console.error("Create job error:", error);
    res.status(500).json({ message: "Server error while creating job" });
  }
};

/**
 * GET ALL JOBS with filters and pagination
 * GET /api/jobs
 */
export const getAllJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    const keyword = queryString(req.query.keyword);
    const jobType = queryString(req.query.jobType);
    const location = queryString(req.query.location);
    const sponsorship = queryString(req.query.sponsorship);
    const source = queryString(req.query.source);
    const sort = queryString(req.query.sort) ?? "newest";
    const salaryMin = queryNumber(req.query.salaryMin);
    const salaryMax = queryNumber(req.query.salaryMax);
    // `remote` is deprecated and ignored

    // status "expired" = soft-deleted, so it is always excluded
    const filter: Record<string, any> = {
      moderationStatus: "approved",
      status: "active",
    };

    // Exclude jobs past their expiry date unless explicitly requested
    if (req.query.includeExpired !== "true") {
      Object.assign(filter, notExpiredClause());
    }

    if (jobType && jobType !== "all") {
      filter.type = jobType;
    }

    // Location filter (case-insensitive partial match, regex-escaped)
    if (location) {
      filter.location = { $regex: escapeRegex(location), $options: "i" };
    }

    if (sponsorship === "yes") {
      filter.offersSponsorship = true;
    } else if (sponsorship === "no") {
      filter.offersSponsorship = false;
    }

    if (source && source !== "all") {
      filter.source = source;
    }

    // Keyword search (requires a text index on the Job model)
    if (keyword) {
      filter.$text = { $search: keyword };
    }

    if (salaryMin !== undefined || salaryMax !== undefined) {
      filter.salary = {};
      if (salaryMin !== undefined) filter.salary.$gte = salaryMin;
      if (salaryMax !== undefined) filter.salary.$lte = salaryMax;
    }

    let sortOption: Record<string, 1 | -1> = { createdAt: -1 }; // newest first
    if (sort === "salary-desc") {
      sortOption = { salary: -1 };
    } else if (sort === "salary-asc") {
      sortOption = { salary: 1 };
    }

    const pageNum = Math.max(1, Math.floor(queryNumber(req.query.page) ?? 1));
    const limitNum = Math.max(
      1,
      Math.min(100, Math.floor(queryNumber(req.query.limit) ?? 10))
    );
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort(sortOption).skip(skip).limit(limitNum).lean(),
      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      jobs,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalJobs: total,
    });
  } catch (error: any) {
    console.error("Get all jobs error:", error);
    res.status(500).json({ message: "Server error while fetching jobs" });
  }
};

/**
 * GET SINGLE JOB BY ID
 * GET /api/jobs/:id
 */
export const getJobById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id;
    if (!ensureValidId(id, res)) return;

    const job = await Job.findById(id).lean();

    // Hide missing, unapproved, soft-deleted or past-expiry jobs
    if (
      !job ||
      job.moderationStatus !== "approved" ||
      job.status === "expired" ||
      isPastExpiry(job.expiresAt)
    ) {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    res.status(200).json({ job });
  } catch (error: any) {
    console.error("Get job by ID error:", error);
    res.status(500).json({ message: "Server error while fetching job" });
  }
};

/**
 * UPDATE A JOB (employer can only update own jobs)
 * PUT /api/jobs/:id
 */
export const updateJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res)) return;

    const job = await Job.findById(id);
    if (!job || job.status === "expired") {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    const user = await User.findById(userId).select("role");
    const isAdminUser = user?.role === "admin";

    if (job.createdBy.toString() !== userId && !isAdminUser) {
      res.status(403).json({ message: "You can only update your own jobs" });
      return;
    }

    const validation = jobSchema.validate(req.body);
    if (validation.error) {
      res.status(400).json({
        message: validation.error.details.map((d) => d.message).join(", "),
      });
      return;
    }

    const {
      title,
      company,
      location,
      type,
      description,
      salary,
      skills,
      source,
      sourceName,
      externalUrl,
      offersSponsorship,
      sponsorshipLikelihood,
      expiresAt,
    } = validation.value as JobInput;

    // Only admins may make a job external
    if (type === "external" && !isAdminUser) {
      res.status(403).json({ message: "Only admins can set job type to external" });
      return;
    }

    if (expiresAt && isPastExpiry(expiresAt)) {
      res.status(400).json({ message: "expiresAt must be in the future" });
      return;
    }

    // External → auto-approved; admin edits keep current status;
    // employer edits go back to review
    const moderationStatus =
      type === "external"
        ? "approved"
        : isAdminUser
        ? job.moderationStatus
        : "pending";

    job.title = title;
    job.company = company;
    job.location = location;
    job.type = type;
    job.description = description;
    job.salary = salary;
    job.skills = skills || [];
    job.employerStatus = isAdminUser ? "approved" : job.employerStatus;
    job.moderationStatus = moderationStatus;
    job.source = source;
    job.sourceName = sourceName;
    job.externalUrl = type === "external" ? externalUrl : undefined;
    job.offersSponsorship = offersSponsorship;
    job.sponsorshipLikelihood = sponsorshipLikelihood;
    if (expiresAt !== undefined) job.expiresAt = expiresAt;

    await job.save();

    res.status(200).json({ message: "Job updated successfully", job });
  } catch (error: any) {
    console.error("Update job error:", error);
    res.status(500).json({ message: "Server error while updating job" });
  }
};

/**
 * DELETE A JOB (employer can only delete own jobs)
 * DELETE /api/jobs/:id
 */
export const deleteJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res)) return;

    const job = await Job.findById(id);
    if (!job || job.status === "expired") {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    const user = await User.findById(userId).select("role");
    const isAdminUser = user?.role === "admin";

    if (job.createdBy.toString() !== userId && !isAdminUser) {
      res.status(403).json({ message: "You can only delete your own jobs" });
      return;
    }

    // Soft delete
    job.status = "expired";
    job.moderationStatus = "rejected";
    await job.save();

    res.status(200).json({ message: "Job soft deleted successfully" });
  } catch (error: any) {
    console.error("Delete job error:", error);
    res.status(500).json({ message: "Server error while deleting job" });
  }
};

/**
 * ADMIN: LIST PENDING EMPLOYERS
 * GET /api/jobs/admin/pending-employers
 */
export const getPendingEmployers = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!(await requireAdmin(req, res))) return;

    const employers = await User.find({ role: "employer", employerStatus: "pending" })
      .select("name employerStatus")
      .lean();

    res.status(200).json({ employers });
  } catch (error: any) {
    console.error("Get pending employers error:", error);
    res.status(500).json({ message: "Server error while fetching pending employers" });
  }
};

/**
 * ADMIN: APPROVE/REJECT EMPLOYER
 * PUT /api/jobs/admin/employers/:id
 */
export const updateEmployerStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!(await requireAdmin(req, res))) return;

    const { status } = req.body ?? {};
    if (!status || !["pending", "approved", "rejected"].includes(status)) {
      res.status(400).json({ message: "Valid status required (pending/approved/rejected)" });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res, "User")) return;

    // Only employer accounts can have their employer status changed
    const user = await User.findOneAndUpdate(
      { _id: id, role: "employer" },
      { employerStatus: status },
      { new: true }
    )
      .select("name employerStatus")
      .lean();

    if (!user) {
      res.status(404).json({ message: "Employer not found" });
      return;
    }

    res.status(200).json({ message: `Employer ${status} successfully`, user });
  } catch (error: any) {
    console.error("Update employer status error:", error);
    res.status(500).json({ message: "Server error while updating employer status" });
  }
};

/**
 * ADMIN: LIST PENDING JOBS
 * GET /api/jobs/admin/pending
 */
export const getPendingJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!(await requireAdmin(req, res))) return;

    const jobs = await Job.find({ moderationStatus: "pending", status: "active" })
      .select("title company createdBy moderationStatus")
      .sort({ createdAt: 1 })
      .lean();

    res.status(200).json({ jobs });
  } catch (error: any) {
    console.error("Get pending jobs error:", error);
    res.status(500).json({ message: "Server error while fetching pending jobs" });
  }
};

/**
 * ADMIN: APPROVE/REJECT JOB MODERATION
 * PUT /api/jobs/admin/:id
 */
export const updateJobModeration = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!(await requireAdmin(req, res))) return;

    const { moderationStatus } = req.body ?? {};
    if (
      !moderationStatus ||
      !["pending", "approved", "rejected"].includes(moderationStatus)
    ) {
      res.status(400).json({
        message: "Valid moderation status required (pending/approved/rejected)",
      });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res)) return;

    // Soft-deleted jobs cannot be re-approved
    const job = await Job.findOneAndUpdate(
      { _id: id, status: { $ne: "expired" } },
      { moderationStatus },
      { new: true }
    ).lean();

    if (!job) {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    res.status(200).json({ message: `Job ${moderationStatus} successfully`, job });
  } catch (error: any) {
    console.error("Update job moderation error:", error);
    res.status(500).json({ message: "Server error while updating job moderation" });
  }
};

/**
 * STUDENT: VIEW THEIR APPLICATIONS
 * GET /api/jobs/my-applications
 */
export const getMyApplications = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const applications = await Application.find({ student: userId })
      .populate("job", "title company type moderationStatus")
      .sort({ appliedAt: -1 })
      .lean();

    res.status(200).json({ applications });
  } catch (error: any) {
    console.error("Get my applications error:", error);
    res.status(500).json({ message: "Server error while fetching applications" });
  }
};

/**
 * STUDENT: WITHDRAW APPLICATION
 * PUT /api/jobs/applications/:id/withdraw
 */
export const withdrawApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res, "Application")) return;

    const application = await Application.findOne({
      _id: id,
      student: userId,
    });

    if (!application) {
      res.status(404).json({ message: "Application not found" });
      return;
    }

    if (application.status === "withdrawn") {
      res.status(400).json({ message: "Application is already withdrawn" });
      return;
    }

    application.status = "withdrawn";
    await application.save();

    res.status(200).json({ message: "Application withdrawn successfully" });
  } catch (error: any) {
    console.error("Withdraw application error:", error);
    res.status(500).json({ message: "Server error while withdrawing application" });
  }
};

/**
 * EMPLOYER: VIEW APPLICANTS FOR THEIR JOB
 * GET /api/jobs/:jobId/applicants
 */
export const getJobApplicants = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const jobId = req.params.jobId;
    if (!ensureValidId(jobId, res)) return;

    const job = await Job.findById(jobId);
    if (!job) {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    const user = await User.findById(userId).select("role");
    const isAdminUser = user?.role === "admin";

    if (job.createdBy.toString() !== userId && !isAdminUser) {
      res.status(403).json({ message: "You can only view applicants for your own jobs" });
      return;
    }

    const applicants = await Application.find({ job: jobId })
      .populate("student", "name universityEmail")
      .select("student status appliedAt coverNote cvUrl")
      .sort({ appliedAt: -1 })
      .lean();

    res.status(200).json({ applicants });
  } catch (error: any) {
    console.error("Get job applicants error:", error);
    res.status(500).json({ message: "Server error while fetching applicants" });
  }
};

/**
 * EMPLOYER: UPDATE APPLICATION STATUS
 * PUT /api/jobs/applications/:id/status
 */
export const updateApplicationStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    // "withdrawn" is the student's action only (see withdrawApplication)
    const { status } = req.body ?? {};
    if (!status || !["applied", "shortlisted", "rejected"].includes(status)) {
      res.status(400).json({
        message: "Valid status required (applied/shortlisted/rejected)",
      });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res, "Application")) return;

    const application = await Application.findById(id);
    if (!application) {
      res.status(404).json({ message: "Application not found" });
      return;
    }

    const [job, user] = await Promise.all([
      Job.findById(application.job).select("createdBy"),
      User.findById(userId).select("role"),
    ]);
    const isAdminUser = user?.role === "admin";

    if (!job || (job.createdBy.toString() !== userId && !isAdminUser)) {
      res.status(403).json({ message: "You can only update applications for your own jobs" });
      return;
    }

    if (application.status === "withdrawn") {
      res.status(400).json({ message: "This application has been withdrawn by the student" });
      return;
    }

    application.status = status;
    await application.save();

    res.status(200).json({ message: "Application status updated successfully", application });
  } catch (error: any) {
    console.error("Update application status error:", error);
    res.status(500).json({ message: "Server error while updating application status" });
  }
};

/**
 * STUDENT: APPLY TO A JOB
 * POST /api/jobs/:id/apply
 */
export const applyToJob = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const id = req.params.id;
    if (!ensureValidId(id, res)) return;

    const job = await Job.findById(id);
    // Missing, soft-deleted or unapproved jobs all look like 404
    if (!job || job.status === "expired" || job.moderationStatus !== "approved") {
      res.status(404).json({ message: "Job not found" });
      return;
    }

    const user = await User.findById(userId).select("role");
    if (!user || user.role !== "student") {
      res.status(403).json({ message: "Only students can apply to jobs" });
      return;
    }

    if (job.type === "external") {
      res.status(400).json({
        message:
          "External jobs cannot be applied to through this endpoint. Follow the externalUrl to apply on the employer's site.",
      });
      return;
    }

    if (isPastExpiry(job.expiresAt)) {
      res.status(400).json({ message: "This job has expired and is no longer open for applications." });
      return;
    }

    const { coverNote, cvUrl } = req.body ?? {};

    if (
      coverNote !== undefined &&
      (typeof coverNote !== "string" || coverNote.length > 1000)
    ) {
      res.status(400).json({ message: "coverNote must be a string of at most 1000 characters" });
      return;
    }

    if (cvUrl !== undefined && (typeof cvUrl !== "string" || !cvUrl.trim())) {
      res.status(400).json({ message: "cvUrl must be a non-empty string" });
      return;
    }

    const existing = await Application.findOne({ student: userId, job: id });
    if (existing) {
      res.status(409).json({ message: "You have already applied to this job" });
      return;
    }

    const application = await Application.create({
      student: userId,
      job: id,
      status: "applied",
      coverNote: typeof coverNote === "string" ? coverNote.trim() : undefined,
      cvUrl: typeof cvUrl === "string" ? cvUrl.trim() : undefined,
    });

    res.status(201).json({
      message: "Application submitted",
      application: {
        id: String(application._id),
        job: String(application.job),
        status: application.status,
        appliedAt: application.appliedAt,
      },
    });
  } catch (error: any) {
    // Unique index on (student, job) catches race-condition duplicates
    if (error?.code === 11000) {
      res.status(409).json({ message: "You have already applied to this job" });
      return;
    }
    console.error("Apply to job error:", error);
    res.status(500).json({ message: "Server error while applying" });
  }
};

/**
 * EMPLOYER/ADMIN: LIST OWN JOBS (including pending)
 * GET /api/jobs/my
 */
export const getMyJobs = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const user = await User.findById(userId).select("role");
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    if (user.role !== "employer" && user.role !== "admin") {
      res.status(403).json({ message: "Only employers and admins can view their own jobs" });
      return;
    }

    const jobs = await Job.find({ createdBy: userId, status: { $ne: "expired" } })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ jobs });
  } catch (error: any) {
    console.error("Get my jobs error:", error);
    res.status(500).json({ message: "Server error while fetching your jobs" });
  }
};