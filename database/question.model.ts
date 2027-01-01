import { visiblePosts } from "./visible-posts";
import { Schema, models, model, Document } from "mongoose";

export interface IQuestion extends Document {
  title: string;
  content: string;
  tags: Schema.Types.ObjectId[];
  views: number;
  upvoteCount: number;
  downvoteCount: number;
  author: Schema.Types.ObjectId;
  answers: Schema.Types.ObjectId[];
  createdAt: Date;
}

const QuestionSchema = new Schema({
  title: {
    type: String,
    required: true,
  },
  markdown: String,
  content: {
    type: String,
    required: true,
  },
  tags: [
    {
      type: Schema.Types.ObjectId,
      ref: "Tag",
    },
  ],
  views: {
    type: Number,
    default: 0,
  },
  upvoteCount: { type: Number, default: 0 },
  downvoteCount: { type: Number, default: 0 },
  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
  acceptedAnswer: { type: Schema.Types.ObjectId, ref: "Answer", default: null },
  answers: [
    {
      type: Schema.Types.ObjectId,
      ref: "Answer",
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

QuestionSchema.plugin(visiblePosts);
QuestionSchema.index({ author: 1, createdAt: -1 });
QuestionSchema.index({ tags: 1, createdAt: -1 });
QuestionSchema.index({ createdAt: -1 });
QuestionSchema.index({ views: -1, upvoteCount: -1, _id: 1 });

const Question = models.Question || model("Question", QuestionSchema);

export default Question;
