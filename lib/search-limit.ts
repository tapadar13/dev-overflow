import { auth } from "@clerk/nextjs";
import { limitRequest } from "./limits";

export async function limitSearch() {
  const { userId } = auth();
  await limitRequest("search", userId, 30, 120);
}
