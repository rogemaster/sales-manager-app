import 'server-only';
import { NextResponse } from 'next/server';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '@/db';
import { orderExcelForms, shoppingAccounts } from '@/db/schema';
import { toKstYmd } from '@/shared/utils/date';
import { getShoppingMallName } from '@/utils/shoppingMallGenerator';
import { OrderExcelForm } from '../types/orderExcelForm.types';
import { FormNameContext } from '../util/formNameRule';
import { ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE } from '../constant/orderExcelForm.constant';

export type OrderExcelFormRow = typeof orderExcelForms.$inferSelect;

export const ORDER_EXCEL_FORM_NAME_TAKEN_MESSAGE = '이미 같은 이름의 엑셀폼이 있습니다.';

/** 남의 폼과 없는 폼을 같은 404로 답한다(주문과 같은 이유 — 구분하면 남의 id를 탐색하는 도구가 된다). */
export const orderExcelFormNotFoundResponse = () =>
  NextResponse.json({ error: ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE }, { status: 404 });

export const toOrderExcelForm = (row: OrderExcelFormRow): OrderExcelForm => ({
  id: row.id,
  name: row.name,
  mallCode: row.mallCode,
  headers: row.headers,
  mappings: row.mappings,
  isActive: row.isActive,
  createdAt: toKstYmd(row.createdAt),
});

export const findOwnedForm = async (id: string, ownerId: string): Promise<OrderExcelFormRow | undefined> => {
  const [row] = await db
    .select()
    .from(orderExcelForms)
    .where(and(eq(orderExcelForms.id, id), eq(orderExcelForms.ownerId, ownerId)));
  return row;
};

/** 폼 이름 규칙(findFormNameProblem)에 필요한 워크스페이스 값. exceptId는 수정 중인 폼 자신. */
export const loadFormNameContext = async (ownerId: string, exceptId?: string): Promise<FormNameContext> => {
  const formCondition = exceptId
    ? and(eq(orderExcelForms.ownerId, ownerId), ne(orderExcelForms.id, exceptId))
    : eq(orderExcelForms.ownerId, ownerId);

  const [forms, accounts] = await Promise.all([
    db.select({ name: orderExcelForms.name }).from(orderExcelForms).where(formCondition),
    db
      .selectDistinct({ mallCode: shoppingAccounts.mallCode })
      .from(shoppingAccounts)
      .where(eq(shoppingAccounts.ownerId, ownerId)),
  ]);

  return {
    otherFormNames: forms.map(({ name }) => name),
    accountMallNames: accounts.map(({ mallCode }) => getShoppingMallName(mallCode)),
  };
};
