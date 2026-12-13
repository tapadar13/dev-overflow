"use server";

import { searchPattern } from "@/lib/search-pattern";
import mongoose from "mongoose";
import { applyVote } from "../votes";
import * as input from "../action-schemas";
import { limitSearch } from "@/lib/search-limit";
import { limitRequest } from "../limits";

import { requireClerkUserId, requireMongoUser } from "../session";
import { connectToDatabase } from "../mongoose";
import Question from "@/database/question.model";
import User from "@/database/user.model";
import Tag from "@/database/tag.model";
import {
  CreateQuestionParams,
  DeleteQuestionParams,
  EditQuestionParams,
  QuestionVoteParams,
  RecommendedParams,
} from "./shared.types";
import { revalidatePath } from "next/cache";
import Answer from "@/database/answer.model";
import Interaction from "@/database/interaction.model";
import { FilterQuery } from "mongoose";

export async function createQuestion(params: CreateQuestionParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("createQuestion", String(author), 10, 50);
  try {
    const { title, content, tags, path } = input.createQuestion.parse(params);

    await mongoose.connection.transaction(async (session) => {
      const question = new Question({ title, content, author });
      const tagIds: mongoose.Types.ObjectId[] = [];
      for (const name of tags) {
        const tag = await Tag.findOneAndUpdate(
          { name: { $regex: new RegExp(`^${searchPattern(name)}$`, "i") } },
          { $setOnInsert: { name }, $addToSet: { questions: question._id } },
          { upsert: true, new: true, session }
        );
        if (!tagIds.some((id) => id.equals(tag._id))) tagIds.push(tag._id);
      }
      question.tags = tagIds;
      await question.save({ session });
      await Interaction.create([{ user: author, action: "ask_question", question: question._id, tags: tagIds }], { session });
      await User.updateOne({ _id: author }, { $inc: { reputation: 5 } }, { session });
    });

    revalidatePath(path);
  } catch (error) {
    console.error("Error creating question:", error);
    throw error;
  }
}

export async function upvoteQuestion(params: QuestionVoteParams) {
  const { _id: actor } = await requireMongoUser();
  await limitRequest("vote", String(actor), 30, 150);
  const { questionId, path, remove } = input.questionVote.parse(params);
  await applyVote("question", questionId, actor, "upvotes", remove);
  revalidatePath(path);
}

export async function downvoteQuestion(params: QuestionVoteParams) {
  const { _id: actor } = await requireMongoUser();
  await limitRequest("vote", String(actor), 30, 150);
  const { questionId, path, remove } = input.questionVote.parse(params);
  await applyVote("question", questionId, actor, "downvotes", remove);
  revalidatePath(path);
}

export async function deleteQuestion(params: DeleteQuestionParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("deleteQuestion", String(author), 10, 50);
  try {
    const { questionId, path } = input.questionTarget.parse(params);

    await mongoose.connection.transaction(async (session) => {
      const deletedAt = new Date();
      const result = await Question.updateOne({ _id: questionId, author }, { $set: { deletedAt } }, { session });
      if (!result.matchedCount) throw new Error("Question unavailable");
      await Answer.updateMany({ question: questionId }, { $set: { deletedAt } }, { session });
      await Tag.updateMany({ questions: questionId }, { $pull: { questions: questionId } }, { session });
      await User.updateMany({ saved: questionId }, { $pull: { saved: questionId } }, { session });
    });

    revalidatePath(path);
  } catch (error) {
    console.error("Error deleting question:", error);
    throw error;
  }
}

export async function editQuestion(params: EditQuestionParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("editQuestion", String(author), 10, 50);
  try {
    const { questionId, title, content, path } = input.editQuestion.parse(params);

    const result = await Question.updateOne({ _id: questionId, author }, { title, content });
    if (!result.matchedCount) throw new Error("Question unavailable");

    revalidatePath(path);
  } catch (error) {
    console.error("Error editing question:", error);
    throw error;
  }
}

export async function getRecommendedQuestions(params: RecommendedParams) {
  const userId = await requireClerkUserId();
  try {
    await connectToDatabase();

    const { page = 1, pageSize = 20, searchQuery } = input.listing.parse(params);
    if (searchQuery) await limitSearch();

    // find user
    const user = await User.findOne({ clerkId: userId });

    if (!user) {
      throw new Error("user not found");
    }

    const skipAmount = (page - 1) * pageSize;

    // Find the user's interactions
    const userInteractions = await Interaction.find({ user: user._id })
      .populate("tags")
      .exec();

    // Extract tags from user's interactions
    const userTags = userInteractions.reduce((tags, interaction) => {
      if (interaction.tags) {
        tags = tags.concat(interaction.tags);
      }
      return tags;
    }, []);

    // Get distinct tag IDs from user's interactions
    const distinctUserTagIds = [
      ...new Set(userTags.map((tag: any) => tag._id)),
    ];

    const query: FilterQuery<typeof Question> = {
      $and: [
        { tags: { $in: distinctUserTagIds } }, // Questions with user's tags
        { author: { $ne: user._id } }, // Exclude user's own questions
      ],
    };

    if (searchQuery) {
      query.$or = [
        { title: { $regex: searchPattern(searchQuery), $options: "i" } },
        { content: { $regex: searchPattern(searchQuery), $options: "i" } },
      ];
    }

    const totalQuestions = await Question.countDocuments(query);

    const recommendedQuestions = await Question.find(query)
      .populate({
        path: "tags",
        model: Tag,
      })
      .populate({
        path: "author",
        model: User,
      })
      .skip(skipAmount)
      .limit(pageSize);

    const isNext = totalQuestions > skipAmount + recommendedQuestions.length;

    return { questions: recommendedQuestions, isNext };
  } catch (error) {
    console.error("Error getting recommended questions:", error);
    throw error;
  }
}
