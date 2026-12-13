const mongoose = require("mongoose");

async function migrateVotes(connection) {
  // Stop before migrating any posts if legacy Clerk identities conflict.
  await connection.collection("users").createIndex({ clerkId: 1 }, { unique: true });
  const votes = connection.collection("votes");
  await votes.createIndex({ postType: 1, post: 1, voter: 1 }, { unique: true });
  for (const postType of ["question", "answer"]) {
    const posts = connection.collection(postType + "s");
    const legacy = { $or: [{ upvotes: { $exists: true } }, { downvotes: { $exists: true } }] };
    for await (const { _id } of posts.find(legacy, { projection: { _id: 1 } })) {
      await connection.transaction(async (session) => {
        const post = await posts.findOne({ _id, ...legacy }, { session });
        if (!post) return;
        // Legacy documents have no vote timestamps. Prefer an upvote on ties.
        const entries = new Map();
        for (const [direction, voters] of [[-1, post.downvotes], [1, post.upvotes]]) {
          for (const voter of voters || []) entries.set(String(voter), { postType, post: _id, voter, direction });
        }
        const rows = [...entries.values()];
        if (rows.length) await votes.insertMany(rows, { session });
        const upvoteCount = rows.filter((vote) => vote.direction === 1).length;
        await posts.updateOne({ _id }, {
          $set: { upvoteCount, downvoteCount: rows.length - upvoteCount },
          $unset: { upvotes: "", downvotes: "" },
        }, { session });
      });
    }
  }
}

module.exports = { migrateVotes };

if (require.main === module) {
  (async () => {
    if (!process.env.MONGODB_URL) throw new Error("MONGODB_URL is required");
    await mongoose.connect(process.env.MONGODB_URL, { dbName: "devflow" });
    try {
      await migrateVotes(mongoose.connection);
    } finally {
      await mongoose.disconnect();
    }
  })().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
