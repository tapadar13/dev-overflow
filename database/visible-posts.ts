import { Schema } from "mongoose";

export function visiblePosts(schema: Schema) {
  schema.add({ deletedAt: { type: Date, default: null } });
  schema.pre(["find", "findOne", "countDocuments", "findOneAndUpdate", "updateOne", "updateMany"], function () {
    this.where({ deletedAt: null });
  });
  schema.pre("aggregate", function () {
    this.pipeline().unshift({ $match: { deletedAt: null } });
  });
}
