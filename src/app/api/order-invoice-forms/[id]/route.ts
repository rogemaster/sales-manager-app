import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orderInvoiceForms } from '@/db/schema';
import { requirePermission } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { isUniqueViolation, ORDER_INVOICE_FORM_NAME_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import { toFormNameKey } from '@/features/orderExcelForm/util/formNameRule';
import {
  findOwnedInvoiceForm,
  loadOtherInvoiceFormNames,
  orderInvoiceFormNotFoundResponse,
  toOrderInvoiceForm,
} from '@/features/orderInvoiceForm/server/orderInvoiceFormStore';
import { findInvoiceFormNameProblem } from '@/features/orderInvoiceForm/util/invoiceFormRule';
import { orderInvoiceFormWriteSchema } from '@/features/orderInvoiceForm/util/orderInvoiceFormSchema';
import { ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE } from '@/features/orderInvoiceForm/constant/orderInvoiceForm.constant';

type Context = { params: Promise<{ id: string }> };

/** 송장등록 폼 수정 — 이름·택배사·열만. 사용여부는 status route가 바꾼다. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const session = await requirePermission(req, 'orderInvoiceForm.update');
  if (session instanceof NextResponse) return session;
  const { id } = await params;

  const body = await parseRequestBody(req, orderInvoiceFormWriteSchema);
  if (body instanceof NextResponse) return body;

  try {
    const current = await findOwnedInvoiceForm(id, session.ownerId);
    if (!current) return orderInvoiceFormNotFoundResponse();

    if (toFormNameKey(body.name) !== toFormNameKey(current.name)) {
      const problem = findInvoiceFormNameProblem(body.name, await loadOtherInvoiceFormNames(session.ownerId, id));
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }

    const [row] = await db
      .update(orderInvoiceForms)
      .set({
        name: body.name,
        deliveryCompany: body.deliveryCompany,
        orderNumberColumn: body.orderNumberColumn,
        invoiceNumberColumn: body.invoiceNumberColumn,
        updatedAt: new Date(),
      })
      .where(and(eq(orderInvoiceForms.id, id), eq(orderInvoiceForms.ownerId, session.ownerId)))
      .returning();

    return row ? NextResponse.json({ form: toOrderInvoiceForm(row) }) : orderInvoiceFormNotFoundResponse();
  } catch (error) {
    if (isUniqueViolation(error, ORDER_INVOICE_FORM_NAME_UNIQUE_INDEX)) {
      return NextResponse.json({ error: ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE }, { status: 400 });
    }
    console.error('송장등록 폼 수정 중 에러:', error);
    return serverErrorResponse();
  }
}
