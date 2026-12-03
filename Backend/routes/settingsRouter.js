import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import { getSeason, setSeason } from "../controller/settingsController.js";

const settingsRouter = express.Router();

settingsRouter.get("/season", getSeason); // public: the storefront reads it
settingsRouter.put("/season", adminAuth, setSeason); // admin: switch the seasonal edit

export default settingsRouter;
