import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { loadMallNameResolver } from '@/features/orderExcelForm/server/mallNameResolver';
import { OrderStatusTypes } from '@/features/order/types/order.types';
import { toOrder } from '@/features/order/util/orderRecord';
import { orderListRequestSchema } from '@/features/order/util/orderRequestSchema';
import { buildOrderFilterConditions } from '@/features/order/server/orderListConditions';

export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  // 클라이언트가 ownerId를 보내더라도 스키마가 버린다. 소유권은 세션만 신뢰한다.
  const body = await parseRequestBody(req, orderListRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const { page, pageSize } = body;
    const { deliveryCompany, orderStatus } = body.filters;
    const conditions = buildOrderFilterConditions(session.ownerId, body.filters);
    // 옛 MSW는 이 조건을 무시했다 — 택배사를 골라도 걸러지지 않았다.
    if (deliveryCompany !== 'ALL') conditions.push(eq(orders.deliveryCompany, deliveryCompany));
    if (orderStatus !== 'ALL') conditions.push(eq(orders.orderStatus, orderStatus as OrderStatusTypes));

    const where = and(...conditions);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(where);

    // 같은 시각에 수집된 주문이 있어 주문번호를 2차 정렬키로 둔다(없으면 페이지 간 중복·누락).
    const rows = await db
      .select()
      .from(orders)
      .where(where)
      .orderBy(desc(orders.collectedAt), desc(orders.orderNumber))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const mallName = await loadMallNameResolver(session.ownerId);
    const totalPages = Math.ceil(total / pageSize) || 1;
    return NextResponse.json({
      orders: rows.map((row) => ({ ...toOrder(row), mallName: mallName(row.mallCode) })),
      total,
      page,
      pageSize,
      totalPages,
    });
  } catch (error) {
    console.error('주문 목록 조회 중 에러:', error);
    return serverErrorResponse();
  }
}
