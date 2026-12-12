import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import "dotenv/config";
const CODE_TTL_MS = 10 * 60 * 1000;
console.log("SMTP settings:", {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE,
    userConfigured: Boolean(process.env.SMTP_USER),
    passwordConfigured: Boolean(process.env.SMTP_PASS),
});
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});
const sendCode = async (email, code, purpose) => {
    await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: email,
        subject: `${purpose} | afterUniversity`,
        text: `Your verification code is ${code}. It expires in 10 minutes. Do not share this code.`
    });
};
const generateCode = () => crypto.randomInt(100000, 1000000).toString();
const hashCode = (code) => crypto.createHash("sha256").update(code).digest("hex");
const codeMatches = (code, storedHash) => {
    const actual = Buffer.from(hashCode(code), "hex");
    const expected = Buffer.from(storedHash, "hex");
    return (actual.length === expected.length &&
        crypto.timingSafeEqual(actual, expected));
};
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isUniversityEmail = (email) => /^[^\s@]+@[^\s@]+\.ac\.uk$/i.test(email);
// Never accept an admin role from a public registration form.
const publicUser = (user) => ({
    id: String(user._id),
    name: user.name,
    universityEmail: user.universityEmail,
    personalEmail: user.personalEmail,
    role: user.role,
    universityEmailVerified: user.universityEmailVerified,
    personalEmailVerified: user.personalEmailVerified
});
export const requestPersonalEmailChange = async (req, res) => {
    try {
        const userId = req.auth?.userId;
        const { personalEmail } = req.body;
        if (!userId) {
            res.status(401).json({ message: "Please log in first" });
            return;
        }
        if (typeof personalEmail !== "string" ||
            !isValidEmail(personalEmail.trim())) {
            res.status(400).json({ message: "Provide a valid personal email" });
            return;
        }
        const newEmail = personalEmail.trim().toLowerCase();
        const user = await User.findById(userId);
        if (!user) {
            res.status(404).json({ message: "Account not found" });
            return;
        }
        if (newEmail === user.universityEmail.toLowerCase()) {
            res.status(400).json({
                message: "Personal and university emails must be different"
            });
            return;
        }
        if (newEmail === user.personalEmail.toLowerCase()) {
            res.status(400).json({
                message: "This is already your personal email"
            });
            return;
        }
        const conflict = await User.findOne({
            $or: [
                { universityEmail: newEmail },
                { personalEmail: newEmail }
            ]
        });
        if (conflict) {
            res.status(409).json({
                message: "This email is already associated with an account"
            });
            return;
        }
        const code = generateCode();
        user.pendingPersonalEmail = newEmail;
        user.personalEmailChangeCodeHash = hashCode(code);
        user.personalEmailChangeCodeExpires =
            new Date(Date.now() + CODE_TTL_MS);
        user.personalEmailChangeCodeAttempts = 0;
        await user.save();
        try {
            await sendCode(newEmail, code, "Personal email change verification");
        }
        catch (error) {
            console.error("Email change code delivery failed:", error);
            res.status(502).json({
                message: "The email change request was saved, but the verification email could not be sent. Please request another code."
            });
            return;
        }
        res.status(200).json({
            message: "Verification code sent to your new personal email"
        });
    }
    catch (error) {
        console.error("Personal email change error:", error);
        res.status(500).json({ message: "Could not request email change" });
    }
};
export const verifyPersonalEmailChange = async (req, res) => {
    try {
        const userId = req.auth?.userId;
        const { code } = req.body;
        if (!userId) {
            res.status(401).json({ message: "Please log in first" });
            return;
        }
        if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
            res.status(400).json({ message: "Enter the six-digit code" });
            return;
        }
        const user = await User.findById(userId).select("+personalEmailChangeCodeHash " +
            "+personalEmailChangeCodeExpires " +
            "+personalEmailChangeCodeAttempts");
        if (!user || !user.pendingPersonalEmail) {
            res.status(400).json({
                message: "No pending personal email change was found"
            });
            return;
        }
        if (!user.personalEmailChangeCodeHash ||
            !user.personalEmailChangeCodeExpires ||
            user.personalEmailChangeCodeExpires.getTime() <= Date.now()) {
            res.status(400).json({
                message: "The code has expired. Request a new one."
            });
            return;
        }
        if ((user.personalEmailChangeCodeAttempts ?? 0) >= 5) {
            res.status(429).json({
                message: "Too many attempts. Request a new verification code."
            });
            return;
        }
        if (!codeMatches(code, user.personalEmailChangeCodeHash)) {
            user.personalEmailChangeCodeAttempts =
                (user.personalEmailChangeCodeAttempts ?? 0) + 1;
            await user.save();
            res.status(400).json({ message: "Incorrect verification code" });
            return;
        }
        // Check again in case another account claimed the email meanwhile.
        const conflict = await User.findOne({
            _id: { $ne: user._id },
            $or: [
                { universityEmail: user.pendingPersonalEmail },
                { personalEmail: user.pendingPersonalEmail }
            ]
        });
        if (conflict) {
            res.status(409).json({
                message: "This email is already associated with another account"
            });
            return;
        }
        user.personalEmail = user.pendingPersonalEmail;
        user.personalEmailVerified = true;
        user.pendingPersonalEmail = undefined;
        user.personalEmailChangeCodeHash = undefined;
        user.personalEmailChangeCodeExpires = undefined;
        user.personalEmailChangeCodeAttempts = 0;
        await user.save();
        res.status(200).json({
            message: "Personal email updated and verified",
            user: publicUser(user)
        });
    }
    catch (error) {
        console.error("Personal email verification error:", error);
        res.status(500).json({ message: "Could not verify the new email" });
    }
};
export const registerUser = async (req, res) => {
    try {
        const { name, universityEmail, personalEmail, password, universityName, course, graduationDate } = req.body;
        // 1. Validate required fields
        if (typeof name !== "string" ||
            !name.trim() ||
            typeof universityEmail !== "string" ||
            typeof personalEmail !== "string" ||
            typeof password !== "string" ||
            password.length < 8) {
            res.status(400).json({
                message: "Provide name, university email, personal email and a password of at least 8 characters"
            });
            return;
        }
        const uniEmail = universityEmail.trim().toLowerCase();
        const privateEmail = personalEmail.trim().toLowerCase();
        if (uniEmail === privateEmail) {
            res.status(400).json({
                message: "University and personal emails must be different"
            });
            return;
        }
        // 2. Find any account using either email
        const existing = await User.findOne({
            $or: [
                { universityEmail: uniEmail },
                { personalEmail: privateEmail },
                { universityEmail: privateEmail },
                { personalEmail: uniEmail }
            ]
        }).select("+password");
        let user = existing;
        if (existing) {
            // 3. Emails must match the same account in the correct fields
            const sameEmails = existing.universityEmail === uniEmail &&
                existing.personalEmail === privateEmail;
            if (!sameEmails) {
                res.status(409).json({
                    message: "One or both emails are already linked to another account"
                });
                return;
            }
            // 4. Do not restart registration for an already verified account
            if (existing.universityEmailVerified ||
                existing.personalEmailVerified) {
                res.status(409).json({
                    message: "An account already exists with these emails. Use verification or account recovery."
                });
                return;
            }
            // Preserve the existing account and password.
            // Generate fresh codes for both unverified emails.
            const uniCode = generateCode();
            const personalCode = generateCode();
            const expiry = new Date(Date.now() + CODE_TTL_MS);
            existing.universityEmailCodeHash = hashCode(uniCode);
            existing.universityEmailCodeExpires = expiry;
            existing.universityEmailCodeAttempts = 0;
            existing.personalEmailCodeHash = hashCode(personalCode);
            existing.personalEmailCodeExpires = expiry;
            existing.personalEmailCodeAttempts = 0;
            await existing.save();
            try {
                await Promise.all([
                    sendCode(uniEmail, uniCode, "University email verification"),
                    sendCode(privateEmail, personalCode, "Personal email verification")
                ]);
            }
            catch (error) {
                console.error("Verification email delivery failed:", error);
                res.status(502).json({
                    message: "Your existing unverified account was preserved, but email delivery failed. Fix SMTP and request new codes."
                });
                return;
            }
            res.status(200).json({
                message: "Existing unverified registration found. New verification codes have been sent.",
                userId: String(existing._id)
            });
            return;
        }
        // 5. No existing account: create a new one
        const uniCode = generateCode();
        const personalCode = generateCode();
        const expiry = new Date(Date.now() + CODE_TTL_MS);
        user = await User.create({
            name: name.trim(),
            universityEmail: uniEmail,
            personalEmail: privateEmail,
            password: await bcrypt.hash(password, 12),
            role: "student",
            universityEmailVerified: false,
            personalEmailVerified: false,
            universityEmailCodeHash: hashCode(uniCode),
            universityEmailCodeExpires: expiry,
            universityEmailCodeAttempts: 0,
            personalEmailCodeHash: hashCode(personalCode),
            personalEmailCodeExpires: expiry,
            personalEmailCodeAttempts: 0,
            universityName: typeof universityName === "string"
                ? universityName.trim()
                : undefined,
            course: typeof course === "string"
                ? course.trim()
                : undefined,
            graduationDate: typeof graduationDate === "string" &&
                !Number.isNaN(Date.parse(graduationDate))
                ? new Date(graduationDate)
                : undefined
        });
        try {
            await Promise.all([
                sendCode(uniEmail, uniCode, "University email verification"),
                sendCode(privateEmail, personalCode, "Personal email verification")
            ]);
        }
        catch (error) {
            console.error("Verification email delivery failed:", error);
            res.status(502).json({
                message: "Account created, but email delivery failed. Fix SMTP and request new codes.",
                userId: String(user._id)
            });
            return;
        }
        res.status(201).json({
            message: "Account created. Verify both email addresses to continue.",
            userId: String(user._id)
        });
    }
    catch (error) {
        if (error?.code === 11000) {
            res.status(409).json({
                message: "One or both emails are already registered. Check the existing account."
            });
            return;
        }
        console.error("Registration error:", error);
        res.status(500).json({
            message: "Registration failed"
        });
    }
};
// 2. VERIFY ONE EMAIL
export const verifyEmail = async (req, res) => {
    try {
        const { emailType, email, code } = req.body;
        if ((emailType !== "university" && emailType !== "personal") ||
            typeof email !== "string" ||
            typeof code !== "string" ||
            !/^\d{6}$/.test(code)) {
            res.status(400).json({
                message: "Provide emailType, email and a six-digit code"
            });
            return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        const isUni = emailType === "university";
        const user = await User.findOne(isUni
            ? { universityEmail: normalizedEmail }
            : { personalEmail: normalizedEmail });
        if (!user) {
            res.status(400).json({
                message: "Invalid email or verification code"
            });
            return;
        }
        if (isUni ? user.universityEmailVerified : user.personalEmailVerified) {
            res.status(200).json({ message: "Email already verified" });
            return;
        }
        const storedHash = isUni
            ? user.universityEmailCodeHash
            : user.personalEmailCodeHash;
        const expiresAt = isUni
            ? user.universityEmailCodeExpires
            : user.personalEmailCodeExpires;
        if (!storedHash ||
            !expiresAt ||
            expiresAt.getTime() <= Date.now() ||
            !codeMatches(code, storedHash)) {
            res.status(400).json({
                message: "Invalid or expired verification code"
            });
            return;
        }
        if (isUni) {
            user.universityEmailVerified = true;
            user.universityEmailCodeHash = undefined;
            user.universityEmailCodeExpires = undefined;
        }
        else {
            user.personalEmailVerified = true;
            user.personalEmailCodeHash = undefined;
            user.personalEmailCodeExpires = undefined;
        }
        await user.save();
        res.status(200).json({
            message: "Email verified successfully",
            universityEmailVerified: user.universityEmailVerified,
            personalEmailVerified: user.personalEmailVerified
        });
    }
    catch (error) {
        console.error("Email verification error:", error);
        res.status(500).json({ message: "Email verification failed" });
    }
};
// 3. RESEND VERIFICATION CODE
export const resendVerificationCode = async (req, res) => {
    try {
        const { emailType, email } = req.body;
        if ((emailType !== "university" && emailType !== "personal") ||
            typeof email !== "string") {
            res.status(400).json({
                message: "Provide emailType and email"
            });
            return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        const isUni = emailType === "university";
        const user = await User.findOne(isUni
            ? { universityEmail: normalizedEmail }
            : { personalEmail: normalizedEmail });
        // Use the same outward response to reduce account enumeration.
        const genericMessage = "If the account needs verification, a new code will be sent.";
        if (!user) {
            res.status(200).json({ message: genericMessage });
            return;
        }
        if (isUni ? user.universityEmailVerified : user.personalEmailVerified) {
            res.status(200).json({ message: genericMessage });
            return;
        }
        const code = generateCode();
        if (isUni) {
            user.universityEmailCodeHash = hashCode(code);
            user.universityEmailCodeExpires = new Date(Date.now() + CODE_TTL_MS);
        }
        else {
            user.personalEmailCodeHash = hashCode(code);
            user.personalEmailCodeExpires = new Date(Date.now() + CODE_TTL_MS);
        }
        await user.save();
        try {
            await sendCode(normalizedEmail, code, "Email verification");
        }
        catch (error) {
            console.error("Resend email failed:", error);
            res.status(502).json({
                message: "Could not send the email. Please try again later."
            });
            return;
        }
        res.status(200).json({ message: genericMessage });
    }
    catch (error) {
        console.error("Resend code error:", error);
        res.status(500).json({ message: "Could not resend verification code" });
    }
};
// 4. LOGIN
export const loginUser = async (req, res) => {
    try {
        const { universityEmail, password } = req.body;
        if (typeof universityEmail !== "string" ||
            typeof password !== "string") {
            res.status(400).json({
                message: "University email and password are required"
            });
            return;
        }
        const user = await User.findOne({
            universityEmail: universityEmail.trim().toLowerCase()
        }).select("+password");
        if (!user || !(await bcrypt.compare(password, user.password))) {
            res.status(401).json({ message: "Invalid email or password" });
            return;
        }
        if (!user.universityEmailVerified ||
            !user.personalEmailVerified) {
            res.status(403).json({
                message: "Verify both email addresses before logging in",
                universityEmailVerified: user.universityEmailVerified,
                personalEmailVerified: user.personalEmailVerified
            });
            return;
        }
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) {
            throw new Error("JWT_SECRET must be configured with a strong secret");
        }
        const token = jwt.sign({ sub: String(user._id) }, secret, { expiresIn: "1d", issuer: "afterUniversity" });
        res.status(200).json({
            message: "Login successful",
            token,
            user: publicUser(user)
        });
    }
    catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Login failed" });
    }
};
// 5. FORGOT PASSWORD
export const forgotPassword = async (req, res) => {
    try {
        const { personalEmail } = req.body;
        if (typeof personalEmail !== "string") {
            res.status(400).json({ message: "Personal email is required" });
            return;
        }
        const email = personalEmail.trim().toLowerCase();
        if (!isValidEmail(email)) {
            res.status(400).json({ message: "Enter a valid email address" });
            return;
        }
        const user = await User.findOne({
            personalEmail: email,
            personalEmailVerified: true
        });
        const genericMessage = "If a verified account exists, a reset code will be sent.";
        if (!user) {
            res.status(200).json({ message: genericMessage });
            return;
        }
        const code = generateCode();
        user.resetPasswordCodeHash = hashCode(code);
        user.resetPasswordCodeExpires = new Date(Date.now() + CODE_TTL_MS);
        await user.save();
        try {
            await sendCode(email, code, "Password reset");
        }
        catch (error) {
            console.error("Password reset email failed:", error);
            user.resetPasswordCodeHash = undefined;
            user.resetPasswordCodeExpires = undefined;
            await user.save();
            res.status(502).json({
                message: "Could not send the reset email. Try again later."
            });
            return;
        }
        res.status(200).json({ message: genericMessage });
    }
    catch (error) {
        console.error("Forgot password error:", error);
        res.status(500).json({ message: "Could not process password reset" });
    }
};
// 6. RESET PASSWORD
export const resetPassword = async (req, res) => {
    try {
        const { personalEmail, code, newPassword } = req.body;
        if (typeof personalEmail !== "string" ||
            typeof code !== "string" ||
            !/^\d{6}$/.test(code) ||
            typeof newPassword !== "string") {
            res.status(400).json({
                message: "Provide personal email, reset code and new password"
            });
            return;
        }
        if (newPassword.length < 8 || newPassword.length > 72) {
            res.status(400).json({
                message: "Password must be between 8 and 72 characters"
            });
            return;
        }
        const user = await User.findOne({
            personalEmail: personalEmail.trim().toLowerCase(),
            personalEmailVerified: true
        }).select("+password");
        if (!user) {
            res.status(400).json({
                message: "Invalid or expired reset code"
            });
            return;
        }
        const storedHash = user.resetPasswordCodeHash;
        const expiresAt = user.resetPasswordCodeExpires;
        if (!storedHash ||
            !expiresAt ||
            expiresAt.getTime() <= Date.now() ||
            !codeMatches(code, storedHash)) {
            res.status(400).json({
                message: "Invalid or expired reset code"
            });
            return;
        }
        user.password = await bcrypt.hash(newPassword, 12);
        user.resetPasswordCodeHash = undefined;
        user.resetPasswordCodeExpires = undefined;
        await user.save();
        res.status(200).json({
            message: "Password reset successfully. Please log in again."
        });
    }
    catch (error) {
        console.error("Reset password error:", error);
        res.status(500).json({ message: "Could not reset password" });
    }
};
// 7. GET CURRENT USER
export const getMe = async (req, res) => {
    try {
        const userId = req.auth?.userId;
        if (!userId) {
            res.status(401).json({ message: "Not authenticated" });
            return;
        }
        const user = await User.findById(userId);
        if (!user) {
            res.status(404).json({ message: "User not found" });
            return;
        }
        res.status(200).json({ user: publicUser(user) });
    }
    catch (error) {
        console.error("Get current user error:", error);
        res.status(500).json({ message: "Could not retrieve user" });
    }
};
//# sourceMappingURL=authControllers.js.map