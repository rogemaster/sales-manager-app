import { z } from 'zod';
import { INVALID_IS_ACTIVE_MESSAGE } from '@/shared/utils/bulkRequest';

/** POST /api/order-excel-forms/list 요청 — 검색 영역의 사용여부 라디오. */
export const orderExcelFormListRequestSchema = z.object({
  isActive: z.boolean({ required_error: INVALID_IS_ACTIVE_MESSAGE, invalid_type_error: INVALID_IS_ACTIVE_MESSAGE }),
});
