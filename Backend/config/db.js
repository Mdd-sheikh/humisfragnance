import mongoose from "mongoose";
import dotenv from 'dotenv'
import { runMigrations } from "../services/migrations.js";

// connect to database 

const connectDb = async (req, res) => {
    try {
        await mongoose.connect(process.env.MONGO_URL, {
            tls: true,
            tlsAllowInvalidCertificates: false,
        })
        console.log("connect to db")
        await runMigrations()

    } catch (error) {
        console.log("not connected", error)
    }
}

export default connectDb;