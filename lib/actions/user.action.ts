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
import { PipelineStage } from "mongoose";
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

    const user = await User.findOne({ clerkId }).select("saved");
    if (!user) throw new Error("User not found");

    const pipeline: PipelineStage[] = [{ $match: {
      _id: { $in: user.saved },
      ...(searchQuery && { title: { $regex: searchPattern(searchQuery), $options: "i" } }),
    } }];
    const sorts: Record<string, Record<string, 1 | -1>> = {
      most_recent: { createdAt: -1 },
      oldest: { createdAt: 1 },
      most_voted: { upvoteCount: -1 },
      most_viewed: { views: -1 },
      most_answered: { answerCount: -1 },
    };
    if (filter === "most_answered") pipeline.push({ $set: { answerCount: { $size: "$answers" } } });
    pipeline.push({ $sort: { ...(sorts[filter ?? ""] ?? { createdAt: -1 }), _id: 1 } },
      { $skip: skipAmount }, { $limit: pageSize + 1 });
    const pageRows = await Question.aggregate(pipeline);
    const isNext = pageRows.length > pageSize;
    const savedQuestions = await Question.populate(pageRows.slice(0, pageSize), [
      { path: "tags", model: Tag, select: "_id name" },
      { path: "author", model: User, select: "_id clerkId name picture" },
    ]);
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
