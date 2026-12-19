import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { throwIfUnauthorized } from '@/shared/utils/unauthorized';
import { InvoiceSaveError, InvoiceSaveRow } from '../util/orderInvoiceWrite';

/** 서버가 행 오류를 돌려준 경우(전부 아니면 전무라 아무것도 저장되지 않았다). 화면이 주문번호와 사유를 전부 보여준다. */
export class InvoiceSaveRowErrorsError extends Error {
  constructor(readonly errors: InvoiceSaveError[]) {
    super('송장 저장 실패');
    this.name = 'InvoiceSaveRowErrorsError';
  }
}

export interface SaveOrderInvoicesResult {
  savedCount: number;
  unchangedCount: number;
}

export const saveOrderInvoices = async (rows: InvoiceSaveRow[]): Promise<SaveOrderInvoicesResult> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/orders/invoice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows }),
  });

  throwIfUnauthorized(response);
  if (response.status === 400) {
    const body = (await response
      .clone()
      .json()
      .catch(() => null)) as { errors?: unknown } | null;
    if (Array.isArray(body?.errors)) throw new InvoiceSaveRowErrorsError(body.errors as InvoiceSaveError[]);
  }
  await throwIfNotOk(response, '송장 저장 실패');
  return response.json();
};
