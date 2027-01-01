import { model, models, Schema } from "mongoose";

const image = new Schema({ bytes: Buffer, owner: Schema.Types.ObjectId }, { timestamps: true });
export default models.PostImage || model("PostImage", image);
