import { cleanPost } from "./post-html";
import { z } from "zod";
import { AnswerSchema, ProfileSchema, QuestionsSchema } from "./validations";

export const id = z.string().regex(/^[a-f0-9]{24}$/i);
const path = z.string().max(512).regex(/^\/(?!\/)[a-z0-9/_-]*$/i);
export const questionTarget = z.object({ questionId: id, path });
export const answerTarget = z.object({ answerId: id, path });
export const questionVote = questionTarget.extend({ remove: z.boolean() });
export const answerVote = answerTarget.extend({ remove: z.boolean() });
const fields = { title: QuestionsSchema.shape.title, content: QuestionsSchema.shape.explanation.max(100000).transform(cleanPost).pipe(QuestionsSchema.shape.explanation), path };
export const createQuestion = z.object({ ...fields, tags: QuestionsSchema.shape.tags });
export const editQuestion = z.object({ ...fields, questionId: id });
export const createAnswer = z.object({ question: id, content: AnswerSchema.shape.answer.max(100000).transform(cleanPost).pipe(AnswerSchema.shape.answer), path });
export const profile = z.object({ updateData: ProfileSchema, path });
export const listing = z.object({
  searchQuery: z.string().max(128).optional(),
  page: z.number().int().min(1).max(100000).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  filter: z.string().max(50).optional(),
});
export const search = z.object({ query: z.string().trim().min(1).max(128), type: z.string().max(32).nullish() });

export const editAnswer = answerTarget.extend({ content: createAnswer.shape.content });
