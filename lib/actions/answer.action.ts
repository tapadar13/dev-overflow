"use server";

import { postBody } from "../post-body";
import { revise } from "../revise";
import mongoose from "mongoose";
import { applyVote } from "../votes";
import * as input from "../action-schemas";
import { limitRequest } from "../limits";

import { requireMongoUser } from "../session";
import { revalidatePath } from "next/cache";
import { AnswerVoteParams, CreateAnswerParams, DeleteAnswerParams } from "./shared.types";
import Answer from "@/database/answer.model";
import Question from "@/database/question.model";
import Interaction from "@/database/interaction.model";
import User from "@/database/user.model";

export async function createAnswer(params: CreateAnswerParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("createAnswer", String(author), 10, 50);
  try {
    const { content, question, path } = input.createAnswer.parse(params);

    await mongoose.connection.transaction(async (session) => {
      const answer = new Answer({ ...postBody(content), author, question });
      const parent = await Question.findByIdAndUpdate(question,
        { $push: { answers: answer._id } }, { new: true, session });
      if (!parent) throw new Error("Question unavailable");
      await answer.save({ session });
      await Interaction.create([{
        user: author, action: "answer", question, answer: answer._id, tags: parent.tags,
      }], { session });
      await User.updateOne({ _id: author }, { $inc: { reputation: 10 } }, { session });
    });

    revalidatePath(path);
  } catch (error) {
    console.error("Error creating answer:", error);
    throw error;
  }
}

export async function upvoteAnswer(params: AnswerVoteParams) {
  const { _id: actor } = await requireMongoUser();
  await limitRequest("vote", String(actor), 30, 150);
  const { answerId, path, remove } = input.answerVote.parse(params);
  await applyVote("answer", answerId, actor, "upvotes", remove);
  revalidatePath(path);
}

export async function downvoteAnswer(params: AnswerVoteParams) {
  const { _id: actor } = await requireMongoUser();
  await limitRequest("vote", String(actor), 30, 150);
  const { answerId, path, remove } = input.answerVote.parse(params);
  await applyVote("answer", answerId, actor, "downvotes", remove);
  revalidatePath(path);
}

export async function deleteAnswer(params: DeleteAnswerParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("deleteAnswer", String(author), 10, 50);
  try {
    const { answerId, path } = input.answerTarget.parse(params);

    await mongoose.connection.transaction(async (session) => {
      const answer = await Answer.findOneAndUpdate(
        { _id: answerId, author }, { $set: { deletedAt: new Date() } }, { session }
      );
      if (!answer) throw new Error("Answer unavailable");
      await Question.updateOne({ _id: answer.question, acceptedAnswer: answer._id },
        { $unset: { acceptedAnswer: 1 } }, { session });
      await Question.updateOne({ _id: answer.question }, { $pull: { answers: answer._id } }, { session });
    });

    revalidatePath(path);
  } catch (error) {
    console.error("Error deleting answer:", error);
    throw error;
  }
}

export async function chooseAnswer(data: { answerId: string; path: string; remove: boolean }) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("accept", String(author), 15, 75);
  const { answerId, path, remove } = input.answerVote.parse(data);
  await mongoose.connection.transaction(async (session) => {
    const answer = await Answer.findById(answerId).session(session).orFail();
    await Question.findOneAndUpdate({
      _id: answer.question, author, answers: answer._id,
      ...(remove && { acceptedAnswer: answer._id }),
    }, { $set: { acceptedAnswer: remove ? null : answer._id } }, { session }).orFail();
  });
  revalidatePath(path);
}

export async function editAnswer(params: { answerId: string; content: string; path: string }) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("editAnswer", String(author), 10, 50);
  const { answerId, path, content } = input.editAnswer.parse(params);
  await revise("answer", answerId, author, postBody(content));
  revalidatePath(path);
}
