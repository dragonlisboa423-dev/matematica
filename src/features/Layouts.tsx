import { Link, NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { brand } from "../config";

const publicMenu = [
  ["/", "Início"],
  ["/como-funciona", "Como funciona"],
  ["/matematica", "Conteúdos"],
  ["/planos", "Planos"],
  ["/escolas", "Para escolas"],
];
const studentMenu = [
  ["/estudar", "Meus estudos"],
  ["/curso", "Trilhas"],
  ["/matematica", "Biblioteca"],
  ["/exercicios", "Exercícios"],
  ["/simulados", "Simulados"],
  ["/flashcards", "Flashcards"],
  ["/laboratorio", "Laboratório"],
  ["/progresso", "Progresso"],
  ["/conta", "Conta"],
];
export const publicPages = new Set([
  "",
  "como-funciona",
  "escolas",
  "contato",
  "beneficios",
  "perguntas",
  "demonstracao",
  "planos",
  "ajuda",
  "privacidade",
  "termos",
]);
function menu(entries: string[][]) {
  return entries.map(([path, label]) => (
    <NavLink end={path === "/"} key={path} to={path}>
      {label}
    </NavLink>
  ));
}
export function PublicLayout() {
  return (
    <nav aria-label="Site">
      {menu(publicMenu)}
      <Link className="trialLink" to="/planos">
        Testar 7 dias
      </Link>
    </nav>
  );
}
export function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <div className="studentGrid">
      <nav aria-label="Área de estudo">{menu(studentMenu)}</nav>
      <div className="studentPage">{children}</div>
    </div>
  );
}
export function AdminLayout({ children }: { children: ReactNode }) {
  return <section aria-label="Área administrativa">{children}</section>;
}
export function How() {
  return (
    <section className="how">
      <h2>Como funciona</h2>
      <div>
        <section>
          <h3>Escolha um assunto</h3>
          <p>Localize a unidade do seu ano ou procure um conceito pelo nome.</p>
          <Link to="/matematica">Consultar conteúdos →</Link>
        </section>
        <section>
          <h3>Investigue um exemplo</h3>
          <p>
            Veja como os coeficientes mudam o gráfico e confira o cálculo ponto
            a ponto.
          </p>
          <Link to="/laboratorio">Experimentar o laboratório →</Link>
        </section>
        <section>
          <h3>Resolva e confira</h3>
          <p>Pratique equações e retome as questões em que teve dificuldade.</p>
          <Link to="/aula/1">Abrir demonstração →</Link>
        </section>
      </div>
    </section>
  );
}
export function Offer() {
  return (
    <section className="offer">
      <div>
        <h2>Plano individual</h2>
        <p>
          Proposta de acesso com sete dias de teste sem cartão. A contagem
          começa quando você ativa o teste em uma conta elegível.
        </p>
        <p>
          Sem taxa de adesão. Oferta provisória em revisão. A venda ainda está
          fechada.
        </p>
      </div>
      <div>
        <strong>
          {(brand.monthly / 100).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}
        </strong>{" "}
        / mês
        <Link className="primary" to="/conta">
          Consultar elegibilidade
        </Link>
      </div>
    </section>
  );
}
