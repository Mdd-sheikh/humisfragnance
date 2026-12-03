import jwt from "jsonwebtoken";

// Guards admin-panel routes. Only tokens issued by POST /api/admin/login
// (which carry role: "admin") pass; normal customer tokens are rejected.
export const ADMIN_SECRET = () => process.env.ADMIN_JWT_SECRET || process.env.SECRET_KEY;

const adminAuth = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ success: false, message: "Admin login required" });
        }

        const decoded = jwt.verify(token, ADMIN_SECRET());
        if (decoded.role !== "admin") {
            return res.status(403).json({ success: false, message: "Admin access only" });
        }

        req.admin = decoded;
        next();
    } catch {
        return res.status(401).json({ success: false, message: "Session expired. Please sign in again." });
    }
};

export default adminAuth;
