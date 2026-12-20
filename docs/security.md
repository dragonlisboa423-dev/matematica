# Autenticação e administração

## Vincular a conta da Sary

1. Com autorização da responsável adulta, avalie os termos, a localização dos dados e o custo de Firebase Authentication com Identity Platform e MFA TOTP. Se exigir faturamento, pare até haver aprovação. Não habilite SMS por padrão.
2. No projeto Firebase correto registre o aplicativo Web. Habilite e-mail e senha, verificação, proteção contra enumeração e política forte de senhas. Configure domínios autorizados, templates de confirmação e recuperação e, opcionalmente, Google. Habilite MFA TOTP no Identity Platform. Configure cotas do provedor e limites de tráfego na borda antes de expor o serviço.
3. Copie apenas as variáveis VITE_ de .env.example para .env.local e informe apiKey pública, projectId, authDomain e a opção Google. No .dev.vars local informe FIREBASE_PROJECT_ID e FIREBASE_API_KEY do mesmo projeto. Recompile e reinicie. Em ambiente remoto use bindings protegidos do Worker. Não versione arquivos preenchidos.
4. Crie pessoalmente sua credencial no provedor, confirme o endereço e entre em /conta. Configure MFA em dispositivo particular. Guarde a recuperação em local seguro. Saia e faça login novamente com o código do autenticador.
5. No console Firebase Authentication, confirme a identidade e copie o UID exato dessa única conta para TRILHUME_OWNER_UID apenas no backend. O validador admite letras ASCII, dígitos, hífen e sublinhado, até 128 caracteres. Nunca use uma lista, nome ou endereço de e-mail. Reinicie o Worker. Confirme que Administração Geral aparece somente para essa conta com MFA. Verifique com outra conta que /api/admin/usuarios retorna 403.
6. Para alterações sensíveis refaça o login há menos de cinco minutos, forneça justificativa e confirme. Uma publicação requer salvar a versão APPROVED e depois PUBLISHED sem mudar o texto. Em perda de acesso retire o binding, revogue sessões pelo provedor e siga a recuperação oficial antes de refazer a vinculação com MFA. Não existe senha padrão ou bypass.

## Limites de segurança

JWT RS256 verificado com jose, emissor, destinatário, expiração e consulta online ao Firebase. O segundo fator vem do token. O UID reservado não é um papel gravável. O shell público de navegação direta administrativa retorna 403 sem bearer e busca os dados separadamente depois de autenticar. Não há cookies de autorização. Escritas requerem mesma origem, JSON e bearer. Há limite por UID em escritas e cotas externas de login. A revogação geral impede uso no Worker até novo login, sem revogar credenciais para outros produtos Firebase.

A exclusão remove dados vinculados e tenta excluir a identidade gerenciada. Falhas deixam bloqueio por UID em pending_deletions para reconciliação ou repetição após acesso recente. A auditoria possui retenção separada. Definir prazos e processo para direitos dos titulares antes de produção.

A autodeclaração de maioridade é preliminar. Perfis de menores aguardam verificação externa do responsável pela administração para iniciar o teste. Não há coleta de documentos nem validação automática de parentesco. Não abrir cadastro público para menores antes de revisão jurídica, consentimento verificável, minimização, política de retenção e testes com o provedor. Não inserir informações de menores nas justificativas. Uma conta nova pode contornar a limitação por UID, sem garantia contra cadastros múltiplos.
