import { z } from 'zod';
import { MallCode } from '@/shared/types/mallCode';
import { INVALID_BODY_MESSAGE } from '@/shared/utils/requestBody';
import {
  DEFAULT_EXCEL_FORM_ID,
  DEFAULT_EXCEL_MALL_CODE,
  ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE,
  ORDER_EXCEL_MAX_ROWS,
} from '@/features/orderExcelForm/constant/orderExcelForm.constant';

const ROWS_EMPTY_MESSAGE = '등록할 주문이 없습니다.';
const ROWS_TOO_MANY_MESSAGE = `한 번에 최대 ${ORDER_EXCEL_MAX_ROWS}건까지 등록할 수 있습니다.`;

/**
 * POST /api/orders/bulk 요청. 행은 매칭으로 옮긴 셀 값이고 모양만 본다 — 필드 규칙은 validateOrderExcelRow 하나가 맡는다.
 * ownerId·쇼핑몰ID(업로더 이메일)는 받지 않는다 — 세션 값만 쓴다(ExcelProvider 안에서는 화면의 ownerId가 ''이다).
 */
export const orderBulkRequestSchema = z.object(
  {
    formId: z.string({ required_error: INVALID_BODY_MESSAGE, invalid_type_error: INVALID_BODY_MESSAGE }).min(1),
    rows: z
      .array(z.record(z.union([z.string(), z.number(), z.null()])), {
        required_error: ROWS_EMPTY_MESSAGE,
        invalid_type_error: INVALID_BODY_MESSAGE,
      })
      .min(1, ROWS_EMPTY_MESSAGE)
      .max(ORDER_EXCEL_MAX_ROWS, ROWS_TOO_MANY_MESSAGE),
  },
  { invalid_type_error: INVALID_BODY_MESSAGE },
);

/** 행 오류. rowIndex는 요청 배열 기준 0부터 — 시트 행 번호는 요청을 만든 화면만 안다(상품 bulk와 같은 이유). */
export interface OrderBulkRowError {
  rowIndex: number;
  error: string;
}

export const ORDER_EXCEL_FORM_INACTIVE_MESSAGE = '사용안함 상태의 엑셀폼으로는 업로드할 수 없습니다.';

/** 등록 대상 폼 → 주문에 넣을 쇼핑몰 코드. 기본 양식은 DB 행이 없어 form이 null이다. 엑셀 등록과 직접 등록이 같이 쓴다. */
export const resolveUploadForm = (
  formId: string,
  form: { mallCode: MallCode; isActive: boolean } | null,
  inactiveMessage: string = ORDER_EXCEL_FORM_INACTIVE_MESSAGE,
): { ok: true; mallCode: MallCode } | { ok: false; status: 400 | 404; error: string } => {
  if (formId === DEFAULT_EXCEL_FORM_ID) return { ok: true, mallCode: DEFAULT_EXCEL_MALL_CODE };
  if (!form) return { ok: false, status: 404, error: ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE };
  if (!form.isActive) return { ok: false, status: 400, error: inactiveMessage };
  return { ok: true, mallCode: form.mallCode };
};
