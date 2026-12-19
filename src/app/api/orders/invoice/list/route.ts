import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { loadMallNameResolver } from '@/features/orderExcelForm/server/mallNameResolver';
import { InvoiceTargetOrderList, OrderStatusTypes } from '@/features/order/types/order.types';
import { buildOrderFilterConditions } from '@/features/order/server/orderListConditions';
import { orderInvoiceListRequestSchema } from '@/features/order/util/orderRequestSchema';
import { INVOICE_EDITABLE_STATUSES } from '@/features/order/util/orderInvoiceWrite';

/** 송장등록 화면 목록 — 발주확인·송장등록 주문만, 송장 입력에 필요한 축약 컬럼만. */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderInvoiceListRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const { page, pageSize } = body;
    const { orderStatus } = body.filters;
    const conditions = buildOrderFilterConditions(session.ownerId, body.filters);
    conditions.push(
      orderStatus === 'ALL'
        ? inArray(orders.orderStatus, [...INVOICE_EDITABLE_STATUSES])
        : eq(orders.orderStatus, orderStatus as OrderStatusTypes),
    );
    const where = and(...conditions);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(where);

    // 주문목록과 같은 정렬 — 같은 시각 수집 주문이 있어 주문번호를 2차 정렬키로 둔다.
    const rows = await db
      .select({
        orderNumber: orders.orderNumber,
        shopOrderNumber: orders.shopOrderNumber,
        mallCode: orders.mallCode,
        mallId: orders.mallId,
        orderProductName: orders.orderProductName,
        payeeName: orders.payeeName,
        orderStatus: orders.orderStatus,
        deliveryCompany: orders.deliveryCompany,
        invoiceNumber: orders.invoiceNumber,
        mallSyncAction: orders.mallSyncAction,
        mallSyncError: orders.mallSyncError,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.collectedAt), desc(orders.orderNumber))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const mallName = await loadMallNameResolver(session.ownerId);
    return NextResponse.json({
      orders: rows.map((row) => ({ ...row, mallName: mallName(row.mallCode) })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    } satisfies InvoiceTargetOrderList);
  } catch (error) {
    console.error('송장 대상 주문 조회 중 에러:', error);
    return serverErrorResponse();
  }
}
