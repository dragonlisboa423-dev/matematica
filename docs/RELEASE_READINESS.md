# Trilhume Matemática · parecer de lançamento

**20/12/2026 · NO-GO para produção.** A versão local está disponível para revisão técnica e pedagógica. GitHub, Pages, Firebase, D1 remoto, visibilidade, permissões e cobranças permanecem inalterados. O site aberto pelo público continua na versão anterior. Nenhuma credencial de administradora foi criada ou alterada.

A base auditada da main é `f418b1987cc185eb152fb222fc917dcf607a59a0`. A reconstrução partiu de `a802a2f` com o acervo anterior já importado. O código testado está em `8d3704e`, branch local `rebuild/trilhume-v2`. A versão anterior está preservada em `backup/trilhume-a802a2f`.

## O que abrir

O arquivo privado de entrega contém a pasta `matematica`, inclusive a pasta oculta `.local/private/6-1t1`. Mantenha o ZIP e essa pasta em local restrito. Eles contêm a aula autoral e o gabarito. A pasta está excluída do Git. As capturas podem ser vistas sem instalar nada. O diagnóstico detalhado por ID está em `evidencias/quality.json`.

Para testar em uma cópia local com Node 24 e npm 11, abra o terminal na pasta matematica e execute na ordem indicada.

```sh
npm ci
npm run validate:content
npm run local
npm run build
npm start
```

Abra http://127.0.0.1:8787/ e depois http://127.0.0.1:8787/curso/6-1?topico=1. A prévia local aceita visitante no endereço de loopback. Não exponha a porta ao público. A versão esperada da aula é 2, com 35 atividades e 5 questões de avaliação. Sem a pasta privada, a versão original fica disponível com 40 atividades e 8 questões. A configuração de prévia é estritamente local. Uma hospedagem estática não executa o Worker.

## Auditoria de conteúdo

- Preservados 781 nós de navegação e 362 identificadores temáticos em 73 módulos. Inventário e CSV conferidos integralmente. Nenhuma colisão de ID ou URL. Há 173 nós com coincidência única de título e ano e 608 sem correspondência literal. Essa é uma lista de candidatos. Não houve migração automática de domínio ou notas.
- O acervo original tem 303 rascunhos do 6º EF ao 2º EM, 12.120 exercícios, 2.424 itens avaliativos, 1.515 exemplos e 57 PNG. O 3º EM continua com 59 assuntos agrupados em 11 módulos. As 196 questões modulares e os 73 geradores seguem separados.
- A leitura local usa 302 rascunhos originais e a versão privada de 6-1t1. Dos 14.536 enunciados de prática e avaliação nesse conjunto, há uma repetição literal após normalização em 6-1t3. Ao substituir números por um marcador, restam 1.847 padrões dentro dos tópicos. As outras 12.689 ocorrências precisam de triagem. A heurística pode agrupar questões legítimas e deixar passar paráfrases ou números romanos. Não representa uma contagem de questões erradas.
- A meta é 14.480 questões distintas, 9.050 componentes e 1.810 recursos verificados. **0 de 362 tópicos aprovados pelo novo contrato**. Há um exemplar privado em revisão, com 40 padrões distintos. Nenhum código oficial atribuído. A fila seguinte é 6-1t2 a 6-1t5, após validar o modelo.
- O exemplar apresenta identificação e objetivos, contagem básica como pré-requisito de entrada, contexto, história, vocabulário, convenções, regras, justificativas, diagrama, tabela, oficina, cinco exemplos, aplicações, erros, estratégias, níveis 10/10/10/5, feedback, resumo, cartões e avaliação com 5 itens. As três videoaulas autorais de 60 s são silenciosas, com texto e transcrição. Há dois textos de apoio. Estes cinco arquivos passaram por validação local. Os componentes 22 e 23 ainda precisam da curadoria externa exigida. História, linguagem, originalidade e rubricas exigem revisão humana.
- O acesso a documentação Asaas, MEC, INEP, PAS/UnB, YouTube e portal da OBMEP foi bloqueado pelo proxy com HTTP 403 nas consultas tentadas. Currículo do DF e edições das matrizes seguem sem comprovação. Não foram inventados links, licenças, páginas ou habilidades.

## Matriz de aceitação

| ID  | Situação     | Evidência e trabalho restante                                                                                                                                                                                                    |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A01 | Parcial P0   | Autorização no Worker para corpo, tarefa, correção e mídia. Catálogo sem corpo. Testar em homologação sem prévia.                                                                                                                |
| A02 | Bloqueado P0 | Adaptador Asaas e conciliação passaram com mocks. Falta confirmar contrato, ambiente e cliente real de sandbox.                                                                                                                  |
| A03 | Bloqueado P0 | Novo build sem exportação das aulas. O repositório e a versão estática anteriores expuseram material. Considerar esse histórico público. Separar acervo futuro em origem privada e decidir o tratamento do legado com a titular. |
| A04 | Bloqueado P0 | D1 configurado com identificador fictício. Nenhum ambiente remoto preparado.                                                                                                                                                     |
| A05 | Local        | Página inicial com demonstração, navegação por área, mensalidade provisória de R$ 19,00 e aviso de indisponibilidade.                                                                                                            |
| A06 | Parcial      | Testes com identidade e rede simuladas cobrem e-mail, conta desativada, UID divergente e revogação. Validar login, MFA, renovação e recuperação reais.                                                                           |
| A07 | Local        | Consentimento, produto, prazo UTC de 168 h, concorrência e limite exato testados. Abuso com várias contas requer acompanhamento.                                                                                                 |
| A08 | Parcial      | UID configurado, MFA, sessão recente para gestão de revisões, auditoria e rejeição de promoção sem evidência. Falta ensaio com duas contas reais.                                                                                |
| A09 | Parcial      | Limites de 120 requisições públicas por minuto por endereço e 60 em rotas privadas limitadas por UID. Prévia local tem cota maior. Falta calibrar borda e tráfego escolar compartilhado.                                         |
| A10 | Local        | Catálogo em páginas de 20 módulos, índice antigo com metadados, corpo sob demanda e respostas privadas sem cache.                                                                                                                |
| A11 | Parcial      | 303 corpos independentes em rascunho. Faltam 59 do 3º EM e revisão dos anteriores.                                                                                                                                               |
| A12 | Parcial      | Imagem protegida, recursos carregados ao abrir, vídeo com transcrição, sumário e oficina no exemplar. Sem curadoria externa validada.                                                                                            |
| A13 | Bloqueado    | A quantidade de itens importados não prova diversidade. Ver auditoria de conteúdo e fila.                                                                                                                                        |
| A14 | Local        | Registro explícito, aliases, comparação com inventário e importação repetida. Validar associações semânticas antes de mesclar históricos.                                                                                        |
| A15 | Parcial      | Tentativas imutáveis por revisão, último resultado, revisão em 1 ou 7 dias e histórico por UID paginado. Histórico modular anterior permanece separado. Limite anterior de 500 no resumo modular permanece.                      |
| A16 | Parcial      | Correção racional e simbólica restrita, dicas e entrega integral por tópico. 33 referências objetivas conferidas, 7 discursivas com checagem estrutural. Faltam revisão independente e simulados completos de todas as etapas.   |
| A17 | Parcial      | Inbox persistente, lease, retentativas, consulta canônica e estorno testados com mocks. Configurar agendamento e alarmes e verificar eventos reais em sandbox.                                                                   |
| A18 | Bloqueado    | Termos preliminares e fluxo de responsável por menores exigem revisão jurídica e adequação à LGPD.                                                                                                                               |
| A19 | Bloqueado    | Conferir BNCC EF/EM, ENEM, PAS por edição e currículo DF em fonte oficial acessível.                                                                                                                                             |
| A20 | Parcial      | Capturas em seis larguras sem transbordamento horizontal nos estados testados. Testar com leitor de tela, Android físico e zoom nativo.                                                                                          |
| A21 | Parcial      | Testes locais e restauração SQLite passaram. Sem carga, backup ou monitoramento remotos.                                                                                                                                         |
| A22 | Parcial      | Atribuição única antes de assinar, vínculo de gestor, valores agregados, comissão provisória de 30% e reversão simulados. Sem transferência ou divisão automática. Validar contrato e limites de privacidade de grupos pequenos. |

## Visualizações por tópico

O motor de tópico sempre monta uma visualização SVG acessível com dois controles, leitura numérica em tempo real e reinício. Seleciona formas de representação por palavras do título, com fallback de grupos. Ela é uma base exploratória e pode usar relações que não correspondem à matemática do tópico específico. A implementação está tecnicamente coberta em 362/362 rotas do manifesto, mas 0/362 esquemas foram revisados e aprovados como específicos. Só o controle e reinício passaram no navegador. Não alegar gráficos de função, construções geométricas ou simulações estatísticas específicas até adaptar e testar cada domínio.

## Testes e reprodução

Linux, Node 24.22.3, npm 11.19.1, Chromium 156, Wrangler local e SQLite. Instalação limpa em diretório isolado com 547 pacotes em 11 s. npm sinalizou dependências obsoletas e scripts de instalação a revisar. Os testes usaram as dependências do ambiente de trabalho. ESLint e TypeScript passaram. Builds Worker e Pages concluídos em 4,53 s e 4,47 s na última rodada do Vite. O bundle inicial supera o aviso de 500 kB. Avaliar divisão de código.

| Comando                                           | Resultado observado                                                                                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm test                                          | 47 testes em 5 arquivos, 1,02 s. Firebase e Asaas simulados.                                                                                                                     |
| npm run e2e                                       | 9 testes em cerca de 90 s. Abrange URLs, 73 módulos, figuras, navegação, teclado, avaliação, imagem, vídeo e leitura.                                                            |
| npm run validate:curriculum -- /caminho/do/pacote | Inventário e fila originais conferidos. Sem argumento, compara os arquivos do projeto.                                                                                           |
| npm run validate:content                          | Validação Zod, arquivos e importação dupla em memória.                                                                                                                           |
| npm run validate:math                             | Conferência independente de referências do exemplar. Não certifica os 303 originais. Execute apenas scripts privados de procedência revisada.                                    |
| npm run validate:migration                        | Importação dupla, integridade, chaves e restauração em cópia descartável comparada linha por linha. Requer npm run db antes.                                                     |
| npm run validate:security                         | Inspeção de 1 arquivo público, 68 de dist e 71 da edição estática. Busca por caminhos, marcadores de conteúdo e segredos de servidor. Não é prova de ausência de todo vazamento. |
| npm run validate:links                            | Falha esperada de curadoria externa. FFmpeg e FFprobe conferiram os arquivos locais. A validação documental não substitui abrir e revisar cada fonte.                            |
| npm run release:check                             | Bloqueio esperado até haver evidências e aprovações vinculadas a checksums. Não publica.                                                                                         |

Com servidor local ativo, executar `node scripts/smoke.mjs` e `node scripts/snapshots.mjs`. O smoke fez 270 requisições locais, paralelismo 8, zero falhas, p50 43 ms, p95 65 ms e p99 70 ms. O perfil mistura leitura do índice e tarefas em prévia. Sem autenticação externa, a medida não permite estimar capacidade para 5.000 assinantes. Em staging autorizado medir 25, 100, 250 e 500 concorrentes com rampas, limites de erro, leituras D1, latência de identidade, alarmes e teto de orçamento previamente definidos.

Foram registradas 19 capturas. Início e oficina em 320, 360, 390, 768, 1024 e 1440 px, planos, estudos, conta, bloqueio administrativo, tema escuro, zoom CSS de 200% e rede simulada. Planos carregou em 1.429 ms com 300 ms de latência, 300.000 bytes/s de download e 75.000 de upload em uma execução. Durante a depuração houve conflito de porta e um seletor de texto apontou para uma mensagem vazia. A suíte passou após reutilizar o servidor e localizar o texto correto. Ajustes finais de espaçamento foram conferidos com novas capturas.

## Decisões reservadas à titular

1. Aprovar o exemplar após leitura, checagem histórica e matemática e validação das fontes. Definir a origem privada do conteúdo. Não enviar o ZIP, arquivos de configuração local, banco ou materiais inéditos a repositório público.
2. Confirmar elegibilidade comercial, contrato com instituições, tratamento de menores, minimização, retenção, exclusão, consentimento do responsável, política de cancelamento, tributos e atendimento. Não abrir cadastro público de menores nesta versão.
3. Com autorização separada, criar homologação isolada para o Worker e D1. Usar domínio autorizado no Firebase. Conferir a conta verificada da titular, cadastrar MFA e inserir o UID exato em TRILHUME_OWNER_UID no Worker. Configurar FIREBASE_PROJECT_ID e FIREBASE_API_KEY no servidor e variáveis web de .env.example no build. Nunca enviar senha, código MFA, chave privada ou token pelo chat.
4. Manter BILLING_ENABLED=false em produção. Só após autorização, usar ENVIRONMENT=sandbox e BILLING_ENABLED=sandbox na homologação. Cadastrar exclusivamente no painel do Worker os segredos distintos ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN. Validar documentação, vínculo entre UID e cliente sandbox, fatura hospedada, cancelamento, evento autenticado, reentrega, estorno, chargeback, conciliação e retentativas. O checkout depende de um cliente previamente vinculado. Não há provisionamento automático de pagador.
5. Nenhum serviço pago contratado e nenhuma cobrança realizada. O custo de operação futura depende de armazenamento e tráfego de vídeo, requisições, leituras e escritas D1, identidade, MFA e tarifas financeiras. Não há cotação verificável. Não assumir gratuidade em produção.

## Implantação e reversão futuras

Após autorização, exportar D1 e testar restauração em instância separada. Aplicar migrações incrementais 0008 a 0011 sobre a base anterior compatível. Validar seed e diferenças por ID privadamente. Instalar apenas revisões autorizadas em staging, desabilitar COURSE_PREVIEW e manter cobrança desligada. Exercitar duas contas, expiração, revogação, mídia, URLs antigas, conta de titular, webhooks e recuperação. Monitorar erros 401, 403, 429 e 5xx, p95, idade da fila, eventos REVIEW e divergências do ledger sem registrar tokens ou respostas pessoais.

Em falha, interromper novos checkouts, preservar eventos, bloquear os corpos afetados e retornar ao último Worker seguro compatível. A versão estática antiga já expôs conteúdo e não serve como fallback pago. Restaurar export em banco separado, conferir integridade e reconciliar alterações posteriores antes de trocar o vínculo. Não apagar progresso, histórico ou pagamentos. A publicação requer autorização expressa após nova auditoria.
