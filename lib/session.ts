import "server-only";

import { auth } from "@clerk/nextjs";
import User from "@/database/user.model";
import { connectToDatabase } from "./mongoose";

export function requireClerkUserId() {
  const { userId } = auth();
  if (!userId) {
    throw new Error("You must be signed in");
  }

  return userId;
}

export async function requireMongoUser() {
  const clerkId = requireClerkUserId();
  await connectToDatabase();

  const user = await User.findOne({ clerkId });
  if (!user) {
    throw new Error("User not found");
  }

  return user;
}
