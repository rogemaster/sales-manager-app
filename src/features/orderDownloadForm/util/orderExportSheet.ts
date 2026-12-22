import { OrderView } from '@/features/order/types/order.types';
import { getOrderDownloadField, ORDER_DOWNLOAD_FIELDS } from '../constant/orderDownloadField.constant';
import { OrderDownloadColumn } from '../types/orderDownloadForm.types';

export interface OrderExportSheet {
  headers: string[];
  rows: (string | number)[][];
}

/** 기본양식의 열 — 전 항목을 정본 순서로, 제목은 비워 둔다(항목 label을 쓴다). */
export const defaultDownloadColumns = (): OrderDownloadColumn[] =>
  ORDER_DOWNLOAD_FIELDS.map(({ key }) => ({ field: key, header: '' }));

/**
 * 주문 + 폼 열 → 시트 내용. 저장된 폼의 field가 나중에 정본에서 사라졌으면 그 열은 건너뛴다 — 폼 하나 때문에
 * 다운로드 전체가 막히지 않게 한다. 제목이 비면 항목 label을 쓴다.
 */
export const buildOrderExportSheet = (
  orders: readonly OrderView[],
  columns: readonly { field: string; header: string }[],
): OrderExportSheet => {
  const resolved = columns.flatMap(({ field, header }) => {
    const definition = getOrderDownloadField(field);
    return definition ? [{ definition, header: header.trim() || definition.label }] : [];
  });

  return {
    headers: resolved.map(({ header }) => header),
    rows: orders.map((order) => resolved.map(({ definition }) => definition.value(order))),
  };
};
