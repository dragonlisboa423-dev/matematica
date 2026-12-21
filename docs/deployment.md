# Operação local

Use os comandos do README na raiz. Em sandbox com HOME somente leitura, use um HOME temporário gravável e npm_config_cache em /tmp. npm run db prepara .local/trilhume.sqlite, .local/seed.sql e o relatório. npm run local também aplica as migrações D1 e importa a semente no emulador. Os dois bancos são independentes. Mudanças no catálogo exigem repetir a importação e o build.

Antes de uma publicação autorizada, atribua o ID real do banco ao binding DB, revise os segredos e as permissões, faça backup consistente e valide restauração em cópia isolada com integrity_check e foreign_key_check. Aplique migrações primeiro em homologação e teste rotas e permissões. Restaure a versão anterior dos assets e Worker em caso de regressão. Para migrações irreversíveis preserve snapshot e reconcilie escritas posteriores antes de restaurar. Automatizar backups e testar esse procedimento ainda são pendências. A meta mensal de 99,9% exige monitoramento externo e alertas. O processo local não fornece hospedagem contínua.

## Homologação isolada

O arquivo `wrangler.homologacao.example.jsonc` define um Worker e banco D1 separados. Copie-o para `wrangler.homologacao.local.jsonc`. Preencha os identificadores da hospedagem e do Firebase de testes. Defina a origem de HTTPS do Worker em `APP_BASE_URL` após provisionar o endereço. O arquivo local fica fora do Git.

Configure a mesma aplicação web de testes no build com as variáveis `VITE_FIREBASE_*`. Adicione o domínio de homologação em **Authentication → Configurações → Domínios autorizados**. No Worker, cadastre `FIREBASE_API_KEY`, `OWNER_UID`, `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN`. Use segredos distintos e uma conta exclusiva do Asaas Sandbox. Deixe `BILLING_ENABLED=false` até testar login, verificação de e-mail e MFA da titular. A prévia local fica desabilitada nessa configuração.

Aplique as migrações ao banco explicitamente indicado pela configuração de homologação. Comece com uma amostra editorial aprovada para teste. O seed local contém rascunhos e gabaritos para revisão. Preserve os gabaritos no D1 e mantenha o acervo privado fora dos assets e do Git. Publique a revisão de teste pelo procedimento administrativo vigente e confirme que um visitante anônimo recebe acesso negado às respostas.

Com o ambiente configurado, execute os casos abaixo com contas sintéticas. Registre data, revisão, resultado esperado e observado. Use identificadores de teste abreviados no relatório. Anexe apenas evidências sem tokens, dados de estudantes, CPF ou fotos de documentos.

| Caso               | Evidência de aprovação                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Login e isolamento | Conta de teste verifica o e-mail, entra e recupera a senha. Cada conta consulta apenas o próprio perfil. Conta não verificada permanece bloqueada.                                               |
| Administração      | Titular de teste acessa com MFA. Conta de aluno verificada recebe 403 nas rotas administrativas.                                                                                                 |
| Teste de 168 h     | Ativação explícita gera uma única vigência. Acesso fecha ao vencer e Minha Conta permanece disponível.                                                                                           |
| Pagamento Sandbox  | Com `BILLING_ENABLED=sandbox`, um pagador de teste cria assinatura mensal de R$ 19. Pendência não concede acesso. Pagamento confirmado pelo provedor libera a vigência somente após conciliação. |
| Reconciliação      | Eventos repetidos e fora de ordem não estendem a vigência mais de uma vez. Renovação abre vigência seguinte, cancelamento preserva período válido e estorno invalida o período afetado.          |
| Privacidade        | Exercitar acesso aos dados, exclusão, conta sem autorização, retentativa após falha do Firebase e tratamento de registros no Asaas de testes.                                                    |

Para conferir apenas o empacotamento local, execute após o build:

```bash
./node_modules/.bin/wrangler deploy --dry-run --config wrangler.homologacao.example.jsonc
```
