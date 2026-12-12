import jwt from "jsonwebtoken";
import User from "../models/User.js";
export const authenticateToken = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;
        if (!authorization?.startsWith("Bearer ")) {
            res.status(401).json({
                message: "Authentication required"
            });
            return;
        }
        const token = authorization.slice(7).trim();
        if (!token) {
            res.status(401).json({
                message: "Authentication required"
            });
            return;
        }
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) {
            console.error("JWT_SECRET is missing or too short");
            res.status(500).json({
                message: "Authentication service is not configured"
            });
            return;
        }
        let decoded;
        try {
            decoded = jwt.verify(token, secret, {
                issuer: "afterUniversity",
                algorithms: ["HS256"]
            });
        }
        catch {
            res.status(401).json({
                message: "Invalid or expired token"
            });
            return;
        }
        if (typeof decoded === "string" ||
            typeof decoded.sub !== "string" ||
            !Number.isInteger(decoded.authVersion) ||
            decoded.authVersion < 0) {
            res.status(401).json({
                message: "Invalid token"
            });
            return;
        }
        const payload = decoded;
        const user = await User.findById(payload.sub)
            .select("_id authVersion")
            .lean();
        if (!user || user.authVersion !== payload.authVersion) {
            res.status(401).json({
                message: "Session expired. Please log in again."
            });
            return;
        }
        req.auth = {
            userId: String(user._id),
            authVersion: user.authVersion
        };
        next();
    }
    catch (error) {
        console.error("Authentication middleware error:", error);
        res.status(500).json({
            message: "Authentication failed"
        });
    }
};
//# sourceMappingURL=authMiddleware.js.map