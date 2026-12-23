import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orderInvoiceForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { generatorOrderInvoiceFormCode } from '@/utils/codeGenerator';
import { isUniqueViolation, ORDER_INVOICE_FORM_NAME_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import {
  loadOtherInvoiceFormNames,
  toOrderInvoiceForm,
} from '@/features/orderInvoiceForm/server/orderInvoiceFormStore';
import { findInvoiceFormNameProblem } from '@/features/orderInvoiceForm/util/invoiceFormRule';
import { orderInvoiceFormWriteSchema } from '@/features/orderInvoiceForm/util/orderInvoiceFormSchema';
import { ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE } from '@/features/orderInvoiceForm/constant/orderInvoiceForm.constant';

/** 송장등록 폼 만들기(복제 포함). */
export async function POST(req: NextRequest) {
  const session = await requirePermission(req, 'orderInvoiceForm.create');
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderInvoiceFormWriteSchema);
  if (body instanceof NextResponse) return body;

  try {
    const problem = findInvoiceFormNameProblem(body.name, await loadOtherInvoiceFormNames(session.ownerId));
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });

    const now = new Date();
    const [row] = await db
      .insert(orderInvoiceForms)
      .values({
        id: generatorOrderInvoiceFormCode(),
        ownerId: session.ownerId,
        name: body.name,
        deliveryCompany: body.deliveryCompany,
        orderNumberColumn: body.orderNumberColumn,
        invoiceNumberColumn: body.invoiceNumberColumn,
        isActive: true,
        createdByEmail: session.email,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json({ form: toOrderInvoiceForm(row) }, { status: 201 });
  } catch (error) {
    // 이름 검사와 insert 사이에 같은 이름이 저장된 경우.
    if (isUniqueViolation(error, ORDER_INVOICE_FORM_NAME_UNIQUE_INDEX)) {
      return NextResponse.json({ error: ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE }, { status: 400 });
    }
    console.error('송장등록 폼 생성 중 에러:', error);
    return serverErrorResponse();
  }
}
