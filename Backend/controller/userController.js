import Users from "../models/User.js";
import validator from 'validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

export const createUser = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || username.length < 6) {
            return res.status(400).json({ message: "username should be at least 6 characters" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ message: "please give a valid email" });
        }

        const existuser = await Users.findOne({ email });
        if (existuser) {
            return res.status(400).json({ message: "this email already exists" });
        }

        if (!password || password.length < 8) {
            return res.status(400).json({ message: "password should be more than 8 characters" });
        }

        const HashPassword = await bcrypt.hash(password, 10);

        const createUsers = await Users.create({
            username,
            email,
            password: HashPassword
        });

        const token = jwt.sign(
            { id: createUsers._id, email: createUsers.email },
            process.env.SECRET_KEY,
            { expiresIn: "1d" }
        );

        return res.status(201).json({
            message: "user created successfully",
            success: true,
            token
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "failed to register user" });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const Loginuser = await Users.findOne({ email });
        if (!Loginuser) {
            return res.status(400).json({ message: "email does not exist" });
        }

        if (!Loginuser.password) {
            return res.status(400).json({ message: "This account uses Google sign-in. Please continue with Google." });
        }

        const ispassword = await bcrypt.compare(password, Loginuser.password);
        if (!ispassword) {
            return res.status(400).json({ message: "please enter the right password" });
        }

        const token = jwt.sign(
            { id: Loginuser._id, email: Loginuser.email },
            process.env.SECRET_KEY,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            message: "login successfully",
            success: true,
            token
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "login failed" });
    }
};

// Google sign-in: the frontend sends the ID token (credential) from Google Identity Services.
export const googleLogin = async (req, res) => {
    try {
        const { credential } = req.body;
        const clientId = process.env.GOOGLE_CLIENT_ID;

        if (!clientId) {
            return res.status(500).json({ message: "Google login is not configured" });
        }
        if (!credential) {
            return res.status(400).json({ message: "Google credential is missing" });
        }

        // Google verifies signature + expiry for us
        const { data: info } = await axios.get("https://oauth2.googleapis.com/tokeninfo", {
            params: { id_token: credential },
        });

        if (info.aud !== clientId) {
            return res.status(401).json({ message: "Google token was not issued for this app" });
        }
        if (String(info.email_verified) !== "true") {
            return res.status(401).json({ message: "Your Google email is not verified" });
        }

        const email = String(info.email).toLowerCase();
        let user = await Users.findOne({ email });

        if (user) {
            if (!user.googleId) {
                user.googleId = info.sub;
                await user.save();
            }
        } else {
            const base = (info.name || email.split("@")[0]).replace(/\s+/g, " ").trim();
            let username = base.length >= 6 ? base : `${base}${Math.floor(1000 + Math.random() * 9000)}`;
            if (await Users.findOne({ username })) {
                username = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
            }
            user = await Users.create({ username, email, googleId: info.sub });
        }

        const token = jwt.sign(
            { id: user._id, email: user.email },
            process.env.SECRET_KEY,
            { expiresIn: "1d" }
        );

        return res.status(200).json({ message: "login successfully", success: true, token });
    } catch (error) {
        console.error("Google login error:", error.response?.data || error.message);
        return res.status(401).json({ message: "Google sign-in failed" });
    }
};
