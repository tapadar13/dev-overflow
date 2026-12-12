import "server-only";
import mongoose, { Types } from "mongoose";
import Question from "@/database/question.model";
import Answer from "@/database/answer.model";
import User from "@/database/user.model";

export async function applyVote(kind: "question" | "answer", postId: string, actor: Types.ObjectId,
  direction: "upvotes" | "downvotes", remove: boolean) {
  const model = kind === "question" ? Question : Answer;
  const voterWeight = kind === "question" ? 1 : 2;

  await mongoose.connection.transaction(async (session) => {
    const post = await model.findById(postId).select("author upvotes downvotes").session(session);
    if (!post) throw new Error("Post unavailable");
    if (post.author.equals(actor)) throw new Error("You cannot vote on your own post");

    const hadUp = post.upvotes.some((id: Types.ObjectId) => id.equals(actor));
    const hadDown = post.downvotes.some((id: Types.ObjectId) => id.equals(actor));
    const up = remove ? hadUp && direction !== "upvotes" : direction === "upvotes";
    const down = remove ? hadDown && direction !== "downvotes" : direction === "downvotes";
    const upDelta = Number(up) - Number(hadUp);
    const downDelta = Number(down) - Number(hadDown);
    if (!upDelta && !downDelta) return;

    for (const [field, delta] of [["upvotes", upDelta], ["downvotes", downDelta]] as const) {
      if (delta) {
        const change = delta > 0 ? { $addToSet: { [field]: actor } } : { $pull: { [field]: actor } };
        await model.updateOne({ _id: postId }, change, { session });
      }
    }
    await User.updateOne({ _id: actor }, { $inc: { reputation: voterWeight * (upDelta - downDelta) } }, { session });
    await User.updateOne({ _id: post.author }, { $inc: { reputation: 10 * upDelta - 2 * downDelta } }, { session });
  });
}
