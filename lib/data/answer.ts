import Question from "@/database/question.model";
import "server-only";
import { listing } from "@/lib/action-schemas";

import { connectToDatabase } from "../mongoose";
import { GetAnswersParams } from "../actions/shared.types";
import Answer from "@/database/answer.model";
import User from "@/database/user.model";

export async function getAnswers(params: GetAnswersParams) {
  try {
    await connectToDatabase();

    const { questionId, sortBy = "score" } = params;
    const {
      page = 1,
      pageSize = 10,
    } = listing.parse(params);

    const skipAmount = (page - 1) * pageSize;

    const parent = await Question.findById(questionId).select("acceptedAnswer");
    if (!parent) return { answers: [], isNextAnswer: false };
    const sort: Record<string, 1 | -1> = { accepted: -1 };
    if (sortBy === "recent" || sortBy === "old") sort.createdAt = sortBy === "recent" ? -1 : 1;
    else if (sortBy === "score") sort.score = -1;
    else sort.upvoteCount = sortBy === "lowestUpvotes" ? 1 : -1;
    sort._id = 1;
    const totalAnswers = await Answer.countDocuments({ question: parent._id });
    const answers = await Answer.aggregate([
      { $match: { question: parent._id } },
      { $set: {
        accepted: { $eq: ["$_id", parent.acceptedAnswer ?? null] },
        score: { $subtract: ["$upvoteCount", "$downvoteCount"] },
      } },
      { $sort: sort }, { $skip: skipAmount }, { $limit: pageSize },
    ]);
    await User.populate(answers, { path: "author", model: User, select: "_id clerkId name picture" });

    // Check if there are more answers beyond the current set
    const isNextAnswer = totalAnswers > skipAmount + answers.length;

    return { answers, isNextAnswer };
  } catch (error) {
    console.error("Error fetching answers:", error);
    throw error;
  }
}
