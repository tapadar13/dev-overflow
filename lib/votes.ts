import "server-only";
import mongoose, { Types } from "mongoose";
import Vote from "@/database/vote.model";
import Question from "@/database/question.model";
import Answer from "@/database/answer.model";
import User from "@/database/user.model";

export async function applyVote(kind: "question" | "answer", postId: string, actor: Types.ObjectId,
  direction: "upvotes" | "downvotes", remove: boolean) {
  const model = kind === "question" ? Question : Answer;
  const voterWeight = kind === "question" ? 1 : 2;

  await mongoose.connection.transaction(async (session) => {
    const post = await model.findById(postId).select("author").session(session);
    if (!post) throw new Error("Post unavailable");
    if (post.author.equals(actor)) throw new Error("You cannot vote on your own post");

    const key = { postType: kind, post: post._id, voter: actor };
    const previous = await Vote.findOne(key).session(session);
    const before = previous?.direction ?? 0;
    const requested = direction === "upvotes" ? 1 : -1;
    if (remove && before !== requested) return;
    const after = remove ? 0 : requested;
    if (before === after) return;

    const upDelta = Number(after === 1) - Number(before === 1);
    const downDelta = Number(after === -1) - Number(before === -1);
    // Write the post first so concurrent transactions serialize on its counters.
    await model.updateOne({ _id: postId }, {
      $inc: { upvoteCount: upDelta, downvoteCount: downDelta },
    }, { session });
    if (after) {
      await Vote.updateOne(key, { $set: { direction: after } }, { upsert: true, session });
    } else {
      await Vote.deleteOne(key, { session });
    }
    await User.updateOne({ _id: actor }, { $inc: { reputation: voterWeight * (upDelta - downDelta) } }, { session });
    await User.updateOne({ _id: post.author }, { $inc: { reputation: 10 * upDelta - 2 * downDelta } }, { session });
  });
}
