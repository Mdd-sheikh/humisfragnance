import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import { getSeason, setSeason, getEffects, setEffects } from "../controller/settingsController.js";

const settingsRouter = express.Router();

settingsRouter.get("/season", getSeason); // public: the storefront reads it
settingsRouter.put("/season", adminAuth, setSeason); // admin: switch the seasonal edit

settingsRouter.get("/effects", getEffects); // public: which falling effect to draw (snow / summer / none)
settingsRouter.put("/effects", adminAuth, setEffects); // admin: choose the effect and how heavy it is

export default settingsRouter;
