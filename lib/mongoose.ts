import mongoose from "mongoose";

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return;
  const uri = process.env.MONGODB_URL;
  if (!uri) throw new Error("Missing MongoDB URL");
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { dbName: "devflow" });
}
