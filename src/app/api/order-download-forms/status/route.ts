import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { orderDownloadForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { bulkStatusRequestSchema, toBulkResult } from '@/shared/utils/bulkRequest';
import { ORDER_DOWNLOAD_FORM_NOT_FOUND_MESSAGE } from '@/features/orderDownloadForm/constant/orderDownloadForm.constant';

/** 다운로드 폼 사용여부 변경. 사용안함 폼은 주문목록의 폼 선택지에서 빠진다. */
export async function PATCH(req: NextRequest) {
  const session = await requirePermission(req, 'orderDownloadForm.changeStatus');
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, bulkStatusRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const { ids, isActive } = body;
    if (ids.length === 0) return NextResponse.json({ successCount: 0, failures: [] });

    const updated = await db
      .update(orderDownloadForms)
      .set({ isActive, updatedAt: new Date() })
      .where(and(inArray(orderDownloadForms.id, ids), eq(orderDownloadForms.ownerId, session.ownerId)))
      .returning({ id: orderDownloadForms.id });

    return NextResponse.json(
      toBulkResult(
        ids,
        updated.map(({ id }) => id),
        ORDER_DOWNLOAD_FORM_NOT_FOUND_MESSAGE,
      ),
    );
  } catch (error) {
    console.error('주문 다운로드 폼 사용여부 변경 중 에러:', error);
    return serverErrorResponse();
  }
}
