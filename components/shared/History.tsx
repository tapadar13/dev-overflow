import Revision from "@/database/revision.model";
import ParseHTML from "./ParseHTML";

export default async function History({ post, kind }: { post: string; kind: "question" | "answer" }) {
  const entries = await Revision.find({ post, kind }).sort({ replacedAt: -1 });
  if (!entries.length) return null;
  return <details className="text-dark400_light700 my-3 text-sm">
    <summary className="cursor-pointer">Edit history ({entries.length})</summary>
    {entries.map(entry => <section key={String(entry._id)} className="my-4 border-l-2 pl-4">
      <time>Replaced {entry.replacedAt.toUTCString()}</time>
      {entry.title && <h3 className="font-semibold">{entry.title}</h3>}
      <ParseHTML data={entry.content} />
    </section>)}
  </details>;
}
