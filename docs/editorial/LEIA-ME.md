# Trilhume Matemática — acervo consolidado: 6º EF ao 2º EM

Pacote de continuidade para Codex | 20/12/2026 | repositório dragonlisboa423-dev/matematica.

Abra primeiro PROMPT-CODEX.md. A fonte de IDs é o inventário consultado no GitHub: docs/CURRICULUM_MAP.md, database/course/targets.json e scripts/course.mjs. O trabalho não modificou o repositório.

| Ano | Módulos | Tópicos | Exercícios | Exemplos | Avaliação |
|---|---:|---:|---:|---:|---:|
| 6º EF | 13 | 68 | 2720 | 340 | 544 |
| 7º EF | 10 | 44 | 1760 | 220 | 352 |
| 8º EF | 9 | 43 | 1720 | 215 | 344 |
| 9º EF | 10 | 46 | 1840 | 230 | 368 |
| 1º EM | 9 | 47 | 1880 | 235 | 376 |
| 2º EM | 11 | 55 | 2200 | 275 | 440 |
| Total | 62 | 303 | 12120 | 1515 | 2424 |

## Arquivos
- manifest.json: índice canônico com IDs, módulos, títulos, links internos e recursos.
- curso_completo.json: exportação agregada de todos os tópicos, gerada dos JSON individuais para importação de uma vez. Não é uma segunda fonte independente.
- conteudos/: 303 JSON e 303 Markdown. Cada pasta corresponde ao módulo existente. Markdown serve para revisão com soluções visíveis.
- imagens/: 57 PNGs originais mais catálogo de textos alternativos e legendas.
- validacao_6_ao_2.json: métricas reais da geração e verificações.
- originais/: ZIPs anteriores preservados e documentação do pacote 6º/7º.
- fonte-editorial/: insumos e scripts de geração, que não devem ser executados em produção.

## Escopo e metodologia
112 tópicos do lote anterior (6º/7º) foram preservados; 191 novos tópicos do 8º ao 2º foram preparados em 25 propriedades de conteúdo: teoria, objetivos, exemplos resolvidos, estratégias, erros comuns, práticas, avaliação, gráficos e metadados. Os tópicos novos contêm 40 exercícios como variações de três famílias de questões, cinco exemplos e oito itens avaliativos, dos quais seis são enunciados separados que compartilham famílias de prática e dois discursivos com rubricas. 21 tópicos de retomada reutilizam famílias conceituais de tópicos relacionados; parâmetros e seleção são alterados, sem sugerir que se trata de 21 novos métodos pedagógicos.

Cada tópico novo tem uma imagem selecionada pelo conceito; 21 imagens novas se somam às 36 anteriores. Recursos estáticos são reutilizados. Interações reais serão implementadas pelo Codex.

## Qualidade e limites
A cobertura dos IDs do inventário é integral para os seis anos previstos; isso não equivale à cobertura oficial e homologada de todas as habilidades BNCC. O 3º EM (59 tópicos previstos) não faz parte deste lote.

A checagem verificou IDs, quantidades, arquivos e referências visuais. Nos novos tópicos, 7560 respostas numéricas foram avaliadas por aritmética inteira/racional e comparadas com SymPy usando a mesma expressão editorial; trata-se de consistência computacional, não validação independente de cada enunciado. Respostas simbólicas, textos, classificações e discursivas exigem revisão. Alguns temas avançados têm teoria concisa e bancos paramétricos com diversidade limitada, e níveis não foram calibrados com estudantes. As 112 aulas anteriores não foram revalidadas nesta execução. Nenhum conteúdo foi publicado; importação, Firebase, pagamentos, segurança e interface de produção não foram testados aqui.
