import { model, models, Schema } from "mongoose";

// Retain a digest after erasure so delayed events cannot recreate an account.
const ClerkSyncSchema = new Schema({
  _id: String,
  updatedAtMs: Number,
  deleted: Boolean,
}, { versionKey: false });

export default models.ClerkSync || model("ClerkSync", ClerkSyncSchema);
