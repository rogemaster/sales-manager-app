import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { throwIfUnauthorized } from '@/shared/utils/unauthorized';
import { OrderExcelRowInput, OrderFieldError } from '@/features/orderExcelForm/util/orderExcelRow';

/** 서버가 필드 오류를 돌려준 경우. 화면이 key로 입력칸 옆에 표시한다. */
export class OrderFieldErrorsError extends Error {
  constructor(readonly fieldErrors: OrderFieldError[]) {
    super('주문 등록 실패');
    this.name = 'OrderFieldErrorsError';
  }
}

/** 주문 직접 등록(1건). formId는 엑셀폼 id 또는 'DEFAULT'(기본양식). 쇼핑몰주문번호가 비면 서버가 주문번호로 채운다. */
export const createOrder = async (formId: string, order: OrderExcelRowInput): Promise<{ orderNumber: string }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ formId, order }),
  });

  throwIfUnauthorized(response);
  if (response.status === 400) {
    const body = (await response
      .clone()
      .json()
      .catch(() => null)) as { fieldErrors?: unknown } | null;
    if (Array.isArray(body?.fieldErrors)) throw new OrderFieldErrorsError(body.fieldErrors as OrderFieldError[]);
  }
  await throwIfNotOk(response, '주문 등록 실패');
  return response.json();
};
