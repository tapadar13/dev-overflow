import "server-only";
import TurndownService from "turndown";
import { cleanPost } from "./post-html";
import { renderMarkdown } from "./markdown";

export function postBody(markdown: string) {
  const content = cleanPost(renderMarkdown(markdown));
  if (!content.replace(/<[^>]+>/g, "").trim() && !content.includes("<img ")) throw new Error("Empty post");
  return { content, markdown };
}

export function editSource(post: { markdown?: string; content: string }) {
  return post.markdown ?? new TurndownService({ codeBlockStyle: "fenced" }).turndown(cleanPost(post.content));
}
