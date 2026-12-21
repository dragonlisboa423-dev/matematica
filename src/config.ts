import { offer } from "../worker/offer";
export const brand = { ...offer, symbol: "∑" };
export const sections = [
  "visao-geral",
  "usuarios",
  "testes-gratuitos",
  "assinaturas",
  "conteudos",
  "curriculo",
  "exercicios",
  "simulados",
  "flashcards",
  "laboratorios",
  "inteligencia-artificial",
  ...(brand.institutions ? ["instituicoes", "afiliados"] : []),
  "relatorios",
  "infraestrutura",
  "seguranca",
  "auditoria",
  "configuracoes",
];
export const empty = {
  done: [] as number[],
  stars: [] as number[],
  history: [] as number[],
  answers: [] as boolean[],
  scores: [] as number[],
};
export type Progress = typeof empty;
export type Account = {
  role: string;
  state: string;
  profile: string | null;
  consent: number;
  ends: number | null;
  now: number;
  progress: Progress | null;
};
export type Material = {
  groupId?: string;
  id: string;
  node: string;
  title: string;
  body: string;
  status: string;
  kind: string;
  access: string;
  position: number;
};
export const staticPilot = import.meta.env?.MODE === "pages";
