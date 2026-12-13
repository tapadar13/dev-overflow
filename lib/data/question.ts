import { searchPattern } from "@/lib/search-pattern";
import { limitSearch } from "@/lib/search-limit";
import "server-only";
import { listing } from "@/lib/action-schemas";

import { connectToDatabase } from "../mongoose";
import Question from "@/database/question.model";
import User from "@/database/user.model";
import Tag from "@/database/tag.model";
import { GetQuestionByIdParams, GetQuestionsParams } from "../actions/shared.types";
import { FilterQuery } from "mongoose";

export async function getQuestions(params: GetQuestionsParams) {
  try {
    await connectToDatabase();

    const { searchQuery, filter, page = 1, pageSize = 10 } = listing.parse(params);
    if (searchQuery) await limitSearch();

    // Calculate the number of posts to skip based on the page number and page size.
    const skipAmount = (page - 1) * pageSize;

    const query: FilterQuery<typeof Question> = {};

    if (searchQuery) {
      query.$or = [
        { title: { $regex: new RegExp(searchPattern(searchQuery), "i") } },
        { content: { $regex: new RegExp(searchPattern(searchQuery), "i") } },
      ];
    }

    let sortOptions: Record<string, 1 | -1> = { createdAt: -1, _id: -1 };

    switch (filter) {
      case "newest":
        sortOptions = { createdAt: -1, _id: -1 };
        break;

      case "frequent":
        sortOptions = { views: -1 };
        break;

      case "unanswered":
        query.answers = { $size: 0 };
        break;

      default:
        break;
    }

    const totalQuestions = await Question.countDocuments(query);

    const questions = await Question.find(query)
      .populate({
        path: "tags",
        model: Tag,
      })
      .populate({
        path: "author",
        model: User,
      })
      .skip(skipAmount)
      .limit(pageSize)
      .sort(sortOptions);

    const isNext = totalQuestions > skipAmount + questions.length;

    return { questions, isNext };
  } catch (error) {
    console.error("Error fetching questions:", error);
    throw error;
  }
}

export async function getQuestionById(params: GetQuestionByIdParams) {
  try {
    await connectToDatabase();

    const { questionId } = params;
    if (!/^[a-f0-9]{24}$/i.test(questionId)) return null;
    const question = await Question.findById(questionId)
      .populate({
        path: "tags",
        model: Tag,
        select: "_id name",
      })
      .populate({
        path: "author",
        model: User,
        select: "_id clerkId name picture",
      });

    return question;
  } catch (error) {
    console.error("Error fetching question by ID:", error);
    throw error;
  }
}

export async function getHotQuestions() {
  try {
    await connectToDatabase();

    // Find top hot questions based on views and upvotes
    const hotQuestions = await Question.find({})
      .sort({ views: -1, upvoteCount: -1, _id: 1 }) // Sort by views in descending order, then upvotes in descending order
      .limit(5);

    return hotQuestions;
  } catch (error) {
    console.error("Error fetching hot questions:", error);
    throw error;
  }
}
