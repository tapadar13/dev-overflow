import "server-only";

import { auth } from "@clerk/nextjs/server";
import User from "@/database/user.model";
import { connectToDatabase } from "./mongoose";

export async function requireClerkUserId() {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("You must be signed in");
  }

  return userId;
}

export async function requireMongoUser() {
  const clerkId = await requireClerkUserId();
  await connectToDatabase();

  const user = await User.findOne({ clerkId, deletedAt: null });
  if (!user) {
    throw new Error("User not found");
  }

  return user;
}
