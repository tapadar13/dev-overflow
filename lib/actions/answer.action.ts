"use server";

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

    // Create the answer
    const newAnswer = await Answer.create({
      content,
      author,
      question,
    });

    // Add the answer to the question's answers array
    const updatedQuestion = await Question.findByIdAndUpdate(
      question,
      {
        $push: { answers: newAnswer._id },
      },
      { new: true }
    );

    // Create an Interaction record for the user's answer action
    await Interaction.create({
      user: author,
      action: "answer",
      question,
      answer: newAnswer._id,
      tags: updatedQuestion.tags,
    });

    // Increment author's reputation by +10 for creating an answer
    await User.findByIdAndUpdate(author, { $inc: { reputation: 10 } });

    revalidatePath(path);
  } catch (error) {
    console.error("Error creating answer:", error);
    return null;
  }
}

export async function upvoteAnswer(params: AnswerVoteParams) {
  const { _id: userId } = await requireMongoUser();
  await limitRequest("vote", String(userId), 30, 150);
  try {

    const { answerId, hasupVoted, hasdownVoted, path } = params;

    let updateQuery = {};

    if (hasupVoted) {
      updateQuery = { $pull: { upvotes: userId } };
    } else if (hasdownVoted) {
      updateQuery = {
        $pull: { downvotes: userId },
        $addToSet: { upvotes: userId },
      };
    } else {
      updateQuery = { $addToSet: { upvotes: userId } };
    }

    const answer = await Answer.findByIdAndUpdate(answerId, updateQuery, {
      new: true,
    });

    if (!answer) {
      throw new Error("Answer not found");
    }

    // Increment author's reputation by +2/-2 for upvoting/revoking an upvote to the answer
    await User.findByIdAndUpdate(userId, {
      $inc: { reputation: hasupVoted ? -2 : 2 },
    });

    // Increment answer author's reputation by +10/-10 for receiving an upvote/downvote to the answer
    await User.findByIdAndUpdate(answer.author, {
      $inc: { reputation: hasupVoted ? -10 : 10 },
    });

    revalidatePath(path);
  } catch (error) {
    console.error("Error upvoting answer:", error);
    throw error;
  }
}

export async function downvoteAnswer(params: AnswerVoteParams) {
  const { _id: userId } = await requireMongoUser();
  await limitRequest("vote", String(userId), 30, 150);
  try {

    const { answerId, hasupVoted, hasdownVoted, path } = params;

    let updateQuery = {};

    if (hasdownVoted) {
      updateQuery = { $pull: { downvotes: userId } };
    } else if (hasupVoted) {
      updateQuery = {
        $pull: { upvotes: userId },
        $addToSet: { downvotes: userId },
      };
    } else {
      updateQuery = { $addToSet: { downvotes: userId } };
    }

    const answer = await Answer.findByIdAndUpdate(answerId, updateQuery, {
      new: true,
    });

    if (!answer) {
      throw new Error("Answer not found");
    }

    // Decrement author's reputation by -2/+2 for downvoting/revoking downvote to the answer
    await User.findByIdAndUpdate(userId, {
      $inc: { reputation: hasdownVoted ? +2 : -2 },
    });

    // Decrement answer author's reputation by -2/+2 for receiving a downvote to an answer
    await User.findByIdAndUpdate(answer.author, {
      $inc: { reputation: hasdownVoted ? +2 : -2 },
    });

    revalidatePath(path);
  } catch (error) {
    console.error("Error downvoting answer:", error);
    throw error;
  }
}

export async function deleteAnswer(params: DeleteAnswerParams) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("deleteAnswer", String(author), 10, 50);
  try {
    const { answerId, path } = input.answerTarget.parse(params);

    // Find the answer to be deleted
    const answer = await Answer.findOneAndDelete({ _id: answerId, author });

    if (!answer) {
      throw new Error("Answer not found");
    }

    // Remove the answer reference from its question
    await Question.updateMany(
      { _id: answer.question },
      { $pull: { answers: answerId } }
    );

    // Delete interactions related to the answer
    await Interaction.deleteMany({ answer: answerId });

    revalidatePath(path);
  } catch (error) {
    console.error("Error deleting answer:", error);
    throw error;
  }
}
