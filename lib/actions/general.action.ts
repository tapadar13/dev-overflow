"use server";

import { canonicalTag } from "../tags";
import { searchPattern } from "@/lib/search-pattern";
import * as input from "../action-schemas";
import { limitRequest } from "../limits";

import { requireClerkUserId } from "../session";
import Tag from "@/database/tag.model";
import User from "@/database/user.model";
import Answer from "@/database/answer.model";
import Question from "@/database/question.model";

import { SearchParams } from "./shared.types";
import { connectToDatabase } from "../mongoose";

const SearchableTypes = ["question", "answer", "user", "tag"];
export async function globalSearch(params: SearchParams) {
  const actor = await requireClerkUserId();
  await limitRequest("globalSearch", actor, 10, 50);
  try {
    await connectToDatabase();

    const { query, type } = input.search.parse(params);
    const regexQuery = { $regex: searchPattern(query), $options: "i" };

    const tagQuery = { $regex: searchPattern(canonicalTag(query)), $options: "i" };
    let results = [];

    const modelsAndTypes = [
      { model: Question, searchField: "title", type: "question" },
      { model: User, searchField: "name", type: "user" },
      { model: Answer, searchField: "content", type: "answer" },
      { model: Tag, searchField: "name", type: "tag" },
    ];

    const typeLower = type?.toLowerCase();

    if (!typeLower || !SearchableTypes.includes(typeLower)) {
      // If no type is specified, search in all models
      for (const { model, searchField, type } of modelsAndTypes) {
        const queryResults = await model
          .find({ [searchField]: type === "tag" ? tagQuery : regexQuery, ...(type === "user" && { deletedAt: null }) })
          .limit(2);

        results.push(
          ...queryResults.map((item) => ({
            title:
              type === "answer"
                ? `Answers containing ${query}`
                : item[searchField],
            type,
            id:
              type === "user"
                ? item.clerkId
                : type === "answer"
                  ? item.question
                  : item._id,
          }))
        );
      }
    } else {
      // Search in the specified model type
      const modelInfo = modelsAndTypes.find((item) => item.type === type);

      if (!modelInfo) {
        throw new Error("Invalid search type");
      }

      const queryResults = await modelInfo.model
        .find({ [modelInfo.searchField]: type === "tag" ? tagQuery : regexQuery, ...(type === "user" && { deletedAt: null }) })
        .limit(8);

      results = queryResults.map((item) => ({
        title:
          type === "answer"
            ? `Answers containing ${query}`
            : item[modelInfo.searchField],
        type,
        id:
          type === "user"
            ? item.clerkId
            : type === "answer"
              ? item.question
              : item._id,
      }));
    }

    return JSON.stringify(results);
  } catch (error: any) {
    console.error("Error fetching search results:", error.message);
    throw error;
  }
}
