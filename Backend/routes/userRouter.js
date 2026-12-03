import express from 'express'
import { createUser, loginUser, googleLogin } from '../controller/userController.js';

const UserRouter = express.Router();

UserRouter.post("/register", createUser);
UserRouter.post("/login", loginUser);
UserRouter.post("/google", googleLogin);


export default UserRouter; 