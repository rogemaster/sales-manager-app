import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orderExcelForms } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { toOrderExcelForm } from '@/features/orderExcelForm/server/orderExcelFormStore';
import { orderExcelFormListRequestSchema } from '@/features/orderExcelForm/util/orderExcelFormRequest';

/** 엑셀폼 목록. 기본 양식은 DB 행이 아니라 화면이 맨 위에 붙인다. 폼 수가 적어 페이지를 나누지 않는다. */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderExcelFormListRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const rows = await db
      .select()
      .from(orderExcelForms)
      .where(and(eq(orderExcelForms.ownerId, session.ownerId), eq(orderExcelForms.isActive, body.isActive)))
      .orderBy(desc(orderExcelForms.createdAt), desc(orderExcelForms.id));

    return NextResponse.json({ forms: rows.map(toOrderExcelForm) });
  } catch (error) {
    console.error('주문 엑셀폼 목록 조회 중 에러:', error);
    return serverErrorResponse();
  }
}
