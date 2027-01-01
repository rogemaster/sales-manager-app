import 'server-only';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { ShoppingMalls } from '@/types/common.type';
import { MALL_CANCELABLE_STATUSES } from '../util/orderStatusRule';
import { OrderActor } from './orderStore';

/** orderStatusBulk.ts도 쓴다. 그 파일이 이 파일을 import하므로 여기에 둔다(반대로 두면 순환 import). */
export const inList = (values: readonly string[]) =>
  sql.join(
    values.map((value) => sql`${value}`),
    sql`, `,
  );

/** 발주확인·송장전송은 우리 주문번호를, 주문수집은 쇼핑몰주문번호를 안다. */
export type MallCancelTarget = { orderNumbers: string[] } | { mallCode: ShoppingMalls; shopOrderNumbers: string[] };

/**
 * 쇼핑몰에서 이미 취소된 주문을 취소완료로 바꾸고 이력을 남긴다. 실제로 바뀐 우리 주문번호를 돌려준다.
 * CTE 한 문장인 이유와 이름 주의는 applyBulkStatusChange(orderStatusBulk.ts)와 같다.
 * 취소된 주문은 다시 보낼 일이 없어 몰 연동 실패 사유를 동작과 무관하게 비운다.
 */
export const applyMallCancellations = async ({
  target,
  actor,
  now,
}: {
  target: MallCancelTarget;
  actor: OrderActor;
  now: Date;
}): Promise<string[]> => {
  const numbers = 'orderNumbers' in target ? target.orderNumbers : target.shopOrderNumbers;
  if (numbers.length === 0) return [];

  const at = now.toISOString();
  const targetCondition =
    'orderNumbers' in target
      ? sql`order_number IN (${inList(numbers)})`
      : sql`mall_code = ${target.mallCode} AND shop_order_number IN (${inList(numbers)})`;

  const result = await db.execute(sql`
    WITH updated AS (
      UPDATE orders
      SET order_status = 'COMPLETE_CANCEL', mall_sync_action = NULL, mall_sync_error = NULL
      WHERE owner_id = ${actor.ownerId}
        AND ${targetCondition}
        AND order_status IN (${inList(MALL_CANCELABLE_STATUSES)})
      RETURNING order_number
    )
    INSERT INTO order_edit_histories (order_number, owner_id, changed_fields, modified_by_name, modified_by_email, modified_at, mall_action)
    SELECT order_number, ${actor.ownerId}, '["orderStatus"]'::jsonb, ${actor.name}, ${actor.email}, ${at}::timestamptz, 'CANCEL'
    FROM updated
    RETURNING order_number
  `);

  return (result.rows as { order_number: string }[]).map((row) => row.order_number);
};
