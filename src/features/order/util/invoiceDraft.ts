import { InvoiceTargetOrder } from '../types/order.types';
import { normalizeInvoiceNumber } from './invoiceNumber';
import { InvoiceSaveRow } from './orderInvoiceWrite';

/**
 * 송장등록 화면의 행 입력값(draft). 사용자가 건드린 행만 담는다.
 * "저장 안 한 행" 판정은 서버 저장 판정(planInvoiceSave)과 같은 기준이다 — 하이픈·공백 무시, null ≡ ''.
 * 기준이 다르면 화면은 "저장 안 함"인데 서버는 "변경 없음"으로 세는 행이 생긴다.
 */
export interface InvoiceDraft {
  deliveryCompany: string;
  invoiceNumber: string;
}

/** key = 주문번호 */
export type InvoiceDrafts = Record<string, InvoiceDraft>;

type InvoiceValues = Pick<InvoiceTargetOrder, 'deliveryCompany' | 'invoiceNumber'>;

/** 저장된 글자 그대로면 바뀐 것이 아니다(하이픈이 든 예전 값 포함). 그 밖에는 저장될 형식으로 비교한다. */
const isInvoiceNumberChanged = (saved: string | null, input: string): boolean =>
  (saved ?? '').trim() !== input.trim() && (saved ?? '') !== normalizeInvoiceNumber(input);

export const isDraftDirty = (order: InvoiceValues, draft: InvoiceDraft | undefined): boolean =>
  draft !== undefined &&
  ((order.deliveryCompany ?? '') !== draft.deliveryCompany ||
    isInvoiceNumberChanged(order.invoiceNumber, draft.invoiceNumber));

export const collectDirtyRows = (orders: InvoiceTargetOrder[], drafts: InvoiceDrafts): InvoiceSaveRow[] =>
  orders
    .filter((order) => isDraftDirty(order, drafts[order.orderNumber]))
    .map((order) => ({ orderNumber: order.orderNumber, ...drafts[order.orderNumber] }));

export const findIncompleteDirtyRows = (rows: InvoiceSaveRow[]): string[] =>
  rows
    .filter((row) => !row.deliveryCompany || !normalizeInvoiceNumber(row.invoiceNumber))
    .map((row) => row.orderNumber);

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
