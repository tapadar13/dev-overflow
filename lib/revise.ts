import "server-only";
import mongoose, { Types } from "mongoose";
import Revision from "@/database/revision.model";
import Question from "@/database/question.model";
import Answer from "@/database/answer.model";

export async function revise(kind: "question" | "answer", id: string, author: Types.ObjectId,
  changes: { title?: string; content: string; markdown?: string }) {
  const model = kind === "question" ? Question : Answer;
  await mongoose.connection.transaction(async (session) => {
    const old = await model.findOneAndUpdate({ _id: id, author }, changes, { session, new: false }).orFail();
    await Revision.create([{ kind, post: old._id, title: old.title, content: old.content }], { session });
  });
}
