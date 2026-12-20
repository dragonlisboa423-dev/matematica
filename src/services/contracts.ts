import type { Account, Material, Progress } from "../config";
import type { nodes } from "./catalog";
export interface Services {
  catalog: { get: (id: string) => (typeof nodes)[number] | undefined };
  lessons: { get: (id: string) => Promise<Material> };
  progress: { save: (value: Progress) => Promise<void> };
  auth: { me: () => Promise<Account> };
  assistant: {
    ask: (
      question: string,
      topic: string,
    ) => Promise<{ text: string; sources: string[] }>;
  };
  storage: { read: (key: string) => Promise<Blob> };
  plans: { status: () => Promise<Account["state"]> };
  monitoring: { report: (code: string) => void };
}
export interface Importer {
  format: "JSON" | "CSV" | "Markdown" | "XML" | "XHTML" | "Parquet" | "PDF";
  parse: (document: Blob) => AsyncIterable<{
    content: string;
    source: string;
    license: string;
    author: string;
    version: string;
  }>;
}
