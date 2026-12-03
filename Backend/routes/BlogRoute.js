import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import {
    getAllPosts,
    getPostBySlug,
    createPost,
    updatePost,
    deletePost,
    getAdminPosts,
    upload,
} from "../controller/BlogController.js";
import Auth from "../middleware/Auth.js";

const BlogRoute = express.Router();

const MAX_IMAGES = 6; // must match MAX_IMAGES in BlogController.js

// GET all posts (supports ?published=true&category=News&featured=true&page=1&limit=10)
BlogRoute.get("/getallposts", getAllPosts);

// ADMIN: all posts incl. drafts + stats
BlogRoute.get("/admin/all", adminAuth, getAdminPosts);

// GET single post by slug
BlogRoute.get("/get/:slug", getPostBySlug);

// CREATE post — Auth checked first, then multer parses the multipart images
BlogRoute.post("/create", adminAuth, upload.array("images", MAX_IMAGES), createPost);

// UPDATE post
BlogRoute.put("/update/:slug", adminAuth, upload.array("images", MAX_IMAGES), updatePost);

// DELETE post
BlogRoute.delete("/delete/:slug", adminAuth, deletePost);

export default BlogRoute;