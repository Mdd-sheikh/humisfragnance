import express from "express";
import multer from "multer";
import Auth from "../middleware/Auth.js";
import {
    getMe,
    updateProfile,
    changePassword,
    updatePreferences,
    deleteAccount,
    getWishlist,
    addToWishlist,
    removeFromWishlist,
} from "../controller/accountController.js";

const accountRouter = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1 } });

// avatar upload errors (too big etc.) come back as a clean 400 instead of a stack trace
const avatarUpload = (req, res, next) =>
    upload.single("avatar")(req, res, (err) => {
        if (err) return res.status(400).json({ success: false, message: "Profile photo must be under 4 MB." });
        next();
    });

accountRouter.use(Auth);

accountRouter.get("/me", getMe);
accountRouter.put("/profile", avatarUpload, updateProfile);
accountRouter.put("/password", changePassword);
accountRouter.put("/preferences", updatePreferences);
accountRouter.delete("/", deleteAccount);

accountRouter.get("/wishlist", getWishlist);
accountRouter.post("/wishlist/:productId", addToWishlist);
accountRouter.delete("/wishlist/:productId", removeFromWishlist);

export default accountRouter;
