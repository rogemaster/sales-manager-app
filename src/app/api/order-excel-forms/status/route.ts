import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { orderExcelForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { bulkStatusRequestSchema, toBulkResult } from '@/shared/utils/bulkRequest';
import { ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE } from '@/features/orderExcelForm/constant/orderExcelForm.constant';

/** 엑셀폼 사용여부 변경. 사용안함 폼은 업로드·다운로드만 막히고, 그 폼으로 올린 주문과 몰 이름은 그대로다. */
export async function PATCH(req: NextRequest) {
  const session = await requirePermission(req, 'orderExcelForm.changeStatus');
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, bulkStatusRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const { ids, isActive } = body;
    if (ids.length === 0) return NextResponse.json({ successCount: 0, failures: [] });

    const updated = await db
      .update(orderExcelForms)
      .set({ isActive, updatedAt: new Date() })
      .where(and(inArray(orderExcelForms.id, ids), eq(orderExcelForms.ownerId, session.ownerId)))
      .returning({ id: orderExcelForms.id });

    return NextResponse.json(
      toBulkResult(
        ids,
        updated.map(({ id }) => id),
        ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE,
      ),
    );
  } catch (error) {
    console.error('주문 엑셀폼 사용여부 변경 중 에러:', error);
    return serverErrorResponse();
  }
}
