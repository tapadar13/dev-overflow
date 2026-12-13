"use server";

import { searchPattern } from "@/lib/search-pattern";
import * as input from "../action-schemas";
import { limitSearch } from "@/lib/search-limit";
import { limitRequest } from "../limits";

import { requireClerkUserId, requireMongoUser } from "../session";
import User from "@/database/user.model";
import Question from "@/database/question.model";
import Tag from "@/database/tag.model";
import { connectToDatabase } from "../mongoose";
import { GetSavedQuestionsParams, ToggleSaveQuestionParams, UpdateProfileParams } from "./shared.types";
import { revalidatePath } from "next/cache";
import { FilterQuery } from "mongoose";
import { updateUser } from "../data/user";

export async function toggleSaveQuestion(params: ToggleSaveQuestionParams) {
  const user = await requireMongoUser();
  await limitRequest("toggleSaveQuestion", String(user._id), 10, 50);
  try {

    const { questionId, path } = input.questionTarget.parse(params);

    if (!(await Question.exists({ _id: questionId }))) throw new Error("Question unavailable");
    const isQuestionSaved = user.saved.includes(questionId);

    if (isQuestionSaved) {
      // Remove the question from the saved list
      await User.findByIdAndUpdate(
        user._id,
        { $pull: { saved: questionId } },
        { new: true }
      );
    } else {
      // Add the question to the saved list
      await User.findByIdAndUpdate(
        user._id,
        { $addToSet: { saved: questionId } },
        { new: true }
      );
    }

    revalidatePath(path);
  } catch (error) {
    console.error("Error toggling saved question:", error);
    throw error;
  }
}

export async function getSavedQuestions(params: GetSavedQuestionsParams) {
  const clerkId = await requireClerkUserId();
  try {
    await connectToDatabase();

    const { searchQuery, filter, page = 1, pageSize = 20 } = input.listing.parse(params);
    if (searchQuery) await limitSearch();

    const skipAmount = (page - 1) * pageSize;

    const query: FilterQuery<typeof Question> = searchQuery
      ? { title: { $regex: new RegExp(searchPattern(searchQuery), "i") } }
      : {};

    let sortOptions = {};

    switch (filter) {
      case "most_recent":
        sortOptions = { createdAt: -1 };
        break;

      case "oldest":
        sortOptions = { createdAt: 1 };
        break;

      case "most_voted":
        sortOptions = { upvoteCount: -1, _id: 1 };
        break;

      case "most_viewed":
        sortOptions = { views: -1 };
        break;

      case "most_answered":
        sortOptions = { answers: -1 };
        break;

      default:
        break;
    }

    const user = await User.findOne({ clerkId }).populate({
      path: "saved",
      match: query,
      options: {
        sort: sortOptions,
        skip: skipAmount,
        limit: pageSize + 1,
      },
      populate: [
        { path: "tags", model: Tag, select: "_id name" },
        { path: "author", model: User, select: "_id clerkId name picture" },
      ],
    });

    if (!user) {
      throw new Error("User not found");
    }

    const isNext = user.saved.length > pageSize;

    // Extract the saved questions from the user
    const savedQuestions = user.saved.slice(0, pageSize);

    return { questions: savedQuestions, isNext };
  } catch (error) {
    console.error("Error fetching saved questions:", error);
    throw error;
  }
}

export async function updateProfile(params: UpdateProfileParams) {
  const clerkId = await requireClerkUserId();
  await limitRequest("updateProfile", clerkId, 10, 50);
  const { updateData, path } = input.profile.parse(params);
  const { name, username, portfolioWebsite, location, bio } = updateData;

  await updateUser({
    clerkId,
    updateData: { name, username, portfolioWebsite, location, bio },
    path,
  });
}
