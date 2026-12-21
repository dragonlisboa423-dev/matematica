# Integrações

Firebase foi escolhido pelo SDK Web, login Google, recuperação e TOTP com Identity Platform. A verificação no Worker usa Web Crypto via jose e consulta REST de identidade sem chave de serviço privada. Supabase Auth é alternativa gerenciada se os requisitos de MFA ou custo forem incompatíveis. O orçamento e a disponibilidade regional precisam de validação. Consulte security.md para as variáveis.

D1 local foi testado via Wrangler. O identificador no wrangler.jsonc é fictício. R2, Cloudflare Web Analytics, Better Stack, domínio, GitHub Actions remoto e hospedagem contínua não foram ativados. src/services/contracts.ts reserva importadores e serviços. Nenhuma obra externa foi importada. Registrar autoria, versão, atribuição, licença e uso comercial aprovado antes de importar.

IA está desativada. Antes de selecionar modelo, confirmar disponibilidade, termos, custos por token, limites por plano, privacidade e validação matemática. A futura recuperação de conhecimento deve indexar apenas versões aprovadas e publicadas. Não presumir créditos de API pela assinatura do ChatGPT.

O Worker recebe eventos do Asaas em `/api/webhooks/asaas` e consulta a cobrança no Sandbox antes de atualizar o acesso. As chaves de homologação ficam no Worker. A configuração exige `ENVIRONMENT=sandbox`, `BILLING_ENABLED=sandbox`, `ASAAS_ENV=sandbox`, `APP_BASE_URL` e tokens distintos. Os testes da jornada financeira usam respostas simuladas da API. Consulte [o checkpoint de lançamento](EXECUTION_CHECKPOINT.md) para a sequência de homologação.
