import { model, models, Schema } from "mongoose";

const revision = new Schema({
  post: { type: Schema.Types.ObjectId, required: true },
  kind: { type: String, enum: ["question", "answer"], required: true },
  title: String,
  content: { type: String, required: true },
  replacedAt: { type: Date, default: Date.now },
});
revision.index({ post: 1, kind: 1, replacedAt: -1 });
export default models.Revision || model("Revision", revision);
