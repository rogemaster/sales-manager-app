import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { maxLengthMessage, TEXT_LIMITS } from '@/shared/utils/textLimit';
import { OrderStatusTypes } from '../types/order.types';
import { ORDER_NOT_FOUND_MESSAGE, OrderStatusSnapshot } from './orderBulkStatus';
import { normalizeInvoiceNumber } from './invoiceNumber';
import {
  INVALID_DELIVERY_COMPANY_MESSAGE,
  ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE,
  ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE,
} from './orderWrite';

/**
 * 송장 일괄 저장(POST /api/orders/invoice) 판정. 송장등록 화면과 송장 엑셀 업로드가 같이 쓴다.
 * 전부 아니면 전무 — 오류가 하나라도 있으면 route는 targets를 쓰지 않는다(2026-12-19 사용자 결정).
 * 동시 수정은 나중 저장이 덮어쓴다(base 비교 없음). 대신 바뀐 주문마다 수정 이력을 남긴다.
 */

/**
 * 한 번에 저장할 수 있는 행 수 — 송장 엑셀 업로드 상한(2026-12-23 사용자, 주문 엑셀 다운로드 상한과 같다).
 * 송장등록 화면의 저장은 목록 한 페이지(LIST_PAGE_SIZE_MAX)를 넘지 않는다.
 */
export const ORDER_INVOICE_SAVE_MAX_ROWS = 1000;

/** 송장을 등록·수정할 수 있는 상태. 신규주문은 송장등록으로 바로 갈 수 없고, 송장전송완료는 몰에 이미 보낸 송장이다. */
export const INVOICE_EDITABLE_STATUSES: readonly OrderStatusTypes[] = ['CONFIRMED_ORDER', 'INVOICE_REGISTER'];

export const ORDER_INVOICE_DUPLICATE_ROW_MESSAGE = '같은 주문이 두 번 들어 있습니다.';
export const ORDER_INVOICE_NOT_EDITABLE_MESSAGE = '발주확인·송장등록 상태인 주문만 송장을 등록할 수 있습니다.';
export const ORDER_INVOICE_RACE_MESSAGE =
  '다른 사용자가 먼저 주문 상태를 변경했습니다. 목록을 다시 불러온 뒤 저장해주세요.';

export interface InvoiceSaveRow {
  orderNumber: string;
  deliveryCompany: string;
  invoiceNumber: string;
}

/** rowIndex는 요청 배열 기준 0부터. error는 한 행의 사유를 ', '로 이은 것. */
export interface InvoiceSaveError {
  rowIndex: number;
  orderNumber: string;
  error: string;
}

export interface InvoiceSaveTarget {
  orderNumber: string;
  deliveryCompany: string;
  /** 하이픈·공백을 뺀 값(normalizeInvoiceNumber) */
  invoiceNumber: string;
  /** 판정 시점 상태 — UPDATE WHERE 조건. 그 사이 바뀌면 저장 전체를 되돌린다. */
  fromStatus: OrderStatusTypes;
  /** 발주확인 → 송장등록으로 바뀔 때만 송장등록일을 기록한다(상세 저장 buildOrderUpdate와 같음). */
  setRegisteredAt: boolean;
  /** 수정 이력 changed_fields — 실제 바뀐 키만 */
  changedFields: string[];
}

export interface InvoiceSavePlan {
  errors: InvoiceSaveError[];
  targets: InvoiceSaveTarget[];
  unchangedCount: number;
}

const DELIVERY_COMPANY_IDS = new Set(DELIVERY_COMPANY.map(({ id }) => id));

export const findInvoiceRowFieldErrors = (row: Pick<InvoiceSaveRow, 'deliveryCompany' | 'invoiceNumber'>): string[] => {
  const errors: string[] = [];
  if (!row.deliveryCompany) errors.push(ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE);
  else if (!DELIVERY_COMPANY_IDS.has(row.deliveryCompany)) errors.push(INVALID_DELIVERY_COMPANY_MESSAGE);

  const invoiceNumber = normalizeInvoiceNumber(row.invoiceNumber);
  if (!invoiceNumber) errors.push(ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE);
  else if (invoiceNumber.length > TEXT_LIMITS.shortText) errors.push(maxLengthMessage(TEXT_LIMITS.shortText));
  return errors;
};

const same = (current: string | null, next: string) => (current ?? '') === next;

export const planInvoiceSave = (rows: InvoiceSaveRow[], current: OrderStatusSnapshot[]): InvoiceSavePlan => {
  const byNumber = new Map(current.map((row) => [row.orderNumber, row]));
  const counts = new Map<string, number>();
  rows.forEach(({ orderNumber }) => counts.set(orderNumber, (counts.get(orderNumber) ?? 0) + 1));

  const plan: InvoiceSavePlan = { errors: [], targets: [], unchangedCount: 0 };

  rows.forEach((row, rowIndex) => {
    const reasons = findInvoiceRowFieldErrors(row);
    const found = byNumber.get(row.orderNumber);
    if ((counts.get(row.orderNumber) ?? 0) > 1) reasons.push(ORDER_INVOICE_DUPLICATE_ROW_MESSAGE);
    else if (!found) reasons.push(ORDER_NOT_FOUND_MESSAGE);
    else if (!INVOICE_EDITABLE_STATUSES.includes(found.orderStatus)) reasons.push(ORDER_INVOICE_NOT_EDITABLE_MESSAGE);

    if (reasons.length > 0 || !found) {
      plan.errors.push({ rowIndex, orderNumber: row.orderNumber, error: reasons.join(', ') });
      return;
    }

    const invoiceNumber = normalizeInvoiceNumber(row.invoiceNumber);
    const changedFields = [
      ...(found.orderStatus !== 'INVOICE_REGISTER' ? ['orderStatus'] : []),
      ...(!same(found.deliveryCompany, row.deliveryCompany) ? ['deliveryCompany'] : []),
      ...(!same(found.invoiceNumber, invoiceNumber) ? ['invoiceNumber'] : []),
    ];
    if (changedFields.length === 0) {
      plan.unchangedCount += 1;
      return;
    }
    plan.targets.push({
      orderNumber: row.orderNumber,
      deliveryCompany: row.deliveryCompany,
      invoiceNumber,
      fromStatus: found.orderStatus,
      setRegisteredAt: found.orderStatus === 'CONFIRMED_ORDER',
      changedFields,
    });
  });

  return plan;
};
