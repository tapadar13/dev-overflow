import { model, models, Schema } from "mongoose";

// One deterministic key per question and member or anonymous browsing session.
const QuestionViewSchema = new Schema({ _id: String }, { versionKey: false });

export default models.QuestionView || model("QuestionView", QuestionViewSchema);
