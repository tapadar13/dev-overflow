"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { editAnswer } from "@/lib/actions/answer.action";
import MarkdownEditor from "./MarkdownEditor";

export default function EditAnswer({ answerId, source }: { answerId: string; source: string }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(source);
  const [status, setStatus] = useState("");
  const path = usePathname();
  async function save() {
    setStatus("Saving…");
    try {
      await editAnswer({ answerId, content, path });
      setEditing(false);
      setStatus("");
    } catch {
      setStatus("Unable to save. Please retry.");
    }
  }
  if (!editing) return <button className="my-2 text-sm text-primary-500" onClick={() => setEditing(true)}>Edit answer</button>;
  return <div className="text-dark400_light700 my-4">
    <MarkdownEditor value={content} onChange={setContent} />
    <button className="mr-5 py-3 text-primary-500" disabled={content.trim().length < 100 || !!status.startsWith("Saving")} onClick={save}>Save edits</button>
    <button onClick={() => { setContent(source); setEditing(false); }}>Cancel</button>
    <span role="status">{status}</span>
  </div>;
}
