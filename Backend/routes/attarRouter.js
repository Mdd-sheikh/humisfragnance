import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import { upload,createAttarproduct,
    getAttarproduct,
    getSingleAttarproduct,
    updateAttarproduct,
    deleteAttarproduct,getAllAttarproduct } from "../controller/attarController.js";


const Attarrouter = express.Router();

Attarrouter.post("/create", adminAuth, upload.array("images", 5), createAttarproduct);
Attarrouter.get("/get", getAttarproduct);
Attarrouter.get("/getallatter", adminAuth, getAllAttarproduct);
Attarrouter.get("/:id", getSingleAttarproduct);
// Admin-only writes: require the admin token from POST /api/admin/login.
Attarrouter.put("/:id", adminAuth, upload.array("images", 5), updateAttarproduct);
Attarrouter.delete("/:id", adminAuth, deleteAttarproduct);

export default Attarrouter;