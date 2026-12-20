import { z } from "zod";
const field = z.string().trim().min(2);
const url = z
  .string()
  .url()
  .startsWith("https://")
  .refine((s) => !/(?:\/results\?|\/search\?|\/busca\?)/.test(s));
const reference = z.object({
  title: field,
  creator: field,
  url,
  checked_at: z.iso.date(),
  license: field,
  relevance: field,
  status: z.literal("VERIFIED"),
});
const resources = z
  .array(reference.extend({ kind: z.enum(["video", "material"]) }))
  .min(5)
  .refine(
    (list) =>
      new Set(list.map((r) => r.url)).size === list.length &&
      list.filter((r) => r.kind === "video").length >= 3 &&
      list.filter((r) => r.kind === "material").length >= 2,
  );
const official = z
  .array(
    z.object({
      source: field,
      edition: field,
      url,
      page: field,
      requirement: field,
      relation: field,
      checked_at: z.iso.date(),
      status: z.literal("VERIFIED"),
    }),
  )
  .min(1);
export function evidence(t) {
  return {
    links: resources.safeParse(t?.curation).success,
    official: official.safeParse(t?.curriculum?.sources).success,
  };
}
