import { z } from "zod";

export const QuestionsSchema = z.object({
  title: z
    .string()
    .min(5, {
      message: "Title must be at least 5 characters.",
    })
    .max(130, { message: "Title musn't be longer then 130 characters." }),
  explanation: z.string().min(100, { message: "Minimum of 100 characters." }),
  tags: z
    .array(
      z
        .string()
        .min(1, { message: "Tag must have at least 1 character." })
        .max(15, { message: "Tag must not exceed 15 characters." })
    )
    .min(1, { message: "Add at least one tag." })
    .max(3, { message: "Maximum of 3 tags." }),
});

export const AnswerSchema = z.object({
  answer: z.string().min(100, { message: "Minimum of 100 characters." }),
});

export const ProfileSchema = z.object({
  name: z
    .string()
    .min(3, {
      message: "Name must be at least 3 characters.",
    })
    .max(130, { message: "Name musn't be longer then 130 characters." }),
  username: z
    .string()
    .min(3, { message: "Username must be at least 3 characters." }).max(100),
  portfolioWebsite: z.string().regex(/^https?:\/\//i).url({ message: "Please provide valid URL" }),
  location: z.string().max(200).min(3, { message: "Please provide proper location" }),
  bio: z.string().max(2000).min(3, {
    message: "Bio must be at least 3 characters.",
  }),
});
