import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { loadMallNameResolver } from '@/features/orderExcelForm/server/mallNameResolver';
import { toOrder } from '@/features/order/util/orderRecord';
import { ORDER_EXPORT_TOO_MANY_MESSAGE, orderExportRequestSchema } from '@/features/order/util/orderExportRequest';
import { buildOrderListConditions } from '@/features/order/server/orderListConditions';
import { ORDER_EXPORT_MAX_ROWS } from '@/features/orderDownloadForm/constant/orderDownloadForm.constant';

/**
 * 주문 엑셀 다운로드 대상. 파일은 브라우저가 만든다 — 여기서는 주문 JSON만 준다(2026-12-22 설계).
 * 선택한 주문번호가 오면 그 주문만(남의 것·없는 것은 owner 조건으로 빠진다), 아니면 주문목록과 같은 검색 조건 전체.
 * 상한을 넘으면 행을 읽기 전에 count로 거절한다.
 */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderExportRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const conditions =
      'orderNumbers' in body
        ? [eq(orders.ownerId, session.ownerId), inArray(orders.orderNumber, body.orderNumbers)]
        : buildOrderListConditions(session.ownerId, body.filters);
    const where = and(...conditions);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(where);
    if (total > ORDER_EXPORT_MAX_ROWS) {
      return NextResponse.json({ error: ORDER_EXPORT_TOO_MANY_MESSAGE }, { status: 400 });
    }

    // 주문목록과 같은 정렬 — 파일의 행 순서가 화면 목록과 같다.
    const rows = await db
      .select()
      .from(orders)
      .where(where)
      .orderBy(desc(orders.collectedAt), desc(orders.orderNumber));

    const mallName = await loadMallNameResolver(session.ownerId);
    return NextResponse.json({ orders: rows.map((row) => ({ ...toOrder(row), mallName: mallName(row.mallCode) })) });
  } catch (error) {
    console.error('주문 엑셀 다운로드 조회 중 에러:', error);
    return serverErrorResponse();
  }
}
