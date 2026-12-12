import { auth } from "@clerk/nextjs/server";
import { limitRequest } from "./limits";

export async function limitSearch() {
  const { userId } = await auth();
  await limitRequest("search", userId, 30, 120);
}
