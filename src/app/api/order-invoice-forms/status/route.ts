import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { orderInvoiceForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { bulkStatusRequestSchema, toBulkResult } from '@/shared/utils/bulkRequest';
import { ORDER_INVOICE_FORM_NOT_FOUND_MESSAGE } from '@/features/orderInvoiceForm/constant/orderInvoiceForm.constant';

/** 송장등록 폼 사용여부 변경. 사용안함 폼은 송장등록 화면의 폼 선택지에서 빠진다. */
export async function PATCH(req: NextRequest) {
  const session = await requirePermission(req, 'orderInvoiceForm.changeStatus');
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, bulkStatusRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const { ids, isActive } = body;
    if (ids.length === 0) return NextResponse.json({ successCount: 0, failures: [] });

    const updated = await db
      .update(orderInvoiceForms)
      .set({ isActive, updatedAt: new Date() })
      .where(and(inArray(orderInvoiceForms.id, ids), eq(orderInvoiceForms.ownerId, session.ownerId)))
      .returning({ id: orderInvoiceForms.id });

    return NextResponse.json(
      toBulkResult(
        ids,
        updated.map(({ id }) => id),
        ORDER_INVOICE_FORM_NOT_FOUND_MESSAGE,
      ),
    );
  } catch (error) {
    console.error('송장등록 폼 사용여부 변경 중 에러:', error);
    return serverErrorResponse();
  }
}
