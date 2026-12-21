# Trilhume Matemática · checkpoint de janeiro de 2027

Branch local `launch/janeiro-2027`, a partir de `109a501`. **Lançamento bloqueado.** A entrega é uma versão local para revisão com o acervo reservado. O GitHub e o site publicado ainda servem a versão anterior. Nenhuma cobrança financeira, alteração de visibilidade ou contratação de serviço foi realizada.

## Retomada da homologação e de 3-1t2

A proprietária confirmou que a homologação ainda não existe. O commit `f4096f1` adiciona o modelo de Worker e D1 separados, o roteiro de ensaio com Firebase e Asaas Sandbox, testes de consentimento e exclusão e a checagem de fontes em todos os tópicos. O empacotamento com a configuração de homologação passou em `--dry-run`. A validação ao vivo depende das contas de teste, do Worker e da configuração de segredos. As consultas oficiais a MEC, Planalto e Asaas retornaram HTTP 403. A aprovação jurídica permanece pendente. [Registro da homologação e fontes](REVISAO_HOMOLOGACAO.md).

A revisão reservada `3-1t2` acrescentou 39 questões, duas resoluções e uma aula ampliada, preservando enunciado e ID da primeira questão. O banco de 40 itens foi recalculado. O acervo atualizado tem 12.242 itens de prática, 2.431 de avaliação e 1.578 exemplos. Dois tópicos do 3º EM têm bancos de 40 itens na distribuição solicitada e 57 seguem introdutórios. A próxima aula é `3-1t3`. A checagem de fontes registrou referência oficial e curadoria externa pendentes para os 362 tópicos. O parecer de lançamento continua bloqueado.

## O que foi implementado

| Commit    | Entrega                                                                                                                                                                                                                 | Arquivos principais                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `cc742c8` | Mensalidade de R$ 19,00 e teste de 168 horas definidos no Worker. Comissão e taxa zeradas, programa institucional fechado. Verificação de e-mail e MFA.                                                                 | `worker/offer.ts`, `worker/access.ts`, `worker/index.ts`, `src/features/Account.tsx`                                              |
| `03f5c65` | Cliente, assinatura e fatura Asaas Sandbox. Eventos persistidos e deduplicados, consulta à cobrança canônica, retentativas e reconciliação periódica. Renovação, cancelamento, histórico e indicadores administrativos. | `worker/payments.ts`, `worker/metrics.ts`, `database/migrations/0012_launch.sql`, `src/features/Billing.tsx`                      |
| `909124a` | Importação privada do 3º EM e revisões adicionais sem trocar IDs. Modelos manipuláveis, exercícios, recuperação de falhas de leitura e testes das páginas.                                                              | `scripts/third.mjs`, `scripts/editorial.mjs`, `src/features/Interactive.tsx`, `src/features/models.json`, `tests/browser.spec.ts` |
| `f4aa37c` | Sitemap, títulos públicos, exclusão de áreas privadas do sitemap, verificação de empacotamento e testes de reativação e estorno tardio.                                                                                 | `src/publicRoutes.ts`, `worker/index.ts`, `tests/access.test.ts`, `.github/workflows/quality.yml`                                 |

A área pública tem apresentação, benefícios, demonstração, plano, perguntas frequentes, ajuda, contato e minutas legais. O contato usa `SUPPORT_EMAIL` quando configurado. Minha conta reúne verificação, perfil, teste, consulta, fatura e gestão da assinatura sandbox. A autorização administrativa exige UID da titular, MFA e sessão válida no Worker. O painel consulta perfis, testes, contratos, vigências, conversão, retenção e progresso editorial. As cifras dependem dos registros em D1. O fluxo financeiro usa fatura hospedada pelo Asaas. O checkout envia os dados do pagador no cadastro do cliente e guarda no banco o identificador do provedor.

## Acervo e validação

| Medida                                               | Resultado                                                                                                                                                                                                                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Catálogo preservado                                  | 781 nós, 73 módulos, 362 tópicos. A comparação literal de ano e título indicou 173 candidatos únicos a vínculo e 608 nós sem correspondência literal.                                                                                                              |
| Tópicos com texto e prática renderizados             | 362 com a importação reservada, incluindo os 59 do 3º EM.                                                                                                                                                                                                          |
| Tópicos que cumprem todos os critérios de lançamento | 0. Aprovação pedagógica humana registrada em 0.                                                                                                                                                                                                                    |
| Exercícios e avaliações na versão local              | 12.242 itens de prática e 2.431 de avaliação. Outros 196 itens do motor modular são contados à parte.                                                                                                                                                              |
| Questões novas nesta etapa                           | 137 do 3º EM e uma errata do 6º, total de 138. A nova questão da errata usa o mesmo ID da anterior. Foram recalculados os 137 gabaritos do 3º EM e conferida a leitura posicional na errata.                                                                       |
| Bancos novos de 40 itens                             | `3-1t1` e `3-1t2`, ambos na revisão 2. Distribuição de 10 fundamentais, 12 de aplicação, 10 intermediários, seis avançados e dois desafios. Os itens novos dessa revisão são numéricos. Falta diversificar formatos e verificar referências complementares.        |
| Elaboração restante                                  | 57 introduções do 3º EM com uma questão cada. O piloto `6-1t1` tem 40 questões na revisão privada, com 33 gabaritos objetivos conferidos e sete discursivas com critérios. A distribuição do piloto segue a rubrica antiga.                                        |
| Originalidade do legado                              | Zero duplicatas literais após a errata dentro dos tópicos. Ao trocar números por marcadores, aparecem 12.688 ocorrências repetidas. A heurística orienta triagem.                                                                                                  |
| Exemplos e materiais                                 | 1.578 exemplos resolvidos, 57 imagens do legado, três vídeos e dois textos reservados do piloto.                                                                                                                                                                   |
| Interatividade                                       | 34 famílias de modelos adequadas a conjuntos de tópicos e uma oficina de agrupamento. São 114 tópicos mapeados, com controles e reinício verificados no navegador. Ainda faltam modelos pertinentes em 248 tópicos e revisão pedagógica das aplicações existentes. |

O manifesto por ID está em `docs/REBUILD_PROGRESS.json`. A auditoria completa em `.local/qa/quality.json` registra também contagens, revisões e candidatos a vínculo. A fila é incremental. O primeiro ponto de retomada desta entrega foi `3-1t2`, mantendo IDs e o progresso. Consolide a rubrica do piloto `6-1t1` na sequência e revise os vínculos com os documentos oficiais. Preserve o histórico de `6-1t3` junto da errata já aplicada.

## Testes e evidências

| Verificação                      | Resultado                                                                                                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instalação, D1, lint e builds    | `npm ci`, `npm run db`, `npm run local`, `npm run lint`, `npm run build`, `npm run build:pages` passaram. O JS inicial caiu de 622,62 kB para 350,19 kB após carregar a aula sob demanda.                                                     |
| Unitários e integração           | 54 aprovados em cinco arquivos. Incluem fronteira de 168 h, isolamento por UID, MFA, cancelamento, estorno tardio, chave incompatível, reativação e renovação com provedor simulado.                                                          |
| Navegador                        | 15 aprovados. Foram conferidos 73 módulos, modelos, teclado, toque a 320 px, prova, persistência, proteção de mídia e nova tentativa após 503. Uma rodada anterior recebeu 503 durante a importação. A suíte passou com o banco estável.      |
| Verificação integral renderizada | 362/362 rotas com teoria exibida, prática selecionável e gabaritos fora da resposta inicial. Zero erros capturados em `scripts/rendered.mjs`.                                                                                                 |
| Carga local                      | 200 jornadas de visitante, até 20 em paralelo, 600 requisições e zero falhas. p50 de 100 ms, p95 de 194 ms e p99 de 304 ms. A medição cobre D1 e Worker locais. A meta de 200 assinantes reais ainda requer teste autenticado em homologação. |
| Segurança de artefatos e dados   | Varredura de build público e verificação de migração passaram. Importação em memória repetida e cópia SQLite restaurada e comparada linha a linha. `wrangler deploy --dry-run` concluiu o empacotamento.                                      |
| Imagens                          | 21 capturas, incluindo duas da revisão de plano cartesiano. Estão em `.local/qa/screens` no pacote reservado.                                                                                                                                 |
| Bloqueios confirmados            | `npm run validate:links` retorna pendência de fontes externas. `npm run release:check` retorna bloqueio de lançamento para os 362 tópicos e para as evidências operacionais pendentes.                                                        |

## Como reproduzir

Extraia o ZIP em uma pasta privada. Preserve `.local/private`, que contém conteúdo inédito e gabaritos. No terminal, dentro de `matematica`, com Node 24, execute:

```bash
npm ci
npm run local
npm run build
npm start
```

Abra `http://127.0.0.1:8787/`. A aula ampliada fica em `/curso/3-1?topico=1`. Para verificar o conjunto, mantenha o servidor local estável durante `npm run e2e`, `node scripts/rendered.mjs` e `node scripts/launch-load.mjs`. A prévia de aluno sem conta só funciona no ambiente local em loopback. O acervo reservado fica fora do Git e do build público. O ZIP é a entrega completa desta etapa.

## Checklist de homologação e lançamento

- [ ] Provisionar Worker, D1 e projeto Firebase separados para homologação. Antes de importar, exportar o banco de destino e ensaiar a restauração em uma instância separada. Aplicar somente as migrações faltantes até `0012_launch.sql`.
- [ ] Então autorizar o domínio no Firebase, configurar a conta da titular e testar e-mail, recuperação, logout, TOTP e revogação reais. Inserir `OWNER_UID` no Worker e usar as variáveis Firebase correspondentes de `.env.example`. Manter o fluxo de menores em aprovação pelo responsável até revisão jurídica.
- [ ] Configurar separadamente `ENVIRONMENT=sandbox`, `BILLING_ENABLED=sandbox`, `ASAAS_ENV=sandbox`, `APP_BASE_URL` com HTTPS e os dois segredos distintos no Worker. Usar dados de teste autorizados. Confirmar operações na API Asaas Sandbox, incluindo conta nova, fatura, confirmação, faturamento recorrente, suspensão e estorno. A consulta à documentação oficial nessa sessão retornou HTTP 403 e exige nova verificação.
- [ ] Validar política de retenção e exclusão, termos, privacidade, cancelamento, regras fiscais e atendimento. A exclusão local bloqueia contratos ativos. O tratamento de dados retidos pelo provedor e a comunicação prévia de vencimento ainda precisam de definição e teste.
- [ ] Separar acervo premium futuro em origem privada. Conteúdos legados que já constaram do Git público podem continuar acessíveis no histórico. Confirmar etapas, revisões, licenças, fontes oficiais e a cobertura real de componentes e exercícios antes de liberar a venda.
- [ ] Ensaiar o webhook, rotinas agendadas, recuperação de falhas em cadastro de cliente, fila de conciliação, carga autenticada e acessibilidade com leitor de tela e aparelhos físicos. Configurar alertas para 5xx, 429, fila parada e divergências financeiras sem registrar segredos ou conteúdo de alunos.
- [ ] Após aprovação e autorização expressa, executar a implantação de lançamento. O adaptador desta branch habilita exclusivamente Sandbox. Pagamento em produção, atualização da forma de pagamento pelo provedor e Pix Automático seguem pendentes. Em falha, preservar eventos e dados pagos, suspender novas contratações e restaurar a última revisão do Worker compatível após verificar o banco.
