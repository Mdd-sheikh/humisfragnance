import mongoose from "mongoose";

const profileSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    // Not unique and no longer written by the app: the login email lives on the User document.
    // (A unique index here made saving a profile fail with a duplicate-key error whenever an old
    // profile record already held the same email.)
    email: { type: String, trim: true },
    phone: { type: String },
    dob: { type: Date },
    gender: { type: String },
    avatarUrl: { type: String },
    avatarPublicId: { type: String },
}, { timestamps: true });

const Profile = mongoose.model("Profile", profileSchema); 
export default Profile; 