import "server-only";
import mongoose, { Types } from "mongoose";
import QuestionView from "@/database/question-view.model";
import Question from "@/database/question.model";
import Interaction from "@/database/interaction.model";

export async function recordQuestionView(questionId: string, viewer: string, user?: Types.ObjectId) {
  const key = `${questionId}:${viewer}`;
  return mongoose.connection.transaction(async (session) => {
    if (await QuestionView.exists({ _id: key }).session(session)) return false;
    // Preserve signed-in views already recorded by the previous schema.
    if (user && await Interaction.exists({ question: questionId, user, action: "view" }).session(session)) return false;
    const question = await Question.findByIdAndUpdate(questionId, { $inc: { views: 1 } }, { session });
    if (!question) return false;
    await QuestionView.create([{ _id: key }], { session });
    if (user) {
      await Interaction.create([{ action: "view", question: questionId, user, tags: question.tags }], { session });
    }
    return true;
  });
}
