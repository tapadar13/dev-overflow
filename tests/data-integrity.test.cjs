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

test("failed answers roll back and archived posts disappear without losing content", async () => {
  const owner = await User.create(profile("thread-owner"));
  identity = owner.clerkId;
  await questions.createQuestion({ path, title: "Thread to archive", content, tags: ["c++", "C++"] });
  const question = await Question.findOne({ author: owner._id });
  assert.equal(question.tags.length, 1);
  const questionId = String(question._id);
  const writer = await User.create(profile("thread-writer"));
  identity = writer.clerkId;
  await assert.rejects(answers.createAnswer({ path, content, question: String(new mongoose.Types.ObjectId()) }));
  assert.equal((await User.findById(writer._id)).reputation, 0);
  await answers.createAnswer({ path, content, question: questionId });
  const first = await Answer.findOne({ question: questionId });
  await answers.deleteAnswer({ path, answerId: String(first._id) });
  assert.equal((await Question.findById(questionId)).answers.length, 0);
  await answers.createAnswer({ path, content, question: questionId });
  await assert.rejects(questions.deleteQuestion({ path, questionId }));
  identity = owner.clerkId;
  await questions.deleteQuestion({ path, questionId });
  assert.equal(await Question.findById(questionId), null);
  assert.equal(await Answer.countDocuments({ question: questionId }), 0);
  assert.equal(await Answer.collection.countDocuments({ question: question._id }), 2);
  assert.ok((await Question.collection.findOne({ _id: question._id })).deletedAt);
  assert.equal(await Tag.countDocuments({ questions: question._id }), 0);
});

test("repeat guest and member visits count once per identity", async () => {
  const member = await User.create(profile("view-member"));
  const question = await Question.create({ title: "View totals", content, author: member._id });
  const id = String(question._id);
  const attempts = await Promise.all(Array.from({ length: 6 }, () => recordQuestionView(id, "guest:one")));
  assert.equal(attempts.filter(Boolean).length, 1);
  assert.equal(await recordQuestionView(id, "member:" + member._id, member._id), true);
  assert.equal(await recordQuestionView(id, "member:" + member._id, member._id), false);
  assert.equal((await Question.findById(id)).views, 2);
});

test("Clerk replays and deletion preserve other contributors' answers", async () => {
  const member = profile("clerk-replay");
  const change = { type: "sync", clerkId: member.clerkId, profile: member, updatedAtMs: 2 };
  await Promise.all([syncClerkUser(change), syncClerkUser(change)]);
  await syncClerkUser({ ...change, updatedAtMs: 1, profile: { ...member, name: "Stale" } });
  const author = await User.findOne({ clerkId: member.clerkId });
  assert.equal(author.name, member.name);
  const other = await User.create(profile("other-contributor"));
  const question = await Question.create({ title: "Keep this discussion", content, author: author._id });
  const answer = await Answer.create({ question: question._id, content, author: other._id });
  await syncClerkUser({ type: "delete", clerkId: member.clerkId });
  await syncClerkUser({ type: "delete", clerkId: member.clerkId });
  await syncClerkUser(change);
  assert.equal(await User.findOne({ clerkId: member.clerkId }), null);
  assert.equal((await Question.findById(question._id).populate("author")).author.name, "Deleted user");
  assert.equal(String((await Answer.findById(answer._id)).author), String(other._id));
});

test("answer ranking uses vote totals and the viewer sees only their selections", async () => {
  const { getAnswers } = require("../lib/data/answer");
  const { viewerVotes } = require("../lib/data/votes");
  const author = await User.create(profile("ranking-author"));
  const question = await Question.create({ title: "Which answer?", content, author: author._id });
  const low = await Answer.create({ question: question._id, content, author: author._id });
  const high = await Answer.create({ question: question._id, content, author: author._id });
  const first = await User.create(profile("ranking-first"));
  const second = await User.create(profile("ranking-second"));
  await applyVote("answer", String(high._id), first._id, "upvotes", false);
  await applyVote("answer", String(high._id), second._id, "upvotes", false);
  await applyVote("answer", String(low._id), second._id, "upvotes", false);
  const query = { questionId: String(question._id), pageSize: 1 };
  const highest = await getAnswers({ ...query, sortBy: "highestUpvotes" });
  const lowest = await getAnswers({ ...query, sortBy: "lowestUpvotes" });
  assert.equal(String(highest.answers[0]._id), String(high._id));
  assert.equal(String(lowest.answers[0]._id), String(low._id));
  assert.equal(highest.isNextAnswer, true);
  const selections = await viewerVotes("answer", [high._id, low._id], first._id);
  assert.deepEqual([...selections], [[String(high._id), 1]]);
});

test("the signed webhook accepts repeated username-free signups and selects the primary email", async () => {
  const { Webhook } = require("svix");
  const { randomBytes } = require("node:crypto");
  const { POST } = require("../app/api/webhook/route");
  const secret = "whsec_" + randomBytes(32).toString("base64");
  process.env.NEXT_CLERK_WEBHOOK_SECRET = secret;
  const id = "user_signup_test";
  const payload = JSON.stringify({
    type: "user.created",
    data: {
      id, username: null, first_name: null, last_name: null, updated_at: Date.now(),
      primary_email_address_id: "primary",
      email_addresses: [
        { id: "old", email_address: "old@example.test" },
        { id: "primary", email_address: "signup@example.test" },
      ],
    },
  }, null, 2);
  const now = new Date();
  const messageId = "msg_signup_test";
  const headers = {
    "svix-id": messageId,
    "svix-timestamp": String(Math.floor(now.getTime() / 1000)),
    "svix-signature": new Webhook(secret).sign(messageId, now, payload),
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await POST(new Request("http://localhost/api/webhook", { method: "POST", body: payload, headers }));
    assert.equal(response.status, 200);
  }
  assert.equal(await User.countDocuments({ clerkId: id }), 1);
  const user = await User.findOne({ clerkId: id });
  assert.ok(user.username);
  assert.equal(user.email, "signup@example.test");
});
