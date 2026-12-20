# Lote 12 — resultado da integração

Estado parcial. O curso guiado abrange os sete anos com aulas agrupadas e correção funcional. Não há ano integralmente finalizado. O progresso por lote está em [CONTENT_PROGRESS.md](CONTENT_PROGRESS.md). O [manifesto](content-manifest.json) separa os 781 nós anteriores dos 362 objetivos temáticos solicitados. A lista autoral é uma base de trabalho que ainda não foi confrontada com as fontes oficiais.

## Reprodução

Na raiz, com Node 24 e dependências instaladas, execute npm run local, npm run lint, npm test, npm run build e npm run e2e. Para estudo local, execute npm start e abra /curso na porta 8787. O comando npm start configura COURSE_PREVIEW apenas para o Wrangler local. Fora da prévia, a API do curso serve somente módulos PUBLISHED. O conteúdo desse curso é gratuito quando publicado. O controle premium dos materiais anteriores continua separado. A interface de desenvolvimento de materiais em Administração Geral exige UID autorizado, MFA e autenticação recente para gravar.

## Evidências nesta instância

| Verificação | Resultado |
|---|---|
| Importador scripts/course.mjs | 43 unidades, 73 módulos, 362 tópicos, 196 questões e 73 vínculos de geradores. Fórmulas renderizadas pelo KaTeX em modo estrito |
| SQLite e D1 local | Importações repetidas, 269 IDs distintos de itens em cada banco. integrity_check retornou ok e foreign_key_check não retornou violações |
| npm run lint e npm run build | ESLint, TypeScript estrito e Vite aprovados |
| Vitest | 32 testes passaram em três arquivos, incluindo gabaritos, revisão, isolamento de notas e respostas, autenticação simulada, direitos, vínculo de exercícios gerados e domínio numérico |
| Chromium via Playwright | 7 testes passaram. Os 73 módulos foram renderizados em 360 px com primeiro tópico, fórmula, objetivo e resumo. Testes adicionais examinaram 320 px no curso e seis larguras nas rotas originais. O teste das 781 URLs antigas verifica o shell HTTP |
| node scripts/backup.mjs | Arquivo SQLite de 1.019.904 bytes na execução local. Cópia reaberta e verificada por integridade e contagens. Não inclui o D1 remoto |
| node scripts/smoke.mjs com npm start | 270 requisições locais, até oito em paralelo. Um índice e 269 solicitações de questões sem gabarito no retorno. Percentil 95 observado de 69 ms nesta execução |

O teste local verifica disponibilidade e consistência em carga pequena. Não simula 5.000 assinantes nem mede estudantes simultâneos. Não foi testado desempenho em produção, duração de sessão real, funcionamento em Android físico ou entrega em redes móveis. Os recursos estáticos usam o build do Vite e os componentes do curso, da administração e de estudo são carregados sob demanda. O índice atual traz todos os módulos numa leitura. Antes de aumentar muito a coleção, separar índice de corpos paginados e medir cache de conteúdo público. Respostas individuais e notas são privadas, sem cache público.

## Persistência

As migrações 0005 e 0006 acrescentam unidades, módulos com seções JSON, itens, respostas, notas, favoritos, relatos e versões do curso. A correção no Worker aceita entradas numéricas e fracionárias e há dois modos de treino com opções. O visitante usa armazenamento local. O usuário verificado usa o próprio UID no D1. O índice de erros usa respostas efetivamente registradas. A edição de JSON preserva os identificadores e exige revisão antes da publicação. A semente respeita revisões administrativas acima de 1. O piloto original não foi convertido em exame seguro.

Os testes encontraram e corrigiram o uso de um caractere acentuado em modo matemático, a ausência inicial da referência de gerador para respostas autenticadas, um valor ausente na lista de conferência de gabaritos e a seleção ambígua do resultado da calculadora no teste de navegador.

Nenhum serviço pago, publicação ou envio externo do novo código foi realizado. Consulte [CONTENT_SOURCES.md](CONTENT_SOURCES.md), [PEDAGOGICAL_REVIEW.md](PEDAGOGICAL_REVIEW.md) e [REMAINING_TASKS.md](REMAINING_TASKS.md) antes de continuar.
