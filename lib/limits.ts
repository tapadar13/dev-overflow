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

async function reserve(key: string, limit: number, expiresAt: Date) {
  await connectToDatabase();
  const _id = createHash("sha256").update(key).digest("hex");
  const filter = { _id, count: { $lt: limit } };
  try {
    await Counter.updateOne(filter, { $inc: { count: 1 }, $setOnInsert: { expiresAt } }, { upsert: true });
  } catch (error) {
    if (!(error instanceof mongoose.mongo.MongoServerError) || error.code !== 11000) throw error;
    // Another instance may have initialized this window concurrently.
    const retry = await Counter.updateOne(filter, { $inc: { count: 1 } });
    if (!retry.modifiedCount) throw new LimitExceeded("Too many requests. Please try again later.");
  }
}

export async function reserveMonthlyAiCall(now = new Date()) {
  const month = now.toISOString().slice(0, 7);
  const reset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  // Reserve one cent per bounded request against a $10 monthly budget.
  await reserve(`ai:monthly:${month}`, 1000, reset);
}

async function consume(key: string, limit: number, windowMs: number) {
  const window = Math.floor(Date.now() / windowMs);
  await reserve(`${key}:${window}`, limit, new Date((window + 1) * windowMs));
}

export async function limitRequest(action: string, actor: string | null, perUser: number, perIp: number, windowMs = 60000) {
  const ip = process.env.VERCEL === "1"
    ? (await headers()).get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : "local";
  await consume(`${action}:ip:${ip || "unknown"}`, perIp, windowMs);
  if (actor) await consume(`${action}:user:${actor}`, perUser, windowMs);
}
