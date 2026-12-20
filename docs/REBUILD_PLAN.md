# Trilhume · reconstrução local

A main consultada corresponde a f418b1987cc185eb152fb222fc917dcf607a59a0. A branch rebuild/trilhume-v2 parte de a802a2f. Antes das alterações, os commits 1021ea9, 135f17e e a802a2f já haviam acrescentado o pacote curricular, a busca da Biblioteca e a edição estática. A comparação integral com inventario_preservar.json confirmou as duas listas do manifesto. A fila CSV coincide em ID, URL e título nos 362 casos. Os 781 nós de navegação são preservados separadamente. A base local iniciou com 34 testes passando e backup SQLite verificado. O histórico está preservado em backup/trilhume-a802a2f.

1. F0 · Conferir identidade dos nós e relações, impedir renumeração silenciosa e testar restauração antes de migrar.
2. F1 · Separar apresentação, estudo e painel. Testar os seis tamanhos, tema, navegação e disponibilidade real.
3. F2 · Entregar apenas metadados públicos, isolar corpos e arquivos por direito no Worker, preservar progresso na expiração. Testar negações antes da edição.
4. F3 · Manter o Asaas restrito a sandbox, verificar webhook, reprocessamento e estornos em banco descartável. Sem autorização comercial.
5. F4–F5 · Validar o exemplar 6-1t1 e a fila por ID. Exigir curadoria, diversidade e revisão antes de promover conteúdo. Não contar aulas agrupadas como tópicos completos.
6. F6 · Conferir revisão, histórico individual, simulado, gestão e isolamento de instituições.
7. F7 · Registrar evidências e bloqueios A01–A22. Nenhuma mudança remota faz parte desta execução.

O React usa src/main.tsx e src/features. As rotas passam por worker/index.ts, worker/identity.ts e worker/access.ts. O curso usa worker/course.ts e worker/editorial.ts. A base é D1 com migrações SQL, semente scripts/db.mjs e réplica SQLite. Dados editoriais antigos vieram de database/course e database/editorial. As rotas do piloto e os materiais já públicos são históricos. O lançamento pago exige conteúdo novo em armazenamento privado, revisão legal e decisão da titular sobre o histórico público.
