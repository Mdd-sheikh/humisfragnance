import express from "express";
import { adminLogin, adminMe } from "../controller/adminController.js";
import adminAuth from "../middleware/adminAuth.js";

const adminRouter = express.Router();

adminRouter.post("/login", adminLogin);
adminRouter.get("/me", adminAuth, adminMe);

export default adminRouter;
