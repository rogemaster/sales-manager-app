import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { db } from '@/db';
import { orderClaims, orderEditHistories, orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import {
  findOrderClaim,
  findOwnedOrder,
  loadOrderActor,
  orderNotFoundResponse,
} from '@/features/order/server/orderStore';
import { applyMallCancellations } from '@/features/order/server/orderMallCancel';
import { syncOrdersToMall } from '@/features/order/server/orderMallSync';
import { clearMallSyncColumns, recordMallSyncFailures } from '@/features/order/server/orderStatusBulk';
import { MallSyncAction } from '@/features/order/types/order.types';
import { ORDER_STATUS_RACE_MESSAGE, toSyncTarget } from '@/features/order/util/orderBulkStatus';
import { formatDetailConfirmRejection } from '@/features/order/util/orderMallSync';
import { OrderRow, toOrder } from '@/features/order/util/orderRecord';
import { loadMallNameResolver } from '@/features/orderExcelForm/server/mallNameResolver';
import { OrderView } from '@/features/order/types/order.types';
import { findOrderStatusChangeViolation } from '@/features/order/util/orderStatusRule';
import {
  buildOrderUpdate,
  diffOrderFields,
  orderWriteSchema,
  resolveRequestedStatus,
} from '@/features/order/util/orderWrite';

// 발주확인 저장은 몰을 부른다(호출 10초 타임아웃) — 수집 route와 같은 상한.
export const maxDuration = 60;

type Context = { params: Promise<{ orderId: string }> };

/** 상세·저장 응답. 몰 표시명은 서버가 채운다(엑셀폼 몰 이름은 폼에서 찾는다). */
const toOrderView = async (row: OrderRow, ownerId: string): Promise<OrderView> => ({
  ...toOrder(row),
  mallName: (await loadMallNameResolver(ownerId))(row.mallCode),
});

export async function GET(req: NextRequest, { params }: Context) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;
  const { orderId } = await params;

  try {
    const row = await findOwnedOrder(orderId, session.ownerId);
    if (!row) return orderNotFoundResponse();
    return NextResponse.json(await toOrderView(row, session.ownerId));
  } catch (error) {
    console.error('주문 조회 중 에러:', error);
    return serverErrorResponse();
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;
  const { orderId } = await params;

  // ① 몰 원본은 스키마가 버린다. 남은 값으로 SET을 만드는 것은 buildOrderUpdate다.
  const parsed = await parseRequestBody(req, orderWriteSchema);
  if (parsed instanceof NextResponse) return parsed;

  try {
    const current = await findOwnedOrder(orderId, session.ownerId);
    if (!current) return orderNotFoundResponse();

    // 사용자가 상태를 안 건드린 저장은 폼을 연 사이 바뀐 현재 상태를 되돌리지 않는다.
    const values = {
      ...parsed,
      orderStatus: resolveRequestedStatus(current.orderStatus, parsed.baseStatus, parsed.orderStatus),
    };

    const violation = findOrderStatusChangeViolation(current.orderStatus, values.orderStatus);
    if (violation) return NextResponse.json({ error: violation }, { status: 400 });

    const claim = await findOrderClaim(orderId, session.ownerId);
    const now = new Date();
    const update = buildOrderUpdate(values, current, now);
    // 클레임이 없는 주문의 메모는 저장할 곳이 없다 — 세지도 쓰지도 않는다.
    const nextNote = values.claim?.handlerNote;
    const changedFields = diffOrderFields(
      current,
      update,
      claim ? { current: claim.handlerNote, next: nextNote } : undefined,
    );
    if (changedFields.length === 0) return NextResponse.json(await toOrderView(current, session.ownerId));

    const actor = await loadOrderActor(session);

    // 발주확인으로 바뀌는 저장은 DB에 쓰기 전에 몰부터 부른다(스펙 결정 4). 거절되면 이번 수정 전체를 저장하지 않는다.
    const confirming = current.orderStatus !== 'CONFIRMED_ORDER' && values.orderStatus === 'CONFIRMED_ORDER';
    let mallAction: MallSyncAction | null = null;
    if (confirming) {
      const [outcome] = await syncOrdersToMall({
        action: 'CONFIRM',
        targets: [toSyncTarget(current)],
        ownerId: session.ownerId,
      });
      if (!outcome.ok) {
        // 몰에서 이미 취소된 주문이면 취소만 반영하고 이번 수정은 버린다 — 실패 이력도 남기지 않는다.
        if (outcome.cancelled) {
          const changed = await applyMallCancellations({ target: { orderNumbers: [orderId] }, actor, now });
          if (changed.length === 0) {
            return NextResponse.json(
              { error: formatDetailConfirmRejection(ORDER_STATUS_RACE_MESSAGE) },
              { status: 400 },
            );
          }
          const cancelled = await findOwnedOrder(orderId, session.ownerId);
          return cancelled ? NextResponse.json(await toOrderView(cancelled, session.ownerId)) : orderNotFoundResponse();
        }
        try {
          await recordMallSyncFailures({
            failures: [{ orderNumber: orderId, message: outcome.message }],
            action: 'CONFIRM',
            actor,
            now,
          });
        } catch (error) {
          console.error('몰 연동 실패 기록 실패:', error);
        }
        return NextResponse.json({ error: formatDetailConfirmRejection(outcome.message) }, { status: 400 });
      }
      if (outcome.viaMall) mallAction = 'CONFIRM';
    }

    const owned = and(eq(orders.orderNumber, orderId), eq(orders.ownerId, session.ownerId));
    const setValues = confirming ? { ...update, ...clearMallSyncColumns('CONFIRM') } : update;
    const queries: BatchItem<'pg'>[] = [db.update(orders).set(setValues).where(owned)];
    if (claim && nextNote !== undefined && changedFields.includes('claim.handlerNote')) {
      queries.push(db.update(orderClaims).set({ handlerNote: nextNote }).where(eq(orderClaims.id, claim.id)));
    }
    queries.push(
      db.insert(orderEditHistories).values({
        orderNumber: orderId,
        ownerId: session.ownerId,
        changedFields,
        modifiedByName: actor.name,
        modifiedByEmail: actor.email,
        modifiedAt: now,
        mallAction,
      }),
    );
    // neon-http에 db.transaction()은 없지만 batch는 한 트랜잭션으로 실행된다 — "주문은 바뀌었는데 이력이 없음"이 생기지 않는다.
    await db.batch(queries as [BatchItem<'pg'>, ...BatchItem<'pg'>[]]);

    const saved = await findOwnedOrder(orderId, session.ownerId);
    return saved ? NextResponse.json(await toOrderView(saved, session.ownerId)) : orderNotFoundResponse();
  } catch (error) {
    console.error('주문 저장 중 에러:', error);
    return serverErrorResponse();
  }
}
