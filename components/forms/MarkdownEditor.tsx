 "use client";
import { useRef, useState } from "react";
import { renderMarkdown } from "@/lib/markdown";
import HighlightedPost from "../shared/HighlightedPost";

export default function MarkdownEditor({ value, onChange, id }: {
  value: string; onChange: (value: string) => void; id?: string;
}) {
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  async function upload(file: File) {
    setStatus("Uploading…");
    try {
      const response = await fetch("/api/images", { method: "POST", body: file });
      if (!response.ok) throw new Error();
      const { url } = await response.json();
      if (field.current) onChange(field.current.value + "\n![Image](" + url + ")\n");
      setStatus("");
    } catch {
      setStatus("Upload failed. Sign in and choose a PNG, JPEG or WebP under 4 MB.");
    }
  }
  return <div className="text-dark400_light700 rounded-lg border p-3">
    <div className="mb-3 flex items-center gap-4 text-sm">
      <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
      <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
      <label className="cursor-pointer text-primary-500">Add image
        <input type="file" className="sr-only" disabled={preview || status === "Uploading…"} accept="image/png,image/jpeg,image/webp"
          onChange={event => {
            const file = event.target.files?.[0];
            if (file) upload(file);
            event.target.value = "";
          }} />
      </label>
    </div>
    <textarea ref={field} id={id} hidden={preview} rows={10} maxLength={100000} aria-label="Markdown body"
      className="w-full bg-transparent p-2 font-mono text-sm" value={value} onChange={event => onChange(event.target.value)} />
    {preview && <HighlightedPost data={renderMarkdown(value)} />}
    <p role="status" className="text-xs">{status || value.length + " characters · minimum 100"}</p>
  </div>;
}
