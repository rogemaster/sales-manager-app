import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orderExcelForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { isUniqueViolation, ORDER_EXCEL_FORM_NAME_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import {
  findOwnedForm,
  loadFormNameContext,
  ORDER_EXCEL_FORM_NAME_TAKEN_MESSAGE,
  orderExcelFormNotFoundResponse,
  toOrderExcelForm,
} from '@/features/orderExcelForm/server/orderExcelFormStore';
import { findFormNameProblem, toFormNameKey } from '@/features/orderExcelForm/util/formNameRule';
import { orderExcelFormWriteSchema } from '@/features/orderExcelForm/util/orderExcelFormSchema';

type Context = { params: Promise<{ id: string }> };

/** 엑셀폼 수정 — 이름·제목·매칭만. 쇼핑몰 코드는 바뀌지 않고, 사용여부는 status route가 바꾼다. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const session = await requirePermission(req, 'orderExcelForm.update');
  if (session instanceof NextResponse) return session;
  const { id } = await params;

  const body = await parseRequestBody(req, orderExcelFormWriteSchema);
  if (body instanceof NextResponse) return body;

  try {
    const current = await findOwnedForm(id, session.ownerId);
    if (!current) return orderExcelFormNotFoundResponse();

    // 이름 규칙은 생성·이름 변경 때만 본다 — 계정을 나중에 등록한 몰 이름의 폼도 매칭은 고칠 수 있어야 한다.
    if (toFormNameKey(body.name) !== toFormNameKey(current.name)) {
      const problem = findFormNameProblem(body.name, await loadFormNameContext(session.ownerId, id));
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }

    const [row] = await db
      .update(orderExcelForms)
      .set({ name: body.name, headers: body.headers, mappings: body.mappings, updatedAt: new Date() })
      .where(and(eq(orderExcelForms.id, id), eq(orderExcelForms.ownerId, session.ownerId)))
      .returning();

    return row ? NextResponse.json({ form: toOrderExcelForm(row) }) : orderExcelFormNotFoundResponse();
  } catch (error) {
    if (isUniqueViolation(error, ORDER_EXCEL_FORM_NAME_UNIQUE_INDEX)) {
      return NextResponse.json({ error: ORDER_EXCEL_FORM_NAME_TAKEN_MESSAGE }, { status: 400 });
    }
    console.error('주문 엑셀폼 수정 중 에러:', error);
    return serverErrorResponse();
  }
}
