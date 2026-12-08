import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orderExcelForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { generatorExcelMallCode, generatorOrderExcelFormCode } from '@/utils/codeGenerator';
import { isUniqueViolation, ORDER_EXCEL_FORM_NAME_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import {
  loadFormNameContext,
  ORDER_EXCEL_FORM_NAME_TAKEN_MESSAGE,
  toOrderExcelForm,
} from '@/features/orderExcelForm/server/orderExcelFormStore';
import { findFormNameProblem } from '@/features/orderExcelForm/util/formNameRule';
import { orderExcelFormWriteSchema } from '@/features/orderExcelForm/util/orderExcelFormSchema';

/** 엑셀폼 만들기(복제 포함). 쇼핑몰 코드는 서버가 부여한다 — 이 코드가 곧 사용자 정의 쇼핑몰이다. */
export async function POST(req: NextRequest) {
  const session = await requirePermission(req, 'orderExcelForm.create');
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderExcelFormWriteSchema);
  if (body instanceof NextResponse) return body;

  try {
    const problem = findFormNameProblem(body.name, await loadFormNameContext(session.ownerId));
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });

    const now = new Date();
    const [row] = await db
      .insert(orderExcelForms)
      .values({
        id: generatorOrderExcelFormCode(),
        ownerId: session.ownerId,
        name: body.name,
        mallCode: generatorExcelMallCode(),
        headers: body.headers,
        mappings: body.mappings,
        isActive: true,
        createdByEmail: session.email,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json({ form: toOrderExcelForm(row) }, { status: 201 });
  } catch (error) {
    // 이름 검사와 insert 사이에 같은 이름이 저장된 경우.
    if (isUniqueViolation(error, ORDER_EXCEL_FORM_NAME_UNIQUE_INDEX)) {
      return NextResponse.json({ error: ORDER_EXCEL_FORM_NAME_TAKEN_MESSAGE }, { status: 400 });
    }
    console.error('주문 엑셀폼 생성 중 에러:', error);
    return serverErrorResponse();
  }
}
