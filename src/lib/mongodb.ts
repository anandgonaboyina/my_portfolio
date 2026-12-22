import mongoose from "mongoose";

const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || "my_portfolio";

interface MongooseCache {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

declare global {
    var __portfolioMongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__portfolioMongooseCache ?? {
    conn: null,
    promise: null,
};

global.__portfolioMongooseCache = cached;

export function isMongoConfigured(): boolean {
    return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

export async function connectDB(): Promise<typeof mongoose> {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
        throw new Error(
            "Missing MONGODB_URI environment variable. Add it to .env (matching your MongoDB Atlas connection string)."
        );
    }

    if (cached.conn && cached.conn.connection.readyState === 1) {
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(uri, {
                dbName: MONGODB_DB_NAME,
                bufferCommands: false,
                maxPoolSize: 10,
                serverSelectionTimeoutMS: 8000,
            })
            .then((m) => m);
    }

    try {
        cached.conn = await cached.promise;
    } catch (err) {
        cached.promise = null;
        throw err;
    }

    return cached.conn;
}
