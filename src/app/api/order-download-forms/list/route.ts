import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orderDownloadForms } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { toOrderDownloadForm } from '@/features/orderDownloadForm/server/orderDownloadFormStore';
import { orderDownloadFormListRequestSchema } from '@/features/orderDownloadForm/util/orderDownloadFormSchema';

/** 다운로드 폼 목록. 기본양식은 DB 행이 아니라 화면이 맨 위에 붙인다. 폼 수가 적어 페이지를 나누지 않는다. */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderDownloadFormListRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const rows = await db
      .select()
      .from(orderDownloadForms)
      .where(and(eq(orderDownloadForms.ownerId, session.ownerId), eq(orderDownloadForms.isActive, body.isActive)))
      .orderBy(desc(orderDownloadForms.createdAt), desc(orderDownloadForms.id));

    return NextResponse.json({ forms: rows.map(toOrderDownloadForm) });
  } catch (error) {
    console.error('주문 다운로드 폼 목록 조회 중 에러:', error);
    return serverErrorResponse();
  }
}
