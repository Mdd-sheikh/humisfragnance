import express from "express";
import adminAuth from "../middleware/adminAuth.js";
import {
    getPublicCoupons,
    listCoupons,
    createCoupon,
    updateCoupon,
    deleteCoupon,
} from "../controller/couponController.js";

const couponRouter = express.Router();

// Public: offers shown on the cart page
couponRouter.get("/public", getPublicCoupons);

// Admin
couponRouter.get("/", adminAuth, listCoupons);
couponRouter.post("/", adminAuth, createCoupon);
couponRouter.put("/:id", adminAuth, updateCoupon);
couponRouter.delete("/:id", adminAuth, deleteCoupon);

export default couponRouter;
