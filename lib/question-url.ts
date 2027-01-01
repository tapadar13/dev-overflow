export function questionUrl(id: string, title: string) {
  const slug = title.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").slice(0, 90).replace(/^-|-$/g, "");
  return `/question/${id}-${slug || "discussion"}`;
}
