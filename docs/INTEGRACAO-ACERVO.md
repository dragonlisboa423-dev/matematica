# Integração do acervo do 6º EF ao 2º EM

Branch `integracao/acervo-6ef-2em`. Base `f418b1987cc185eb152fb222fc917dcf607a59a0`. A integração preserva a correção já existente em `src/config.ts` para inicialização do Worker. Antes da importação, foi criada uma cópia SQLite em `.local/backups/pre-acervo-f418b19.sqlite`. Ela é local e fica fora do Git.

## Conteúdo integrado

| Ano | Módulos | Tópicos | Exercícios | Exemplos | Avaliações |
|---|---:|---:|---:|---:|---:|
| 6º EF | 13 | 68 | 2.720 | 340 | 544 |
| 7º EF | 10 | 44 | 1.760 | 220 | 352 |
| 8º EF | 9 | 43 | 1.720 | 215 | 344 |
| 9º EF | 10 | 46 | 1.840 | 230 | 368 |
| 1º EM | 9 | 47 | 1.880 | 235 | 376 |
| 2º EM | 11 | 55 | 2.200 | 275 | 440 |
| Total | 62 | 303 | 12.120 | 1.515 | 2.424 |

A semente lê apenas `database/editorial/curso_completo.json`. O manifesto confere títulos, IDs e imagens. Os 57 PNGs têm vínculo editorial e estão em `public/acervo`. Os módulos antigos mantêm seus IDs, revisões e avaliações. Os 11 módulos do 3º EM e os 269 itens anteriores permanecem no banco.

A rota `/curso/6-1?topico=1` abre a aula individual. A navegação aproveita o índice por ano, unidade e módulo. Cada tópico apresenta os textos, exemplos, referências e ilustrações do acervo. Os exercícios mantêm ID, enunciado, solução e classificação de origem. O navegador recebe os enunciados inicialmente. Após cada envio, o Worker retorna a resolução daquele item. Atividades discursivas usam revisão com rubrica, sem pontuação automática. Resultados autenticados ficam separados por UID no D1. Visitantes usam armazenamento local.

Os diagramas são exemplos didáticos separados dos itens avaliativos. Os controles nativos funcionam com teclado e apresentam um resumo textual. Há visualizações para reta, barras de fração, balança, transformações cartesianas, funções, ciclo trigonométrico, triângulo, produto matricial, volumes, rede do cubo, árvore de escolhas, Pascal, estatística, setores, conjuntos e orçamento. A ilustração do arquivo acompanha a interação e tem alternativa textual e ampliação.

## Operação e migração

Com Node 24 execute `npm ci`, `npm run build`, `npm run local` e `npm start`. A prévia usa a porta 8787 e o modo local já definido no repositório. A rota editorial é fechada fora desse modo. O Pages continua sendo o piloto estático. A sincronização autenticada depende da configuração Firebase existente.

A migração aditiva `0007_editorial.sql` cria `editorial_topics` e `editorial_attempts`. O importador valida os dados antes de gravar e usa o processo de semente existente. SQLite executa a semente em uma transação. A execução repetida preserva o corpo já importado e as tentativas. Para uma revisão futura, usar migração específica com controle de versão, mantendo os IDs. A proteção por chave estrangeira impede entradas órfãs. O rollback preferencial é restaurar o snapshot local após conferir alterações posteriores. Se for necessário retirar só a funcionalidade, reverter o código deixa as duas tabelas intactas. Remover as tabelas descartaria as tentativas do acervo e exige exportá-las antes.

## Evidências

- SQLite isolado recebeu a mesma semente duas vezes. Os 303 registros mantiveram o mesmo hash, uma tentativa de controle sobreviveu, os 269 itens legados e os 11 módulos do 3º EM permaneceram. `integrity_check` retornou `ok` e `foreign_key_check` não retornou linhas.
- Gabaritos recalculados independentemente em três famílias de enunciados. Foram 7 conversões romanas, 34 contagens inclusivas de inteiros e 17 amortizações constantes. Os 58 valores conferiram.
- Testes unitários cobrem frações, casas decimais, conjuntos, tuplas, intervalos, monômios em π, radicais simples, polinômios em forma de soma e revisão discursiva. Teste de integração exercita acesso desabilitado fora da prévia, ausência de gabarito anterior ao envio, resposta certa e errada e isolamento entre dois usuários simulados.
- Lint, build TypeScript e Vite, 34 testes unitários e de integração e 8 testes Playwright passaram. O Playwright abriu os 73 módulos e conferiu os 57 PNGs via HTTP. A segunda importação no D1 local devolveu 303 tópicos, 62 módulos do acervo e 269 itens anteriores.

## Pendências comprovadas

- O acervo permanece em revisão editorial. As 58 verificações independentes cobrem três famílias. Ainda faltam auditoria independente das demais famílias e dos enunciados, calibração pedagógica e validação oficial da BNCC. As estatísticas originais estão em `docs/editorial/validacao_6_ao_2.json`.
- O exercício `6-1t3-ex-13` e a avaliação `6-1t3-assessment-53` usam o mesmo enunciado. Outros itens compartilham famílias paramétricas. Essa avaliação serve para estudo com feedback, e precisa de um banco distinto e regras de aplicação para funcionar como exame formal.
- O corretor usa equivalências restritas. Expressões simbólicas fora das formas implementadas, estruturas com notação ambígua e discursivas seguem para conferência. A rubrica aparece ao estudante. Falta uma fila de correção humana no painel.
- As interações cobrem as famílias principais. Alguns desdobramentos do plano visual permanecem estáticos ou simplificados, incluindo arrastar vértices, rotação tridimensional, dobra animada, pivoteamento de matrizes e sorteio estatístico. Testes físicos com leitor de tela e telas sensíveis ao toque também ficam pendentes.
- O editor administrativo anterior continua operando sobre o conteúdo anterior. Falta um ciclo de aprovação e publicação independente para o acervo, que só está disponível na prévia local. Login Firebase real, D1 remoto e publicação estão fora dos testes locais.
