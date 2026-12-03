import mongoose from "mongoose";

/**
 * Small, idempotent clean-ups that run every time the server connects to the database.
 * Each step is safe to run repeatedly and never blocks startup.
 */
export const runMigrations = async () => {
    if (process.env.SKIP_MIGRATIONS === "1") return; // used by local test runs
    try {
        // profiles.email used to be a unique index. That made "save profile" fail with
        // E11000 duplicate key as soon as two profile records shared (or both lacked) an email.
        const profiles = mongoose.connection.db.collection("profiles");
        const indexes = await profiles.indexes().catch(() => []);
        const legacy = indexes.find((i) => i.name === "email_1" && i.unique);
        if (legacy) {
            await profiles.dropIndex("email_1");
            console.log("migration: dropped unique index profiles.email_1");
        }
    } catch (error) {
        console.warn("migration skipped:", error.message);
    }
};
