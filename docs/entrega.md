# Entrega das etapas 01 a 04

## Escopo e decisões

A Trilhume começa por Matemática, com reforço, autonomia e preparação para provas do 6º EF ao 3º EM. O catálogo admite outras disciplinas. O piloto é gratuito e funciona sem serviços externos. A estrutura para planos de disciplina, direitos institucionais e acesso temporário fica separada dos papéis. A expansão multidisciplinar, contratos e operação financeira continuam pendentes. Nenhuma publicação foi feita.

A marca indicada na etapa 04 substitui o nome provisório da etapa 02. O único arquivo existente modificado foi README.md. Foram criados os seguintes grupos de arquivos.

| Local | Entrega |
| --- | --- |
| AGENTS.md, .env.example, .gitignore, .nvmrc, package.json, package-lock.json | Regras, configuração segura, versões e comandos |
| index.html, vite.config.ts, tsconfig.json, eslint.config.js, playwright.config.ts, wrangler.jsonc, public/_headers, .github | Build, segurança e automação proposta |
| src/main.tsx, config.ts e style.css em src | Navegação, planos, painel e temas |
| src/features, src/subjects e src/services | Biblioteca, piloto, exercícios, laboratório, leitor, interfaces, Firebase e administração |
| worker/index.ts, identity.ts, access.ts e payments.ts em worker | API, identidade, permissões e contrato de pagamentos |
| database/migrations, database/seeds, scripts | Quatro migrações, currículo, importador e relatório |
| tests e docs | Suítes de validação e instruções permanentes |

## Conferência dos dados

Comparação sequencial com a parte anual do texto recebido confirmou os 722 itens originais, com remoção de pontuação final. São 586 conteúdos e 136 subdivisões. O piloto adicionou uma subdivisão e três tópicos. Com 45 unidades, sete anos, duas etapas e a disciplina, a árvore totaliza 781 nós. Há seis trilhas independentes. O relatório anual está em [curriculum.md](curriculum.md). A comparação com o texto do projeto não certifica conformidade com a BNCC.

Os bancos SQLite e D1 emulados passaram em integrity_check e foreign_key_check e mantiveram 781 IDs únicos após reimportação. O banco SQLite sem dados pessoais ocupa 610.304 bytes. Os arquivos auxiliares do emulador variam ao longo da execução.

## Execução validada na máquina atual

- Instalação npm, ESLint, TypeScript estrito e Vite passaram. O empacotamento final separou o catálogo e o módulo de estudo. O ESLint 9 instalado emitiu aviso de fim de suporte e precisa de atualização futura.
- Vitest executou 19 testes. Incluem conferência dos 15 gabaritos, papéis, MFA, revogação, consentimento, tentativa duplicada e concorrente, expiração aos 604.800 segundos, direitos pagos simulados, isolamento de progresso, falhas de serviços, auditoria, cortesia e versões. Algumas verificações compartilham o mesmo teste. A identidade foi substituída apenas na suíte, com SQLite em memória como adaptador de D1. O teste concorrente não mede carga distribuída.
- Playwright executou três testes no Chromium. Verificou navegação, progresso e favoritos após recarga, restrição da administração, busca, filtros, tema, laboratório, flashcards e avaliação. Conferiu a resposta HTTP do shell SPA para as 781 URLs e renderizou páginas representativas nas larguras 320, 360, 390, 768, 1024 e 1440. Não houve inspeção visual individual de cada URL.
- O build local e o Worker foram iniciados em conjunto na porta 8787. Reinicie o Worker depois de reconstruir dist para atualizar o índice de arquivos.

## Ativação futura

Siga [security.md](security.md) para vincular a proprietária. Autenticação real, recuperação e MFA ainda precisam de teste com Firebase. O painel tem 18 subseções, com dados locais quando existentes e áreas preparatórias sem telemetria ou integração externa. Eventos financeiros, IA, infraestrutura externa e licenciamento comercial não foram ligados. Consulte [roadmap.md](roadmap.md) e [costs.md](costs.md) antes de qualquer disponibilização pública.
