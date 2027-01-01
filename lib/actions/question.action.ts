
"use server";

import { canonicalTag, tagDescription } from "../tags";
import { searchPattern } from "@/lib/search-pattern";
import { postBody } from "../post-body";
import { revise } from "../revise";
import mongoose from "mongoose";
import { applyVote } from "../votes";
import * as input from "../action-schemas";
import { limitRequest } from "../limits";

import { requireMongoUser } from "../session";
import Question from "@/database/question.model";
import User from "@/database/user.model";
import Tag from "@/database/tag.model";
import {
  CreateQuestionParams,
  DeleteQuestionParams,
  EditQuestionParams,
  QuestionVoteParams,
} from "./shared.types";
import { revalidatePath } from "next/cache";
import Answer from "@/database/answer.model";
import Interaction from "@/database/interaction.model";

export async function createQuestion(params: CreateQuestionParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("createQuestion", String(author), 10, 50);
  try {
    const { title, content, tags, path } = input.createQuestion.parse(params);

    await mongoose.connection.transaction(async (session) => {
      const question = new Question({ title, ...postBody(content), author });
      const tagIds: mongoose.Types.ObjectId[] = [];
      for (const name of new Set(tags.map(canonicalTag))) {
        if (!name) throw new Error("Empty tag");
        const tag = await Tag.findOneAndUpdate(
          { name: { $regex: new RegExp(`^${searchPattern(name)}$`, "i") } },
          { $setOnInsert: { name, description: tagDescription(name) }, $addToSet: { questions: question._id } },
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

    await revise("question", questionId, author, { title, ...postBody(content) });

    revalidatePath(path);
  } catch (error) {
    console.error("Error editing question:", error);
    throw error;
  }
}
