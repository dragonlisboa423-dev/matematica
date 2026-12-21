# Revisão da homologação e do acervo

## Registro de execução

A proprietária confirmou que ainda não existe URL de homologação. O checkout inclui configuração web do ambiente anterior, uma configuração local de desenvolvimento e um modelo isolado para homologação. Nenhum segredo de Sandbox ou conta de testes do Firebase foi disponibilizado neste ambiente. O ensaio com provedores reais depende do provisionamento descrito em [Implantação](deployment.md).

## Fontes e revisão editorial

| Fonte consultada                                                                                                             | Resultado nesta sessão | Uso                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------ |
| [BNCC em PDF](https://basenacionalcomum.mec.gov.br/images/BNCC_20dez_site.pdf)                                               | HTTP 403               | A associação oficial de habilidades do Ensino Médio segue sem validação.       |
| [BNCC do Ensino Fundamental no MEC](https://www.gov.br/mec/pt-br/escola-em-tempo-integral/BNCC_EI_EF_110518_versaofinal.pdf) | HTTP 403               | A checagem de pré-requisitos no documento oficial segue pendente.              |
| [Documentação Sandbox Asaas](https://docs.asaas.com/docs/sandbox)                                                            | HTTP 403               | A aceitação do contrato da API depende de teste real e documentação acessível. |
| [Lei Geral de Proteção de Dados](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm)                    | HTTP 403               | Minutas e bases legais seguem pendentes de parecer habilitado.                 |

A revisão `3-1t2` usa `7-6t1` e `3-1t1` como pré-requisitos do currículo interno. O modelo cartesiano e o texto tratam de sinais, escala, eixos, reflexões, contagem e mudanças de origem. O identificador, a URL e a primeira questão foram preservados. Foram acrescentadas 39 questões, distribuídas com a original em 10 fundamentais, 12 de aplicação, 10 intermediárias, seis avançadas e dois desafios. A revisão verificou os 40 resultados de forma independente. O banco ainda é numérico e a curadoria de fontes permanece pendente. A próxima aula a aprofundar segue em `3-1t3`.

## Aceitação técnica dos fluxos legais

| Fluxo                              | Evidência disponível                                                                                                                                                                | Pendência para aprovação                                                                                                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conta sem autorização              | O backend recusa a ativação do teste mesmo que um perfil existente tente mudar sua declaração de maioridade.                                                                        | Definir faixa etária, método de comprovação pelo responsável, finalidade, retenção de evidência e fluxo de retirada. O campo atual é uma autodeclaração.                               |
| Exclusão                           | O backend exige sessão recente, bloqueia contrato ativo e impede uso da conta durante a retentativa quando a exclusão Firebase falha. O teste confirma o isolamento de outra conta. | Exercitar o pedido com Firebase real e conciliar retenção, backup, recuperação operacional e registros do Asaas.                                                                       |
| Termos, cancelamento e privacidade | Páginas e minuta acessíveis no piloto. A jornada financeira usa fatura hospedada em ambiente de teste.                                                                              | A titular e profissionais habilitados precisam aprovar textos, bases legais, política para menores, canal de direitos, retenção e tratamento de cancelamento e estorno antes da venda. |

A aprovação jurídica formal continua pendente. Este registro se restringe à verificação técnica e à lista de decisões que exigem parecer e aprovação da responsável.

### Dados que exigem decisão de retenção

| Local                   | Dados observados                                                                                                                         | Confirmação antes da venda                                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Firebase Authentication | Conta, e-mail verificado, identidade e fatores de autenticação.                                                                          | Confirmar exclusão real, recuperação e prazo para concluir retentativas.                                                        |
| D1, perfil e estudo     | UID, perfil, decisão de consentimento, progresso, anotações, tentativas e vigência. Várias tabelas dependentes usam exclusão em cascata. | Definir exportação para exercício de direitos, retenção por finalidade e tratamento de cópias de segurança.                     |
| D1, auditoria           | Ator, alvo, ação, justificativa e data administrativa. A tabela de auditoria não tem exclusão em cascata por conta.                      | Definir prazo, acesso e minimização. Evitar nomes, documentos e dados de menores nas justificativas.                            |
| Checkout e Asaas        | Nome e CPF/CNPJ do pagador seguem ao provedor. O D1 associa UID, cliente, assinatura, eventos e estado da cobrança.                      | Verificar o que permanece no Asaas e em registros contábeis após exclusão da conta, com a base legal e o prazo correspondentes. |
| Navegador               | Progresso de visitante e preferências em armazenamento local.                                                                            | Explicar na política a diferença entre limpar o navegador e excluir a conta.                                                    |
