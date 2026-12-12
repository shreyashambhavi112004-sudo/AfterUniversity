import { Router, Request, Response } from "express";
import { triggerImport } from "../services/jobIngestionService.js";
import { authenticateToken } from "../Middleware/authMiddleware.js";
import User from "../models/User.js";

const router = Router();

// Admin-only: trigger job import from external sources
router.post(
  "/trigger",
  authenticateToken,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.auth?.userId;

      if (!userId) {
        res.status(401).json({ message: "Authentication required" });
        return;
      }

      const user = await User.findById(userId).select("role");

      if (!user || user.role !== "admin") {
        res.status(403).json({ message: "Only admins can trigger job imports" });
        return;
      }

      await triggerImport(req, res);
    } catch (error) {
      console.error("Job import trigger error:", error);
      res.status(500).json({ message: "Server error while triggering job import" });
    }
  }
);

export default router;