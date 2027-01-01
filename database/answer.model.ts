import { visiblePosts } from "./visible-posts";
import { Schema, models, model, Document } from "mongoose";

export interface IAnswer extends Document {
  author: Schema.Types.ObjectId;
  question: Schema.Types.ObjectId;
  content: string;
  upvoteCount: number;
  downvoteCount: number;
  createdAt: Date;
}

const AnswerSchema = new Schema({
  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  question: {
    type: Schema.Types.ObjectId,
    ref: "Question",
    required: true,
  },
  markdown: String,
  content: {
    type: String,
    required: true,
  },
  upvoteCount: { type: Number, default: 0 },
  downvoteCount: { type: Number, default: 0 },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

AnswerSchema.plugin(visiblePosts);
AnswerSchema.index({ question: 1, upvoteCount: -1, _id: 1 });
AnswerSchema.index({ question: 1, createdAt: -1 });
AnswerSchema.index({ author: 1, upvoteCount: -1, _id: 1 });

const Answer = models.Answer || model("Answer", AnswerSchema);

export default Answer;
