import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import { getDashboardData, getAlerts, getCustomers } from "../controller/dashboardController.js";

const dashboardRouter = express.Router();

dashboardRouter.use(adminAuth);
dashboardRouter.get("/", getDashboardData);
dashboardRouter.get("/alerts", getAlerts);
dashboardRouter.get("/customers", getCustomers);

export default dashboardRouter;
