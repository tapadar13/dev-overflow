export function searchPattern(value: string) {
  if (typeof value !== "string" || value.length > 128) throw new Error("Invalid search term");
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
