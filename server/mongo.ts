import mongoose from "mongoose";

let pendingConnection: Promise<typeof mongoose> | null = null;

export async function connectMongo() {
  if (mongoose.connection.readyState === 1) return mongoose;
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("MONGODB_URI is not configured. Add it to .env before starting the server.");
  if (!pendingConnection) {
    pendingConnection = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
      .catch(error => { pendingConnection = null; throw error; });
  }
  return pendingConnection;
}
