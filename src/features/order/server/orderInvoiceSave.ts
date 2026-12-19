import 'server-only';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { hasPgErrorCode } from '@/lib/pgErrorCode';
import { InvoiceSaveTarget } from '../util/orderInvoiceWrite';
import { OrderActor } from './orderStore';

/** 0 나누기(SQLSTATE 22012) — 아래 가드가 일부러 일으킨다. */
const DIVISION_BY_ZERO = '22012';

/**
 * 송장 일괄 저장 — 전부 아니면 전무. 상태·송장 UPDATE와 이력 INSERT를 CTE 한 문장으로 실행한다.
 * 판정 뒤 다른 사용자가 전송·취소해 상태가 바뀐 주문은 WHERE의 출발 상태 조건에 걸려 갱신되지 않는다.
 * 그때 갱신 수가 대상 수와 달라지고, 마지막 SELECT의 0 나누기가 문장 전체(UPDATE·INSERT 포함)를 되돌린다.
 * 두 문장으로 나누거나 건수를 앱에서 확인하면 이미 반영된 행을 되돌릴 수 없다(neon-http에는 대화형 트랜잭션이 없다).
 * 테이블·컬럼 이름은 schema.ts의 orders·order_edit_histories와 같아야 한다(raw SQL이라 타입이 지켜주지 않는다).
 */
export const applyInvoiceSave = async ({
  targets,
  actor,
  now,
}: {
  targets: InvoiceSaveTarget[];
  actor: OrderActor;
  now: Date;
}): Promise<'saved' | 'race'> => {
  if (targets.length === 0) return 'saved';

  const at = now.toISOString();
  const values = sql.join(
    targets.map(
      (t) =>
        sql`(${t.orderNumber}::text, ${t.deliveryCompany}::text, ${t.invoiceNumber}::text, ${t.fromStatus}::text, ${t.setRegisteredAt}::boolean, ${JSON.stringify(t.changedFields)}::jsonb)`,
    ),
    sql`, `,
  );

  try {
    await db.execute(sql`
      WITH input(order_number, delivery_company, invoice_number, from_status, set_registered, changed_fields) AS (VALUES ${values}),
      updated AS (
        UPDATE orders AS o
        SET order_status = 'INVOICE_REGISTER',
            delivery_company = i.delivery_company,
            invoice_number = i.invoice_number,
            invoice_registered_at = CASE WHEN i.set_registered THEN ${at}::timestamptz ELSE o.invoice_registered_at END
        FROM input AS i
        WHERE o.owner_id = ${actor.ownerId} AND o.order_number = i.order_number AND o.order_status = i.from_status
        RETURNING o.order_number, i.changed_fields
      ),
      hist AS (
        INSERT INTO order_edit_histories (order_number, owner_id, changed_fields, modified_by_name, modified_by_email, modified_at)
        SELECT order_number, ${actor.ownerId}, changed_fields, ${actor.name}, ${actor.email}, ${at}::timestamptz
        FROM updated
        RETURNING 1
      )
      SELECT 1 / (CASE WHEN (SELECT count(*) FROM updated) = ${targets.length} AND (SELECT count(*) FROM hist) = ${targets.length} THEN 1 ELSE 0 END) AS ok
    `);
    return 'saved';
  } catch (error) {
    if (hasPgErrorCode(error, DIVISION_BY_ZERO)) return 'race';
    throw error;
  }
};
