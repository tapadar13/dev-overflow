import "server-only";
import sanitizeHtml from "sanitize-html";

export function cleanPost(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ["img", "p", "br", "strong", "b", "em", "i", "u", "s", "blockquote", "pre", "code",
      "ul", "ol", "li", "a", "h1", "h2", "h3", "h4", "table", "thead", "tbody", "tr", "th", "td", "hr", "span"],
    exclusiveFilter: (frame) => frame.tag === "img" && !/^\/api\/images\/[a-f0-9]{24}$/.test(frame.attribs.src || ""),
    allowedAttributes: { img: ["src", "alt"], a: ["href", "title"], pre: ["class"], code: ["class"] },
    allowedClasses: { pre: [/^language-[a-z0-9-]+$/i], code: [/^language-[a-z0-9-]+$/i] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
  });
}
