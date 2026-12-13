const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const Module = require("node:module");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server-core");

// Exercise real actions and database writes. Only request-scoped framework APIs are stubbed.
let identity;
const originalLoad = Module._load;
Module._load = function (name, ...args) {
  if (name === "server-only") return {};
  if (name === "@clerk/nextjs/server") return { auth: async () => ({ userId: identity }) };
  if (name === "next/cache") return { revalidatePath() {} };
  return originalLoad.call(this, name, ...args);
};

const Question = require("../database/question.model").default;
const Answer = require("../database/answer.model").default;
const Vote = require("../database/vote.model").default;
const User = require("../database/user.model").default;
const Tag = require("../database/tag.model").default;
const questions = require("../lib/actions/question.action");
const answers = require("../lib/actions/answer.action");
const { applyVote } = require("../lib/votes");
const { recordQuestionView } = require("../lib/data/views");
const { syncClerkUser } = require("../lib/data/clerk-sync");
const { migrateVotes } = require("../scripts/migrate-votes.cjs");
const path = "/";
const content = "Example question content. ".repeat(8);
let repl;

before(async () => {
  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(repl.getUri(), { dbName: "phase2-test" });
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
});

after(async () => {
  Module._load = originalLoad;
  await mongoose.disconnect();
  await repl?.stop();
});

function profile(clerkId) {
  return { clerkId, username: clerkId, name: clerkId, email: clerkId + "@example.test", picture: "avatar" };
}

test("vote migration resumes without changing reputation or duplicating old votes", async () => {
  const owner = await User.create(profile("legacy-owner"));
  const voter = await User.create(profile("legacy-voter"));
  const { insertedId } = await Question.collection.insertOne({
    title: "Old post", author: owner._id, upvotes: [voter._id, voter._id], downvotes: [],
  });
  await migrateVotes(mongoose.connection);
  await migrateVotes(mongoose.connection);
  const post = await Question.findById(insertedId);
  assert.equal(post.upvoteCount, 1);
  assert.equal(await Vote.countDocuments({ post: insertedId }), 1);
  assert.equal((await User.findById(owner._id)).reputation, 0);
  await Promise.all(Array.from({ length: 4 }, () =>
    applyVote("question", String(insertedId), voter._id, "downvotes", false)));
  const switched = await Question.findById(insertedId);
  assert.equal(switched.upvoteCount, 0);
  assert.equal(switched.downvoteCount, 1);
  assert.equal((await User.findById(owner._id)).reputation, -12);
});
