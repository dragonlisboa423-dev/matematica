import data from "../../database/seeds/catalog.json" with { type: "json" };
export const { nodes, paths } = data;
export const byId = new Map(nodes.map((n) => [n.id, n]));
export const years = nodes.filter((n) => n.type === "ano");
export const topics = nodes.filter((n) => n.lesson);
export const available = (id: string) =>
  topics.some((t) => t.id === id || t.id.startsWith(id + "/"));
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const search = (
  base: string,
  text: string,
  level: string,
  ready: boolean,
) =>
  nodes.filter(
    (n) =>
      n.id.startsWith(base + "/") &&
      fold(n.title).includes(fold(text)) &&
      (!level || n.difficulty === level) &&
      (!ready || available(n.id)),
  );
