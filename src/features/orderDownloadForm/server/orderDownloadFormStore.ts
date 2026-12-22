import 'server-only';
import { NextResponse } from 'next/server';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '@/db';
import { orderDownloadForms } from '@/db/schema';
import { toKstYmd } from '@/shared/utils/date';
import { OrderDownloadForm } from '../types/orderDownloadForm.types';
import { ORDER_DOWNLOAD_FORM_NOT_FOUND_MESSAGE } from '../constant/orderDownloadForm.constant';

export type OrderDownloadFormRow = typeof orderDownloadForms.$inferSelect;

/** 남의 폼과 없는 폼을 같은 404로 답한다(등록 폼과 같은 이유 — 구분하면 남의 id를 탐색하는 도구가 된다). */
export const orderDownloadFormNotFoundResponse = () =>
  NextResponse.json({ error: ORDER_DOWNLOAD_FORM_NOT_FOUND_MESSAGE }, { status: 404 });

export const toOrderDownloadForm = (row: OrderDownloadFormRow): OrderDownloadForm => ({
  id: row.id,
  name: row.name,
  columns: row.columns,
  isActive: row.isActive,
  createdAt: toKstYmd(row.createdAt),
});

export const findOwnedDownloadForm = async (id: string, ownerId: string): Promise<OrderDownloadFormRow | undefined> => {
  const [row] = await db
    .select()
    .from(orderDownloadForms)
    .where(and(eq(orderDownloadForms.id, id), eq(orderDownloadForms.ownerId, ownerId)));
  return row;
};

/** 이름 규칙(findDownloadFormNameProblem)에 쓰는 이 워크스페이스의 다른 폼 이름. exceptId는 수정 중인 폼 자신. */
export const loadOtherDownloadFormNames = async (ownerId: string, exceptId?: string): Promise<string[]> => {
  const condition = exceptId
    ? and(eq(orderDownloadForms.ownerId, ownerId), ne(orderDownloadForms.id, exceptId))
    : eq(orderDownloadForms.ownerId, ownerId);
  const rows = await db.select({ name: orderDownloadForms.name }).from(orderDownloadForms).where(condition);
  return rows.map(({ name }) => name);
};
