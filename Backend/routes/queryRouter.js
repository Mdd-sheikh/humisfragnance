import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import {
    createQuery,
    getQueries,
    updateQueryStatus,
    deleteQuery,
} from "../controller/queryController.js";

const queryRouter = express.Router();

// Public: the shop's contact form
queryRouter.post("/create", createQuery);

// Admin panel (requires admin login)
queryRouter.get("/getall", adminAuth, getQueries);
queryRouter.patch("/:id/status", adminAuth, updateQueryStatus);
queryRouter.delete("/:id", adminAuth, deleteQuery);

export default queryRouter;
