import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { loadOrderActor } from '@/features/order/server/orderStore';
import { applyInvoiceSave } from '@/features/order/server/orderInvoiceSave';
import { orderInvoiceSaveRequestSchema } from '@/features/order/util/orderRequestSchema';
import { ORDER_INVOICE_RACE_MESSAGE, planInvoiceSave } from '@/features/order/util/orderInvoiceWrite';

/**
 * 송장 일괄 저장(송장등록 화면). 전부 아니면 전무 — 거절 행이 하나라도 있으면 저장 없이 400 { errors }(전부).
 * 몰은 부르지 않는다(전송은 /api/orders/invoice/send). 일상 업무라 전 등급(PERMISSIONS 표 없음).
 */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderInvoiceSaveRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const orderNumbers = [...new Set(body.rows.map((row) => row.orderNumber))];
    const current = await db
      .select({
        orderNumber: orders.orderNumber,
        orderStatus: orders.orderStatus,
        deliveryCompany: orders.deliveryCompany,
        invoiceNumber: orders.invoiceNumber,
      })
      .from(orders)
      .where(and(eq(orders.ownerId, session.ownerId), inArray(orders.orderNumber, orderNumbers)));

    const plan = planInvoiceSave(body.rows, current);
    if (plan.errors.length > 0) return NextResponse.json({ errors: plan.errors }, { status: 400 });

    const outcome = await applyInvoiceSave({
      targets: plan.targets,
      actor: await loadOrderActor(session),
      now: new Date(),
    });
    if (outcome === 'race') return NextResponse.json({ error: ORDER_INVOICE_RACE_MESSAGE }, { status: 409 });

    return NextResponse.json({ savedCount: plan.targets.length, unchangedCount: plan.unchangedCount });
  } catch (error) {
    console.error('송장 저장 중 에러:', error);
    return serverErrorResponse();
  }
}
