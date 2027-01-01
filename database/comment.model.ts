import { Schema, models, model } from "mongoose";

const schema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  post: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ["answer", "question"], required: true },
  body: { type: String, trim: true, maxlength: 500, required: true },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ post: 1, kind: 1, deletedAt: 1, createdAt: 1 });
export default models.Comment || model("Comment", schema);
