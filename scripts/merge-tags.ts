import mongoose from "mongoose";
import Tag from "../database/tag.model";
import { canonicalTag, tagDescription } from "../lib/tags";
import { connectToDatabase } from "../lib/mongoose";

async function mergeTags() {
  await connectToDatabase();
  for (const entry of await Tag.find().select("_id name")) {
    const name = canonicalTag(entry.name);
    if (!name || entry.name === name) continue;
    await mongoose.connection.transaction(async (session) => {
      const source = await Tag.findById(entry._id).session(session);
      if (!source) return;
      const target = await Tag.findOne({ name }).session(session);
      if (!target) {
        source.name = name;
        source.description ||= tagDescription(name);
        await source.save({ session });
        return;
      }
      await Tag.updateOne({ _id: target._id }, {
        $set: { description: target.description || source.description || tagDescription(name) },
        $addToSet: {
          previousIds: { $each: [source._id, ...source.previousIds] },
          followers: { $each: source.followers },
          questions: { $each: source.questions },
        },
      }, { session });
      for (const collection of ["questions", "interactions"]) {
        await mongoose.connection.collection(collection).updateMany({ tags: source._id }, [
          { $set: { tags: { $setUnion: [{ $setDifference: ["$tags", [source._id]] }, [target._id]] } } },
        ], { session });
      }
      await Tag.deleteOne({ _id: source._id }, { session });
    });
  }
}

mergeTags().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
