 "use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import Comment from "@/database/comment.model";
import Question from "@/database/question.model";
import Answer from "@/database/answer.model";
import { requireMongoUser } from "../session";
import { limitRequest } from "../limits";
import { id } from "../action-schemas";

const target = z.object({ post: id, kind: z.enum(["answer", "question"]) });
export async function addComment(input: z.infer<typeof target>, text: string) {
  const { _id: author } = await requireMongoUser();
  await limitRequest("comment", String(author), 10, 60);
  const { kind, post } = target.parse(input);
  const body = z.string().trim().min(1).max(500).parse(text);
  const model = kind === "answer" ? Answer : Question;
  const parent = await model.findById(post).orFail();
  await Comment.create({ kind, post, author, body });
  revalidatePath("/question/" + (parent.question ?? parent._id));
}
