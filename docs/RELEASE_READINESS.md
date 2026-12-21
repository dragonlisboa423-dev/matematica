# Trilhume Matemática · parecer de lançamento

**Janeiro de 2027 · lançamento bloqueado.** A branch `launch/janeiro-2027` tem uma versão local para revisão. Este parecer preserva a matriz de aceitação. As métricas da versão atual, os resultados de teste e a sequência de homologação estão no [checkpoint de execução](EXECUTION_CHECKPOINT.md).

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

Foram preservados 781 nós do catálogo, 362 identificadores temáticos e 73 módulos. A comparação por título e ano indicou 173 coincidências únicas e 608 nós sem correspondência literal. Esses resultados são candidatos para reconciliação editorial. Com o acervo reservado, todos os tópicos têm conteúdo renderizado localmente. A versão atual tem 12.242 questões de prática, 2.431 de avaliação e 1.578 exemplos. Há 57 introduções do 3º EM e dois capítulos ampliados de geometria analítica com 40 itens cada. O exemplar de numeração do 6º ano tem revisão reservada e cinco materiais. Há 12.688 ocorrências legadas que repetem um padrão ao ocultar números. A verificação oficial de referências e a aprovação humana continuam pendentes para todos os 362 tópicos.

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
| A22 | Parcial      | Infraestrutura preservada e programa desativado. Comissão de 0% para janeiro. A ativação depende de autorização expressa e validação contratual.                                                                                 |

## Visualizações por tópico

A auditoria registra 114 tópicos com visualização mapeada, entre modelos reutilizáveis testados por teclado e a oficina de agrupamento. A avaliação do 3º EM inclui teste por toque a 320 px. A pertinência pedagógica de cada uso ainda precisa de revisão. A lista por tópico aparece no manifesto de progresso.

## Testes e reprodução

A matriz de testes atual, as métricas de carga local, as capturas e o procedimento de reprodução estão no [checkpoint de execução](EXECUTION_CHECKPOINT.md).

## Decisões reservadas à titular

1. Aprovar o exemplar após leitura, checagem histórica e matemática e validação das fontes. Definir a origem privada do conteúdo. Não enviar o ZIP, arquivos de configuração local, banco ou materiais inéditos a repositório público.
2. Confirmar elegibilidade comercial, contrato com instituições, tratamento de menores, minimização, retenção, exclusão, consentimento do responsável, política de cancelamento, tributos e atendimento. Não abrir cadastro público de menores nesta versão.
3. Com autorização separada, criar homologação isolada para o Worker e D1. Usar domínio autorizado no Firebase. Conferir a conta verificada da titular, cadastrar MFA e inserir o UID exato em OWNER_UID no Worker. Configurar FIREBASE_PROJECT_ID e FIREBASE_API_KEY no servidor e variáveis web de .env.example no build. Nunca enviar senha, código MFA, chave privada ou token pelo chat.
4. Manter BILLING_ENABLED=false em produção. Só após autorização, usar ENVIRONMENT=sandbox BILLING_ENABLED=sandbox e ASAAS_ENV=sandbox na homologação, com APP_BASE_URL no domínio HTTPS. Cadastrar exclusivamente no painel do Worker os segredos distintos ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN. Validar documentação, vínculo entre UID e cliente sandbox, fatura hospedada, cancelamento, evento autenticado, reentrega, estorno, chargeback, conciliação e retentativas. O checkout cria ou recupera o cliente de testes no provedor.
5. Nenhum serviço pago contratado e nenhuma cobrança realizada. O custo de operação futura depende de armazenamento e tráfego de vídeo, requisições, leituras e escritas D1, identidade, MFA e tarifas financeiras. Não há cotação verificável. Não assumir gratuidade em produção.

## Implantação e reversão futuras

Após autorização, exportar D1 e testar restauração em instância separada. Aplicar migrações incrementais faltantes até 0012 sobre a base anterior compatível. Validar seed e diferenças por ID privadamente. Instalar apenas revisões autorizadas em staging, desabilitar COURSE_PREVIEW e manter cobrança desligada. Exercitar duas contas, expiração, revogação, mídia, URLs antigas, conta de titular, webhooks e recuperação. Monitorar erros 401, 403, 429 e 5xx, p95, idade da fila, eventos REVIEW e divergências do ledger sem registrar tokens ou respostas pessoais.

Em falha, interromper novos checkouts, preservar eventos, bloquear os corpos afetados e retornar ao último Worker seguro compatível. A versão estática antiga já expôs conteúdo e não serve como fallback pago. Restaurar export em banco separado, conferir integridade e reconciliar alterações posteriores antes de trocar o vínculo. Não apagar progresso, histórico ou pagamentos. A publicação requer autorização expressa após nova auditoria.
