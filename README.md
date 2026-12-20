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
