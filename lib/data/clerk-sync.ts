import "server-only";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import ClerkSync from "@/database/clerk-sync.model";
import User from "@/database/user.model";
import { connectToDatabase } from "../mongoose";
import type { CreateUserParams } from "../actions/shared.types";

type Change =
  | { type: "delete"; clerkId: string }
  | { type: "sync"; clerkId: string; profile: CreateUserParams; updatedAtMs: number };

export async function syncClerkUser(change: Change) {
  await connectToDatabase();
  const { clerkId } = change;
  const key = createHash("sha256").update(clerkId).digest("hex");
  // Initialize outside the transaction so first deliveries share a lock record.
  await ClerkSync.updateOne({ _id: key }, { $setOnInsert: { deleted: false } }, { upsert: true });
  await mongoose.connection.transaction(async (session) => {
    const state = await ClerkSync.findById(key).session(session).orFail();
    if (state.deleted) return;
    if (change.type === "sync") {
      if (state.updatedAtMs >= change.updatedAtMs) return;
      state.updatedAtMs = change.updatedAtMs;
      await state.save({ session });
      await User.updateOne({ clerkId }, { $set: change.profile }, { upsert: true, session, runValidators: true });
      return;
    }
    state.deleted = true;
    await state.save({ session });
    const user = await User.findOne({ clerkId }).session(session);
    if (!user) return;
    const anonymousId = `deleted-${user._id}`;
    await User.updateOne({ _id: user._id, clerkId }, {
      $set: {
        deletedAt: new Date(), name: "Deleted user", clerkId: anonymousId, username: anonymousId,
        email: `${anonymousId}@deleted.invalid`, picture: "/assets/icons/avatar.svg", saved: [],
      },
      $unset: { password: "", bio: "", location: "", portfolioWebsite: "" },
    }, { session });
  });
}
