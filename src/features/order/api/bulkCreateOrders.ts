import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { throwIfUnauthorized } from '@/shared/utils/unauthorized';
import { OrderExcelRowInput } from '@/features/orderExcelForm/util/orderExcelRow';
import { OrderBulkRowError } from '../util/orderExcelUpload';

/** 서버가 행 오류를 돌려준 경우. 화면이 rowIndex를 시트 행 번호로 바꿔 오류 목록에 보여준다. */
export class OrderBulkRowErrorsError extends Error {
  constructor(readonly errors: OrderBulkRowError[]) {
    super('주문 엑셀 등록 실패');
    this.name = 'OrderBulkRowErrorsError';
  }
}

/** 주문 엑셀 등록. formId는 엑셀폼 id 또는 'DEFAULT'(기본 양식). 전부 통과해야 저장되고, 아니면 아무것도 저장되지 않는다. */
export const bulkCreateOrders = async (formId: string, rows: OrderExcelRowInput[]): Promise<{ count: number }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/orders/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ formId, rows }),
  });

  throwIfUnauthorized(response);
  if (response.status === 400) {
    const body = (await response
      .clone()
      .json()
      .catch(() => null)) as { errors?: unknown } | null;
    if (Array.isArray(body?.errors)) throw new OrderBulkRowErrorsError(body.errors as OrderBulkRowError[]);
  }
  await throwIfNotOk(response, '주문 엑셀 등록 실패');
  return response.json();
};
