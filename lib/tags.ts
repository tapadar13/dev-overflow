const synonyms = new Map([
  ["js", "javascript"], ["ts", "typescript"], ["reactjs", "react"], ["nodejs", "node.js"],
]);

const descriptions = new Map([
  ["javascript", "Language syntax, browser APIs and asynchronous JavaScript."],
  ["typescript", "Static typing, inference and compiler configuration for JavaScript projects."],
  ["react", "Components, hooks and state management for interactive interfaces."],
  ["node.js", "Server-side JavaScript, modules and the Node runtime."],
  ["python", "Python syntax, libraries, packaging and runtime behavior."],
  ["c++", "Modern C++, memory management, templates and the standard library."],
]);

export function canonicalTag(input: string) {
  const key = input.trim().toLowerCase();
  return synonyms.get(key) ?? key;
}

export function tagDescription(name: string) {
  return descriptions.get(canonicalTag(name));
}
