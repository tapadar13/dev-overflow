import MarkdownIt from "markdown-it";

const parser = new MarkdownIt({ html: false, breaks: true });
const isSafe = parser.validateLink.bind(parser);
parser.validateLink = (url) => isSafe(url) && !url.startsWith("//");
parser.renderer.rules.image = (tokens, index) => {
  const token = tokens[index];
  const src = token.attrGet("src");
  const alt = parser.utils.escapeHtml(token.content);
  return typeof src === "string" && /^\/api\/images\/[a-f0-9]{24}$/.test(src)
    ? `<img src="${src}" alt="${alt}">` : alt;
};

export function renderMarkdown(source: string) {
  return parser.render(source);
}
