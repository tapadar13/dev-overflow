import "server-only";
import { listing } from "@/lib/action-schemas";

import { connectToDatabase } from "../mongoose";
import { GetAnswersParams } from "../actions/shared.types";
import Answer from "@/database/answer.model";
import User from "@/database/user.model";

export async function getAnswers(params: GetAnswersParams) {
  try {
    await connectToDatabase();

    const { questionId, sortBy = "highestUpvotes" } = params;
    const {
      page = 1,
      pageSize = 10,
    } = listing.parse(params);

    const skipAmount = (page - 1) * pageSize;

    let sortOptions = {};

    switch (sortBy) {
      case "highestUpvotes":
        sortOptions = { upvoteCount: -1, _id: 1 };
        break;
      case "lowestUpvotes":
        sortOptions = { upvoteCount: 1, _id: 1 };
        break;
      case "recent":
        sortOptions = { createdAt: -1 };
        break;
      case "old":
        sortOptions = { createdAt: 1 };
        break;
      default:
        break;
    }

    // Calculate the number of posts to skip based on the page number and page size.
    const totalAnswers = await Answer.countDocuments({ question: questionId });

    const answers = await Answer.find({ question: questionId })
      .populate({
        path: "author",
        model: User,
        select: "_id clerkId name picture",
      })
      .sort(sortOptions)
      .skip(skipAmount)
      .limit(pageSize);

    // Check if there are more answers beyond the current set
    const isNextAnswer = totalAnswers > skipAmount + answers.length;

    return { answers, isNextAnswer };
  } catch (error) {
    console.error("Error fetching answers:", error);
    throw error;
  }
}
