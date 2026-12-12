import { cleanPost } from "@/lib/post-html";
import HighlightedPost from "./HighlightedPost";

export default function ParseHTML({ data, otherClasses }: { data: string; otherClasses?: string }) {
  return <HighlightedPost data={cleanPost(data)} otherClasses={otherClasses} />;
}
