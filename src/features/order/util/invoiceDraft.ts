import { InvoiceTargetOrder } from '../types/order.types';
import { InvoiceSaveRow } from './orderInvoiceWrite';

/**
 * 송장등록 화면의 행 입력값(draft). 사용자가 건드린 행만 담는다.
 * "저장 안 한 행" 판정은 서버 저장 판정(planInvoiceSave)과 같은 기준이다 — 앞뒤 공백 무시, null ≡ ''.
 * 기준이 다르면 화면은 "저장 안 함"인데 서버는 "변경 없음"으로 세는 행이 생긴다.
 */
export interface InvoiceDraft {
  deliveryCompany: string;
  invoiceNumber: string;
}

/** key = 주문번호 */
export type InvoiceDrafts = Record<string, InvoiceDraft>;

type InvoiceValues = Pick<InvoiceTargetOrder, 'deliveryCompany' | 'invoiceNumber'>;

export const isDraftDirty = (order: InvoiceValues, draft: InvoiceDraft | undefined): boolean =>
  draft !== undefined &&
  ((order.deliveryCompany ?? '') !== draft.deliveryCompany ||
    (order.invoiceNumber ?? '').trim() !== draft.invoiceNumber.trim());

export const collectDirtyRows = (orders: InvoiceTargetOrder[], drafts: InvoiceDrafts): InvoiceSaveRow[] =>
  orders
    .filter((order) => isDraftDirty(order, drafts[order.orderNumber]))
    .map((order) => ({ orderNumber: order.orderNumber, ...drafts[order.orderNumber] }));

export const findIncompleteDirtyRows = (rows: InvoiceSaveRow[]): string[] =>
  rows.filter((row) => !row.deliveryCompany || !row.invoiceNumber.trim()).map((row) => row.orderNumber);

export const findUnsavedSelected = (
  selected: string[],
  orders: InvoiceTargetOrder[],
  drafts: InvoiceDrafts,
): string[] =>
  orders
    .filter((order) => selected.includes(order.orderNumber) && isDraftDirty(order, drafts[order.orderNumber]))
    .map((order) => order.orderNumber);

/** 한 행의 입력만 버린다(행 "되돌리기"). 택배사를 잘못 고른 행을 입력 전체를 버리지 않고 서버 값으로 돌린다. */
export const removeDraft = (drafts: InvoiceDrafts, orderNumber: string): InvoiceDrafts => {
  const rest = { ...drafts };
  delete rest[orderNumber];
  return rest;
};
