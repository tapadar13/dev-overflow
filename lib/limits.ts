import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import mongoose, { Schema } from "mongoose";
import { connectToDatabase } from "./mongoose";

const schema = new Schema({
  _id: String,
  count: { type: Number, required: true },
  expiresAt: { type: Date, expires: 0 },
});
const Counter = mongoose.models.RequestCounter || mongoose.model("RequestCounter", schema);

export class LimitExceeded extends Error {}

export async function consume(key: string, limit: number, windowMs: number) {
  await connectToDatabase();
  const window = Math.floor(Date.now() / windowMs);
  const digest = createHash("sha256").update(key).digest("hex");
  try {
    await Counter.updateOne(
      { _id: `${digest}:${window}`, count: { $lt: limit } },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 2) * windowMs) } },
      { upsert: true }
    );
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      throw new LimitExceeded("Too many requests. Please try again later.");
    }
    throw error;
  }
}

export async function limitRequest(action: string, actor: string | null, perUser: number, perIp: number, windowMs = 60000) {
  const ip = process.env.VERCEL === "1"
    ? (await headers()).get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : "local";
  await consume(`${action}:ip:${ip || "unknown"}`, perIp, windowMs);
  if (actor) await consume(`${action}:user:${actor}`, perUser, windowMs);
}
