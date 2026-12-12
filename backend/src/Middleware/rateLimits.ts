
import rateLimit from "express-rate-limit";

const createLimiter = (
  windowMs: number,
  limit: number,
  message: string
) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message },
    handler: (_req, res, _next, options) => {
      res.status(options.statusCode).json(options.message);
    }
  });

// Login: at most 10 requests per 15 minutes per IP.
export const loginLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Too many login attempts. Please try again later."
);

// Email verification and reset-code attempts.
export const verificationLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Too many attempts. Please try again later."
);

// Sending emails can be abused, so limit resend and recovery requests.
export const resendLimiter = createLimiter(
  15 * 60 * 1000,
  3,
  "Too many requests. Please try again later."
);

// Registration: reduce automated account creation.
export const registrationLimiter = createLimiter(
  60 * 60 * 1000,
  5,
  "Too many registration attempts. Please try again later."
);
