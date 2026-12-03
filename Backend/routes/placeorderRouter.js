import express from 'express';
import { createOrder, verifyPayment, getUserOrders, getAllOrders, getOrderTracking, quoteOrder } from '../controller/orderController.js';
import Auth from '../middleware/Auth.js';
import adminAuth from '../middleware/adminAuth.js';


const placeorderRouter = express.Router();

placeorderRouter.post('/quote', quoteOrder);
placeorderRouter.post('/placeorder', Auth, createOrder);
placeorderRouter.post('/verifypayment', Auth, verifyPayment);
placeorderRouter.get("/getorders", Auth, getUserOrders);
placeorderRouter.get("/getuserorders", Auth, getUserOrders);
placeorderRouter.get("/getAllOrders", adminAuth, getAllOrders)
placeorderRouter.get("/getOrderTracking", Auth, getOrderTracking);
placeorderRouter.get("/:orderId/tracking", Auth, getOrderTracking); // used by the storefront order page


export default placeorderRouter;