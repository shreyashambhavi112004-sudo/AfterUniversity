import { Router, Request, Response } from "express";
import {
  createJob,
  getAllJobs,
  getJobById,
  updateJob,
  deleteJob,
  getPendingEmployers,
  updateEmployerStatus,
  getPendingJobs,
  updateJobModeration,
  getMyApplications,
  withdrawApplication,
  getJobApplicants,
  updateApplicationStatus,
  applyToJob,
  getMyJobs,
} from "../controllers/jobController.js";
import { authenticateToken } from "../Middleware/authMiddleware.js";

const router = Router();

// ============ PUBLIC ENDPOINTS ============

/**
 * @route   GET /api/jobs
 * @desc    Get all approved, non-expired jobs with filters and pagination
 * @access  Public
 */
router.get("/", getAllJobs);

/**
 * @route   GET /api/jobs/my
 * @desc    List the authenticated employer's or admin's own jobs (including pending)
 * @access  Private (employer or admin)
 */
router.get("/my", authenticateToken, getMyJobs);

/**
 * @route   GET /api/jobs/my-applications
 * @desc    View student's own applications
 * @access  Private (student)
 */
router.get("/my-applications", authenticateToken, getMyApplications);

/**
 * @route   GET /api/jobs/:id
 * @desc    Get single job by ID (must be approved and not expired)
 * @access  Public
 */
router.get("/:id", getJobById);

// ============ EMPLOYER ENDPOINTS (require authentication) ============

/**
 * @route   POST /api/jobs
 * @desc    Create a new job (employer must be approved)
 * @access  Private (employer with approved status)
 */
router.post("/", authenticateToken, createJob);

/**
 * @route   PUT /api/jobs/:id
 * @desc    Update a job (employer can only update own jobs)
 * @access  Private (employer or admin)
 */
router.put("/:id", authenticateToken, updateJob);

/**
 * @route   DELETE /api/jobs/:id
 * @desc    Soft delete a job (employer can only delete own jobs)
 * @access  Private (employer or admin)
 */
router.delete("/:id", authenticateToken, deleteJob);

// ============ ADMIN ENDPOINTS (require authentication) ============

/**
 * @route   GET /api/jobs/admin/pending-employers
 * @desc    List pending employers awaiting approval
 * @access  Admin only
 */
router.get(
  "/admin/pending-employers",
  authenticateToken,
  getPendingEmployers
);

/**
 * @route   PUT /api/jobs/admin/employers/:id
 * @desc    Approve or reject an employer
 * @access  Admin only
 */
router.put(
  "/admin/employers/:id",
  authenticateToken,
  updateEmployerStatus
);

/**
 * @route   GET /api/jobs/admin/pending
 * @desc    List pending jobs awaiting moderation
 * @access  Admin only
 */
router.get("/admin/pending", authenticateToken, getPendingJobs);

/**
 * @route   PUT /api/jobs/admin/:id
 * @desc    Approve or reject job moderation status
 * @access  Admin only
 */
router.put(
  "/admin/:id",
  authenticateToken,
  updateJobModeration
);

// ============ APPLICATION ENDPOINTS ============

/**
 * @route   POST /api/jobs/:id/apply
 * @desc    Apply to a job (student only, approved internal jobs only)
 * @access  Private (student)
 */
router.post(
  "/:id/apply",
  authenticateToken,
  applyToJob
);

/**
 * @route   PUT /api/jobs/applications/:id/withdraw
 * @desc    Withdraw an application
 * @access  Private (student)
 */
router.put(
  "/applications/:id/withdraw",
  authenticateToken,
  withdrawApplication
);

/**
 * @route   GET /api/jobs/:jobId/applicants
 * @desc    View applicants for a job (employer or admin only)
 * @access  Private (employer or admin)
 */
router.get(
  "/:jobId/applicants",
  authenticateToken,
  getJobApplicants
);

/**
 * @route   PUT /api/jobs/applications/:id/status
 * @desc    Update application status (employer or admin only)
 * @access  Private (employer or admin)
 */
router.put(
  "/applications/:id/status",
  authenticateToken,
  updateApplicationStatus
);

export default router;