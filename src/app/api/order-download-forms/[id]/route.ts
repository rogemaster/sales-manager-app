import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orderDownloadForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { isUniqueViolation, ORDER_DOWNLOAD_FORM_NAME_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import { toFormNameKey } from '@/features/orderExcelForm/util/formNameRule';
import {
  findOwnedDownloadForm,
  loadOtherDownloadFormNames,
  orderDownloadFormNotFoundResponse,
  toOrderDownloadForm,
} from '@/features/orderDownloadForm/server/orderDownloadFormStore';
import { findDownloadFormNameProblem } from '@/features/orderDownloadForm/util/downloadFormRule';
import { orderDownloadFormWriteSchema } from '@/features/orderDownloadForm/util/orderDownloadFormSchema';
import { ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE } from '@/features/orderDownloadForm/constant/orderDownloadForm.constant';

type Context = { params: Promise<{ id: string }> };

/** 다운로드 폼 수정 — 이름·열만. 사용여부는 status route가 바꾼다. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const session = await requirePermission(req, 'orderDownloadForm.update');
  if (session instanceof NextResponse) return session;
  const { id } = await params;

  const body = await parseRequestBody(req, orderDownloadFormWriteSchema);
  if (body instanceof NextResponse) return body;

  try {
    const current = await findOwnedDownloadForm(id, session.ownerId);
    if (!current) return orderDownloadFormNotFoundResponse();

    if (toFormNameKey(body.name) !== toFormNameKey(current.name)) {
      const problem = findDownloadFormNameProblem(body.name, await loadOtherDownloadFormNames(session.ownerId, id));
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }

    const [row] = await db
      .update(orderDownloadForms)
      .set({ name: body.name, columns: body.columns, updatedAt: new Date() })
      .where(and(eq(orderDownloadForms.id, id), eq(orderDownloadForms.ownerId, session.ownerId)))
      .returning();

    return row ? NextResponse.json({ form: toOrderDownloadForm(row) }) : orderDownloadFormNotFoundResponse();
  } catch (error) {
    if (isUniqueViolation(error, ORDER_DOWNLOAD_FORM_NAME_UNIQUE_INDEX)) {
      return NextResponse.json({ error: ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE }, { status: 400 });
    }
    console.error('주문 다운로드 폼 수정 중 에러:', error);
    return serverErrorResponse();
  }
}
