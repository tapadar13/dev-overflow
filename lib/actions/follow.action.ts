"use server";
import { z } from "zod";
import { requireMongoUser } from "../session";
import { limitRequest } from "../limits";
import { id } from "../action-schemas";
import Tag from "@/database/tag.model";
import Question from "@/database/question.model";

const follow = z.object({ kind: z.enum(["tag", "question"]), target: id, enabled: z.boolean() });

export async function setFollowing(input: z.infer<typeof follow>) {
  const user = await requireMongoUser();
  await limitRequest("follow", String(user._id), 20, 100);
  const { target, kind, enabled } = follow.parse(input);
  const model = kind === "tag" ? Tag : Question;
  const change = enabled ? { $addToSet: { followers: user._id } } : { $pull: { followers: user._id } };
  await model.findByIdAndUpdate(target, change).orFail();
}
