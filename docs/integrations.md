# Integrações

Firebase foi escolhido pelo SDK Web, login Google, recuperação e TOTP com Identity Platform. A verificação no Worker usa Web Crypto via jose e consulta REST de identidade sem chave de serviço privada. Supabase Auth é alternativa gerenciada se os requisitos de MFA ou custo forem incompatíveis. O orçamento e a disponibilidade regional precisam de validação. Consulte security.md para as variáveis.

D1 local foi testado via Wrangler. O identificador no wrangler.jsonc é fictício. R2, Cloudflare Web Analytics, Better Stack, domínio, GitHub Actions remoto e hospedagem contínua não foram ativados. src/services/contracts.ts reserva importadores e serviços. Nenhuma obra externa foi importada. Registrar autoria, versão, atribuição, licença e uso comercial aprovado antes de importar.

IA está desativada. Antes de selecionar modelo, confirmar disponibilidade, termos, custos por token, limites por plano, privacidade e validação matemática. A futura recuperação de conhecimento deve indexar apenas versões aprovadas e publicadas. Não presumir créditos de API pela assinatura do ChatGPT.

worker/payments.ts é uma interface sem rota pública. O futuro adaptador deve autenticar a assinatura sobre os bytes originais, verificar tempo e ordem dos eventos e resolver a assinatura por dados internos. O ID único evita duplicação. Testar transações D1 e reconciliação antes da ativação. Nenhum checkout concede permissões. A comissão proposta não autoriza movimentações financeiras.
