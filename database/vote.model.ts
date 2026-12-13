import { model, models, Schema } from "mongoose";

const VoteSchema = new Schema({
  postType: { type: String, enum: ["question", "answer"], required: true },
  post: { type: Schema.Types.ObjectId, required: true },
  voter: { type: Schema.Types.ObjectId, ref: "User", required: true },
  direction: { type: Number, enum: [-1, 1], required: true },
});

VoteSchema.index({ postType: 1, post: 1, voter: 1 }, { unique: true });

export default models.Vote || model("Vote", VoteSchema);
