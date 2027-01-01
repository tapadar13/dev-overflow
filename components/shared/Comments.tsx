import Comment from "@/database/comment.model";
import User from "@/database/user.model";
import CommentForm from "./CommentForm";
import Link from "next/link";

export default async function Comments({ post, kind, viewer }: {
  post: string; kind: "question" | "answer"; viewer?: string;
}) {
  const comments = await Comment.find({ post, kind, deletedAt: null })
    .sort({ createdAt: 1, _id: 1 }).populate({ path: "author", model: User, select: "name" });
  return <section aria-label="Comments" className="text-dark400_light700 my-4 text-sm">
    {comments.map(comment => <div key={String(comment._id)} className="flex flex-wrap items-center gap-2 border-t py-2">
      <p className="break-words [overflow-wrap:anywhere]">{comment.body}</p>
      <strong>{comment.author?.name ?? "Deleted user"}</strong>
      <time className="text-xs">{comment.createdAt.toUTCString()}</time>
      {viewer && viewer === String(comment.author?._id) &&
        <CommentForm kind={kind} post={post} commentId={String(comment._id)} />}
    </div>)}
    {viewer ? <CommentForm post={post} kind={kind} /> : <Link href="/sign-in">Sign in to comment</Link>}
  </section>;
}
