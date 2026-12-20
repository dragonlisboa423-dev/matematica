import { StudyReview } from "./features/Review";
import {
  PublicLayout,
  StudentLayout,
  AdminLayout,
  Offer,
  How,
  publicPages,
} from "./features/Layouts";
import { PublicLesson } from "./features/Editorial";
import { staticPilot } from "./config";
import {
  lazy,
  Suspense,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, BrowserRouter, Link, useLocation } from "react-router-dom";
import {
  Sun,
  Moon,
  ArrowRight,
  BookOpen,
  FlaskConical,
  UserRound,
  Layers,
  ClipboardCheck,
  Pencil,
  ChartColumn,
} from "lucide-react";
import { brand, empty, type Account, type Progress } from "./config";
import { api, current } from "./services/api";
import { topics } from "./services/catalog";
import Lab, { Graph } from "./features/Lab";
import { Years, Library } from "./features/Library";
const Lesson = lazy(() =>
  import("./features/Study").then((m) => ({ default: m.Lesson })),
);
const Quiz = lazy(() =>
  import("./features/Study").then((m) => ({ default: m.Quiz })),
);
const Cards = lazy(() =>
  import("./features/Study").then((m) => ({ default: m.Cards })),
);
import "./style.css";
const Course = lazy(() => import("./features/Course"));
const Profile = lazy(() => import("./features/Account")),
  Admin = lazy(() => import("./features/Editor")),
  Published = lazy(() =>
    import("./features/Editor").then((m) => ({ default: m.Published })),
  );
const tools = [
  ["Biblioteca", "matematica", BookOpen],
  ["Exercícios", "exercicios", Pencil],
  ["Simulados", "simulados", ClipboardCheck],
  ["Flashcards", "flashcards", Layers],
  ["Laboratório", "laboratorio", FlaskConical],
  ["Progresso", "progresso", ChartColumn],
] as const;
function Resources() {
  return (
    <>
      <h2>Recursos de estudo</h2>
      <div className="resources">
        {tools.map(([name, path, Icon]) => (
          <Link key={path} to={"/" + path}>
            <Icon />
            {name}
            <ArrowRight size={16} />
          </Link>
        ))}
      </div>
    </>
  );
}
function FAQ() {
  return (
    <>
      <h2>Perguntas frequentes</h2>
      {[
        [
          "Por onde começar?",
          "Experimente as três aulas de equações do primeiro grau ou explore o currículo por ano.",
        ],
        [
          "Preciso de uma conta?",
          "A demonstração é gratuita. Visitantes salvam o progresso neste navegador. Para acessar o curso, é preciso ter uma conta elegível e acesso vigente.",
        ],
        [
          "Todo o currículo está disponível?",
          staticPilot
            ? "Esta versão mostra o catálogo dos sete anos e as demonstrações gratuitas."
            : "A Biblioteca mostra o planejamento dos sete anos. A liberação das aulas depende da revisão pedagógica.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}
function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <div className="tag">
            <i /> Ensino Fundamental e Médio
          </div>
          <h1>
            Entenda o cálculo. <em>Veja o que muda.</em>
          </h1>
          <p>
            Explore gráficos, resolva problemas e acompanhe o que já aprendeu.
            Comece com uma aula gratuita de equações do primeiro grau.
          </p>
          <div className="row">
            <Link className="primary" to="/aula/1">
              Experimentar uma aula <ArrowRight size={18} />
            </Link>
            <Link to="/matematica">Ver conteúdos</Link>
          </div>
        </div>
        <div>
          <p className="tag">Demonstração interativa</p>
          <Graph curve />
          <div className="caption">
            Mova os controles e descubra como a parábola muda.
          </div>
        </div>
      </section>
      <How />
      <Years />
      <Offer />
      <FAQ />
    </>
  );
}
const pages: Record<string, string> = {
  assistente:
    "O assistente de dúvidas está desativado. Consulte os exemplos resolvidos nas aulas.",
  privacidade:
    "O modo visitante salva progresso e tema no navegador. Com conta, o Firebase processa credenciais e a plataforma registra perfil e progresso. Não inclua dados sensíveis no perfil. Exclusão em Minha conta. Política preliminar em revisão.",
  termos:
    "Ambiente piloto de estudo individual, com materiais sujeitos a revisão. Sem cobranças ou vínculo institucional com órgãos oficiais. Termos preliminares.",
  restrito: "Acesso restrito.",
  indisponivel: "Conteúdo em preparação.",
  erro: "Erro temporário. Tente novamente.",
  conexao: "Sem conexão. Verifique a rede e recarregue a página.",
};
const Router = staticPilot ? HashRouter : BrowserRouter;
function progressKey() {
  return staticPilot && current ? "progress:" + current.uid : "guest";
}
function guest(): Progress {
  try {
    return JSON.parse(localStorage.getItem(progressKey()) || "null") || empty;
  } catch {
    return empty;
  }
}
function App() {
  const path = useLocation().pathname.replace(/\/$/, "") || "/",
    [, page, id] = path.split("/");
  const [dark, Dark] = useState(localStorage.getItem("theme") === "dark"),
    [account, A] = useState<Account | null>(null),
    [p, P] = useState(guest),
    [msg, M] = useState(""),
    [online, O] = useState(navigator.onLine);
  const [pilotUid, setPilotUid] = useState("");
  const queue = useRef(Promise.resolve());
  const refresh = useCallback(async () => {
    const user = current;
    if (staticPilot) setPilotUid(user?.uid || "");
    if (staticPilot || !user?.emailVerified) {
      A(null);
      P(guest());
      M("");
      return;
    }
    try {
      await queue.current;
      const a = await api<Account>("me");
      if (current === user) {
        A(a);
        P(a.progress || empty);
        M("");
      }
    } catch (e) {
      A(null);
      P(guest());
      M((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (import.meta.env.VITE_FIREBASE_PROJECT_ID)
      import("./services/firebase")
        .then((f) => f.watch(refresh))
        .catch(() => M("Autenticação indisponível."));
    const change = () => O(navigator.onLine);
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    return () => {
      window.removeEventListener("online", change);
      window.removeEventListener("offline", change);
    };
  }, [refresh]);
  useEffect(() => {
    if (!account) return;
    const delay =
      account.state === "TRIAL"
        ? Math.min(60000, (account.ends! - account.now) * 1000)
        : 60000;
    const timer = setTimeout(refresh, delay);
    return () => clearTimeout(timer);
  }, [account, refresh]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  const save = useCallback(
    (patch: Partial<Progress>) => {
      const next = { ...p, ...patch };
      P(next);
      if (account) {
        const user = current;
        if (patch.history)
          api("activity", patch.history[0]).catch(() =>
            M("Falha ao salvar acesso."),
          );
        queue.current = queue.current
          .then(async () => {
            if (current === user) await api("progress", next);
          })
          .catch(() => M("Não foi possível sincronizar o progresso."));
      } else localStorage.setItem(progressKey(), JSON.stringify(next));
    },
    [p, account],
  );
  const store = { p, save },
    admin = account?.role === "PLATFORM_OWNER";
  function theme() {
    localStorage.setItem("theme", dark ? "light" : "dark");
    Dark(!dark);
  }
  function screen() {
    switch (page) {
      case "":
        return <Home />;
      case "como-funciona":
        return (
          <>
            <h1>Estudar no Trilhume</h1>
            <How />
            <FAQ />
          </>
        );
      case "escolas":
        return (
          <>
            <h1>Para escolas</h1>
            <p>
              Experimente uma atividade com a turma. Peça aos alunos que
              prevejam onde a parábola corta o eixo vertical. Depois, mude o
              termo constante e confira a previsão.
            </p>
            <Graph curve />
            <p>
              O programa institucional está em avaliação. A demonstração é livre
              e dispensa cadastro da turma.
            </p>
            <Link to="/ajuda">Ajuda e orientações</Link>
          </>
        );
      case "curso":
        if (staticPilot) return <PublicLesson moduleId={id} />;
        return (
          <Course
            key={current?.uid + String(account?.state)}
            id={id}
            account={!!account}
          />
        );
      case "matematica":
        return <Library path={path} p={p} />;
      case "aula":
        return <Lesson id={Number(id)} {...store} />;
      case "material":
        return <Published key={account?.state + ":" + account?.role} id={id} />;
      case "laboratorio":
        return <Lab />;
      case "conta":
        return <Profile account={account} refresh={refresh} />;
      case "administracao":
        return admin ? (
          <Admin page={id || "visao-geral"} />
        ) : (
          <>
            <h1>Acesso restrito</h1>
            <Link to="/conta">Minha conta</Link>
          </>
        );
      case "estudar":
      case "progresso":
      case "favoritos":
      case "historico":
        return (
          <>
            <h1>Meus estudos</h1>
            {account && !staticPilot && (
              <StudyReview key={current?.uid} account={account} />
            )}
            {!p.history.length && (
              <p>Escolha uma aula para começar seu histórico de estudo.</p>
            )}
            {staticPilot && (
              <Link to="/matematica" className="primary">
                Explorar catálogo →
              </Link>
            )}
            {!staticPilot && (
              <Link className="primary" to="/curso">
                Curso, anotações e diagnóstico →
              </Link>
            )}
            <p>
              {account
                ? "Conta conectada"
                : pilotUid
                  ? "Conta conectada · Dados deste navegador"
                  : "Visitante · Dados deste navegador"}
            </p>
            <Link className="primary" to={"/aula/" + (p.history[0] || 1)}>
              {p.history.length
                ? "Continuar estudando"
                : "Iniciar primeira aula"}{" "}
              →
            </Link>
            <h2>Equações do primeiro grau</h2>
            <p>
              {p.done.length} de 3 aulas concluídas · {p.answers.length}{" "}
              exercícios realizados ·{" "}
              {p.answers.length
                ? Math.round(
                    (100 * p.answers.filter(Boolean).length) / p.answers.length,
                  ) + "% de acertos"
                : "Sem respostas ainda"}
            </p>
            <progress max="3" value={p.done.length} />
            <p>
              Último simulado ·{" "}
              {p.scores.length ? p.scores.at(-1) + " de 3" : "Não realizado"}
            </p>
            {(
              [
                ["Histórico", p.history],
                ["Favoritos", p.stars],
                ["Concluídas", p.done],
              ] as const
            ).map(([title, ids]) => (
              <section key={title}>
                <h3>{title}</h3>
                {ids.length
                  ? ids.map((i) => (
                      <Link className="line" key={i} to={"/aula/" + i}>
                        {topics[i - 1]?.title}
                      </Link>
                    ))
                  : "Nenhuma aula ainda."}
              </section>
            ))}
            <Years />
            <Resources />
            <Link to="/assistente">Assistente de dúvidas</Link>
          </>
        );
      case "exercicios":
      case "simulados":
      case "flashcards":
        return (
          <article>
            {!staticPilot && (
              <Link className="line" to="/curso">
                Avaliações e novos exercícios por ano →
              </Link>
            )}
            <span className="tag">Piloto · Em revisão pedagógica</span>
            <h1>{tools.find((t) => t[1] === page)?.[0]}</h1>
            <h3>Equações do primeiro grau</h3>
            {page === "flashcards" ? (
              <Cards />
            ) : page === "exercicios" ? (
              <Quiz {...store} />
            ) : (
              <Quiz {...store} start={12} end={15} exam />
            )}
          </article>
        );
      case "ajuda":
        return <FAQ />;
      case "configuracoes":
        return (
          <>
            <h1>Configurações</h1>
            <button onClick={theme}>Alternar tema</button>{" "}
            <button
              onClick={() => {
                if (confirm("Apagar progresso de visitante?")) {
                  localStorage.removeItem(progressKey());
                  localStorage.removeItem("trilhume-study-v1");
                  if (!account) P(empty);
                }
              }}
            >
              Limpar progresso local
            </button>
          </>
        );
      case "planos":
        return (
          <>
            <h1>Planos</h1>
            <Offer />
            <FAQ />
          </>
        );
      default:
        return (
          <>
            <h1>{pages[page] ? page : "Página não encontrada"}</h1>
            <p>{pages[page]}</p>
            <Link to="/matematica">Voltar à biblioteca</Link>
          </>
        );
    }
  }
  return (
    <div className={dark ? "dark site" : "site"}>
      <header>
        <div className="wrap">
          <Link className="logo" to="/">
            <b>{brand.symbol}</b>
            {brand.name} <span>{brand.subject}</span>
          </Link>
          {publicPages.has(page) ? (
            <PublicLayout />
          ) : (
            <nav aria-label="Site">
              <Link to="/">Início</Link>
              <Link to="/planos">Planos</Link>
            </nav>
          )}
          <div className="actions">
            <button aria-label="Alternar tema" onClick={theme}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <Link to="/conta">
              <UserRound size={18} />
              {account || pilotUid ? "Conta" : "Entrar"}
            </Link>
          </div>
        </div>
      </header>
      <main className="wrap">
        {admin && <Link to="/administracao">ADMINISTRAÇÃO GERAL</Link>}
        {!online && <p>Sem conexão. Sincronização indisponível.</p>}
        <output>{msg}</output>
        {account?.state === "TRIAL" && (
          <p>
            Restam até {Math.ceil((account.ends! - account.now) / 3600)} horas ·
            Fim em{" "}
            {new Date(account.ends! * 1000).toLocaleString("pt-BR", {
              timeZone:
                Intl.DateTimeFormat().resolvedOptions().timeZone ||
                "America/Sao_Paulo",
              timeZoneName: "short",
            })}{" "}
            · <Link to="/planos">Planos</Link>
          </p>
        )}
        {account?.state === "EXPIRED" && (
          <p>
            Seu teste terminou. Seu progresso continua salvo.{" "}
            <Link to="/planos">Conhecer planos</Link> ·{" "}
            <Link to="/progresso">Meu progresso</Link> ·{" "}
            <Link to="/aula/1">Aulas gratuitas</Link>
          </p>
        )}
        <Suspense fallback="Carregando…">
          <div key={path}>
            {publicPages.has(page) ? (
              screen()
            ) : page === "administracao" ? (
              <AdminLayout>{screen()}</AdminLayout>
            ) : (
              <StudentLayout>{screen()}</StudentLayout>
            )}
          </div>
        </Suspense>
      </main>
      <footer className="wrap row">
        {[
          "ajuda",
          "planos",
          "privacidade",
          "termos",
          "configuracoes",
          "assistente",
        ].map((v, i) => (
          <Link key={v} to={"/" + v}>
            {
              [
                "Ajuda",
                "Planos",
                "Privacidade",
                "Termos",
                "Configurações",
                "Assistente",
              ][i]
            }
          </Link>
        ))}
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <Router>
    <App />
  </Router>,
);
