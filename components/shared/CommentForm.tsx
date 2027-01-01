"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { addComment, removeComment } from "@/lib/actions/comment.action";

export default function CommentForm({ post, kind, commentId }: {
  post: string; kind: "question" | "answer"; commentId?: string;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function submit() {
    if (commentId && !window.confirm("Remove this comment?")) return;
    setBusy(true);
    setFailed(false);
    try {
      if (commentId) await removeComment(commentId);
      else await addComment({ post, kind }, body);
      setBody("");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return <form className="flex flex-wrap items-center gap-3 text-sm"
    onSubmit={event => { event.preventDefault(); submit(); }}>
    {!commentId && <input maxLength={500} value={body} disabled={busy} placeholder="Add a comment"
      className="min-w-0 flex-1 border-b bg-transparent py-2" aria-label="Comment"
      onChange={event => setBody(event.target.value)} />}
    <button disabled={busy || (!commentId && !body.trim())} className="py-2 text-primary-500 disabled:opacity-50">
      {commentId ? "Remove" : "Comment"}
    </button>
    {failed && <span role="alert">Unable to save. Please retry.</span>}
  </form>;
}
