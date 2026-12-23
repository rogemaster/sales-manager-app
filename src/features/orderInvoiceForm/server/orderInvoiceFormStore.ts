import 'server-only';
import { NextResponse } from 'next/server';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '@/db';
import { orderInvoiceForms } from '@/db/schema';
import { toKstYmd } from '@/shared/utils/date';
import { OrderInvoiceForm } from '../types/orderInvoiceForm.types';
import { ORDER_INVOICE_FORM_NOT_FOUND_MESSAGE } from '../constant/orderInvoiceForm.constant';

export type OrderInvoiceFormRow = typeof orderInvoiceForms.$inferSelect;

/** 남의 폼과 없는 폼을 같은 404로 답한다(등록 폼과 같은 이유 — 구분하면 남의 id를 탐색하는 도구가 된다). */
export const orderInvoiceFormNotFoundResponse = () =>
  NextResponse.json({ error: ORDER_INVOICE_FORM_NOT_FOUND_MESSAGE }, { status: 404 });

export const toOrderInvoiceForm = (row: OrderInvoiceFormRow): OrderInvoiceForm => ({
  id: row.id,
  name: row.name,
  deliveryCompany: row.deliveryCompany,
  orderNumberColumn: row.orderNumberColumn,
  invoiceNumberColumn: row.invoiceNumberColumn,
  isActive: row.isActive,
  createdAt: toKstYmd(row.createdAt),
});

export const findOwnedInvoiceForm = async (id: string, ownerId: string): Promise<OrderInvoiceFormRow | undefined> => {
  const [row] = await db
    .select()
    .from(orderInvoiceForms)
    .where(and(eq(orderInvoiceForms.id, id), eq(orderInvoiceForms.ownerId, ownerId)));
  return row;
};

/** 이름 규칙(findInvoiceFormNameProblem)에 쓰는 이 워크스페이스의 다른 폼 이름. exceptId는 수정 중인 폼 자신. */
export const loadOtherInvoiceFormNames = async (ownerId: string, exceptId?: string): Promise<string[]> => {
  const condition = exceptId
    ? and(eq(orderInvoiceForms.ownerId, ownerId), ne(orderInvoiceForms.id, exceptId))
    : eq(orderInvoiceForms.ownerId, ownerId);
  const rows = await db.select({ name: orderInvoiceForms.name }).from(orderInvoiceForms).where(condition);
  return rows.map(({ name }) => name);
};
