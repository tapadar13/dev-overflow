import { Schema, models, model, Document, Date } from "mongoose";

export interface IInteraction extends Document {
  user: Schema.Types.ObjectId;
  action: string;
  question: Schema.Types.ObjectId[];
  answer: Schema.Types.ObjectId[];
  tags: Schema.Types.ObjectId[];
  createdAt: Date;
}

const InteractionSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  // 'upvote', 'downvote', 'view', 'ask_question', 'answer'
  action: {
    type: String,
    required: true,
  },
  question: {
    type: Schema.Types.ObjectId,
    ref: "Question",
  },
  answer: {
    type: Schema.Types.ObjectId,
    ref: "Answer",
  },
  tags: [
    {
      type: Schema.Types.ObjectId,
      ref: "Tag",
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

InteractionSchema.index({ user: 1, action: 1, question: 1 });
InteractionSchema.index({ question: 1 });

const Interaction =
  models.Interaction || model("Interaction", InteractionSchema);

export default Interaction;
