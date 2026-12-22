import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orderDownloadForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { generatorOrderDownloadFormCode } from '@/utils/codeGenerator';
import { isUniqueViolation, ORDER_DOWNLOAD_FORM_NAME_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import {
  loadOtherDownloadFormNames,
  toOrderDownloadForm,
} from '@/features/orderDownloadForm/server/orderDownloadFormStore';
import { findDownloadFormNameProblem } from '@/features/orderDownloadForm/util/downloadFormRule';
import { orderDownloadFormWriteSchema } from '@/features/orderDownloadForm/util/orderDownloadFormSchema';
import { ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE } from '@/features/orderDownloadForm/constant/orderDownloadForm.constant';

/** 다운로드 폼 만들기(복제 포함). */
export async function POST(req: NextRequest) {
  const session = await requirePermission(req, 'orderDownloadForm.create');
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderDownloadFormWriteSchema);
  if (body instanceof NextResponse) return body;

  try {
    const problem = findDownloadFormNameProblem(body.name, await loadOtherDownloadFormNames(session.ownerId));
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });

    const now = new Date();
    const [row] = await db
      .insert(orderDownloadForms)
      .values({
        id: generatorOrderDownloadFormCode(),
        ownerId: session.ownerId,
        name: body.name,
        columns: body.columns,
        isActive: true,
        createdByEmail: session.email,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json({ form: toOrderDownloadForm(row) }, { status: 201 });
  } catch (error) {
    // 이름 검사와 insert 사이에 같은 이름이 저장된 경우.
    if (isUniqueViolation(error, ORDER_DOWNLOAD_FORM_NAME_UNIQUE_INDEX)) {
      return NextResponse.json({ error: ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE }, { status: 400 });
    }
    console.error('주문 다운로드 폼 생성 중 에러:', error);
    return serverErrorResponse();
  }
}
