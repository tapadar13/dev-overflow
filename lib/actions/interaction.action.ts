"use server";

import { limitRequest } from "../limits";

import { id } from "../action-schemas";
import { requireMongoUser } from "../session";
import { recordQuestionView } from "../data/views";
import { ViewQuestionParams } from "./shared.types";

export async function viewQuestion(params: ViewQuestionParams) {
  const { _id: userId } = await requireMongoUser();
  await limitRequest("viewQuestion", String(userId), 30, 150);

  return recordQuestionView(id.parse(params.questionId), `member:${userId}`, userId);
}
