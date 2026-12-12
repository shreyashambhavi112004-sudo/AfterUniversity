
import { Router } from "express";

import {
  registerUser,
  loginUser,
  verifyEmail,
  resendVerificationCode,
  forgotPassword,
  resetPassword,
  requestPersonalEmailChange,verifyPersonalEmailChange,
  getMe
} from "../controllers/authControllers.js";

import {
  loginLimiter,
  verificationLimiter,
  resendLimiter
} from "../Middleware/rateLimits.js";

import { authenticateToken } from "../Middleware/authMiddleware.js";

const router = Router();

router.post("/register", registerUser);

router.post("/login", loginLimiter, loginUser);

router.post("/verify", verificationLimiter, verifyEmail);

router.post(
  "/resend-verification",
  resendLimiter,
  resendVerificationCode
);

router.post(
  "/forgot-password",
  resendLimiter,
  forgotPassword
);
router.post(
  "/change-personal-email",
  authenticateToken,
  requestPersonalEmailChange
);

router.post(
  "/verify-personal-email-change",
  authenticateToken,
  verifyPersonalEmailChange
);

router.post(
  "/reset-password",
  verificationLimiter,
  resetPassword
);

router.get("/me", authenticateToken, getMe);

export default router;
