import { z } from 'zod';
import { INVALID_BODY_MESSAGE } from '@/shared/utils/requestBody';
import { INVALID_IDS_MESSAGE } from '@/shared/utils/bulkRequest';
import { ORDER_EXPORT_MAX_ROWS } from '@/features/orderDownloadForm/constant/orderDownloadForm.constant';
import { orderListRequestSchema } from './orderRequestSchema';

export const ORDER_EXPORT_TOO_MANY_MESSAGE = `한 번에 ${ORDER_EXPORT_MAX_ROWS.toLocaleString('ko-KR')}건까지 받을 수 있습니다. 검색 기간을 줄여 주세요.`;

const orderNumbersSchema = z
  .array(z.string({ invalid_type_error: INVALID_IDS_MESSAGE }), { invalid_type_error: INVALID_IDS_MESSAGE })
  .min(1, INVALID_IDS_MESSAGE)
  .max(ORDER_EXPORT_MAX_ROWS, ORDER_EXPORT_TOO_MANY_MESSAGE)
  .transform((ids) => [...new Set(ids)]);

/**
 * POST /api/orders/export 요청. 선택한 주문이 있으면 orderNumbers, 없으면 주문목록의 확정된 검색 조건(filters) —
 * 둘 중 정확히 하나다. 둘 다 오면 어느 쪽을 따를지 서버가 추측하게 되므로 거절한다.
 * filters는 주문목록과 같은 스키마라, 다운로드 범위가 화면 목록과 같은 규칙으로 검증된다.
 */
export const orderExportRequestSchema = z
  .object(
    {
      orderNumbers: orderNumbersSchema.optional(),
      filters: orderListRequestSchema.shape.filters.optional(),
    },
    { invalid_type_error: INVALID_BODY_MESSAGE },
  )
  .superRefine((value, ctx) => {
    if ((value.orderNumbers === undefined) === (value.filters === undefined)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: INVALID_BODY_MESSAGE });
    }
  })
  .transform(
    (value): OrderExportRequest =>
      value.orderNumbers ? { orderNumbers: value.orderNumbers } : { filters: value.filters! },
  );

type OrderListFilters = z.infer<typeof orderListRequestSchema.shape.filters>;

export type OrderExportRequest = { orderNumbers: string[] } | { filters: OrderListFilters };
