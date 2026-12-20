# Trilhume Matemática

Plataforma em português brasileiro para estudantes do 6º EF ao 3º EM. O piloto gratuito de equações do primeiro grau está em revisão pedagógica.

## Início local

Na raiz do projeto, com Node 24 e npm, execute em ordem

```sh
npm ci
npm run build
npm run local
npm start
```

Abra a porta 8787. O Worker serve a aplicação e a API com D1 local. Nenhuma credencial é necessária para o piloto. Para recarga automática use também `npm run dev` na porta 5173. Para testar operações autenticadas use a porta 8787 com build atualizado.

```sh
npm run db
npm run lint
npm test
npm run build
npm run e2e
```

O build inclui verificação estrita de tipos. O Playwright usa /usr/bin/chromium se disponível. Em outras máquinas instale o navegador com `npx playwright install chromium`. Use `npm run format` para aplicar Prettier.

Consulte [arquitetura](docs/architecture.md), [cobertura por ano](docs/curriculum.md), [conta da Sary](docs/security.md), [integrações](docs/integrations.md), [execução](docs/deployment.md), [custos](docs/costs.md), [dependências](docs/licenses.md) e [pendências](docs/roadmap.md).

## Curso guiado

Depois do build, execute `npm run local` para importar o conteúdo e `npm start` para iniciar o Worker local na porta 8787. Abra **Começar a estudar** ou o caminho `/curso`. Em um Codespace, use o encaminhamento privado da porta 8787. A prévia do curso depende do Worker. O servidor de arquivos sozinho não atende às avaliações.

A variável COURSE_PREVIEW é definida somente no comando de desenvolvimento local. Nunca habilite esse modo em produção. Os módulos estão em revisão. Consulte o [inventário](docs/content-manifest.json), o [mapa](docs/CURRICULUM_MAP.md), a [situação dos lotes](docs/CONTENT_PROGRESS.md) e as [pendências](docs/REMAINING_TASKS.md).
