import "server-only";
import Vote from "@/database/vote.model";

export async function viewerVotes(postType: "answer" | "question", posts: string[], voter?: string) {
  const directions = new Map<string, number>();
  if (!voter || !posts.length) return directions;
  const votes = await Vote.find({ postType, post: { $in: posts }, voter }).select("post direction");
  for (const vote of votes) directions.set(String(vote.post), vote.direction);
  return directions;
}
