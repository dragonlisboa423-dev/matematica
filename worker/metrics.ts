import type { Env } from "./identity";
import { offer } from "./offer";
export async function overview(
  env: Env,
  now: number,
  from: number,
  to: number,
) {
  const query = (sql: string, ...params: (number | string)[]) =>
    env.DB.prepare(sql)
      .bind(...params)
      .first();
  const active = await query(
    `SELECT count(distinct c.uid) acessos_pagos_vigentes,
 count(distinct CASE WHEN c.canceled IS NULL AND c.status!='CANCELED' THEN c.uid END) assinantes_recorrentes
 FROM contracts c JOIN entitlement_ledger l ON l.uid=c.uid AND l.product=c.product JOIN billing_payments p ON p.payment=l.payment AND p.subscription=c.provider
 WHERE c.product=? AND l.active=1 AND l.starts<=? AND l.ends>?`,
    offer.product,
    now,
    now,
  );
  return {
    ambiente: env.ASAAS_ENV === "sandbox" ? "Sandbox" : "Cobrança desabilitada",
    ...active,
    mrr_centavos: Number(active?.assinantes_recorrentes ?? 0) * offer.monthly,
    contratos: await query(
      `SELECT count(*) FILTER(WHERE created BETWEEN ? AND ? AND provider IS NOT NULL) novos, count(*) FILTER(WHERE canceled BETWEEN ? AND ?) cancelados FROM contracts WHERE product=?`,
      from,
      to,
      from,
      to,
      offer.product,
    ),
    financeiro: await query(
      `SELECT count(*) FILTER(WHERE p.status='PENDING') pendentes,count(*) FILTER(WHERE p.status='OVERDUE') vencidos,
 count(*) FILTER(WHERE i.confirmed IS NOT NULL) confirmados,
 coalesce(sum(p.amount) FILTER(WHERE i.confirmed IS NOT NULL),0) bruto_centavos,
 sum(p.amount-i.net) FILTER(WHERE i.net IS NOT NULL AND p.status='RECEIVED') taxas_identificadas_centavos,
 count(*) FILTER(WHERE p.status='REFUNDED') estornos,
 count(*) FILTER(WHERE p.status LIKE 'CHARGEBACK%') contestacoes
 FROM billing_payments p JOIN contracts c ON c.provider=p.subscription LEFT JOIN invoice_details i USING(payment) WHERE c.product=? AND p.starts BETWEEN ? AND ?`,
      offer.product,
      from,
      to,
    ),
    conversao: await query(
      `SELECT round(100.0*avg(EXISTS(SELECT 1 FROM entitlement_ledger l JOIN invoice_details i USING(payment) WHERE l.uid=t.uid AND l.product=t.product AND i.confirmed>=t.started)),2) percentual FROM trials t WHERE t.product=? AND t.started BETWEEN ? AND ?`,
      offer.product,
      from,
      to,
    ),
    retencao: await query(
      `SELECT round(100.0*avg(EXISTS(SELECT 1 FROM entitlement_ledger l WHERE l.uid=base.uid AND l.product=? AND l.active=1 AND l.starts<=? AND l.ends>?)),2) percentual_ativos_de_30_dias_atras FROM (SELECT distinct uid FROM entitlement_ledger WHERE product=? AND active=1 AND starts<=? AND ends>?) base`,
      offer.product,
      now,
      now,
      offer.product,
      now - 2592000,
      now - 2592000,
    ),
    producao: await query(
      "SELECT count(*) previstos,count(distinct v.topic) com_versao,count(distinct CASE WHEN v.stage='PUBLISHED' THEN v.topic END) publicados FROM curriculum_topics t LEFT JOIN (SELECT topic,stage FROM topic_revisions WHERE (topic,revision) IN (SELECT topic,max(revision) FROM topic_revisions GROUP BY topic)) v ON v.topic=t.id",
    ),
    fila: await query(
      "SELECT count(*) FILTER(WHERE status='REVIEW') para_investigar,count(*) FILTER(WHERE status='PENDING') aguardando FROM webhook_inbox",
    ),
  };
}
