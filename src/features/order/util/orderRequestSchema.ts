import { z } from 'zod';
import { SHOPPING_MALL_CODES } from '@/shared/constant/shoppingMall.constant';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import {
  filterCodeSchema,
  filterTextSchema,
  INVALID_FILTER_MESSAGE,
  listPageFields,
  searchDateSchema,
} from '@/shared/utils/listRequest';
import { isExcelMallCode } from '@/shared/types/mallCode';
import { bulkIdsRequestSchema } from '@/shared/utils/bulkRequest';
import { maxLengthMessage, TEXT_LIMITS } from '@/shared/utils/textLimit';
import {
  INVOICE_DATE_TYPE,
  INVOICE_STATUS_FILTER,
  ORDER_DATE_TYPE,
  ORDER_SEARCH_TYPE,
  ORDER_STATUS,
  ORDER_STATUS_CODES,
} from '../constant/status.constants';
import { ORDER_INVOICE_SAVE_MAX_ROWS } from './orderInvoiceWrite';
import { INVALID_ORDER_STATUS_MESSAGE } from './orderStatusRule';

const withAll = (options: { id: string }[]) => [ALL_FILTER_OPTION.id, ...options.map(({ id }) => id)];

/** POST /api/orders/list 요청. ownerId는 받지 않는다 — 세션 값만 쓴다. */
export const orderListRequestSchema = z.object({
  filters: z.object({
    dateType: filterCodeSchema(ORDER_DATE_TYPE.map(({ id }) => id)),
    startDate: searchDateSchema,
    endDate: searchDateSchema,
    // 고정 몰 + 엑셀폼 몰(XL_). 엑셀 코드는 형식만 본다 — 남의 폼 코드여도 owner_id 조건 때문에 0건일 뿐이다.
    mallCode: z.union(
      [filterCodeSchema([ALL_FILTER_OPTION.id, ...SHOPPING_MALL_CODES]), z.string().refine(isExcelMallCode)],
      {
        errorMap: () => ({ message: INVALID_FILTER_MESSAGE }),
      },
    ),
    // 'ALL' 또는 몰 로그인 ID(orders.mall_id — 쇼핑몰계정 행 id가 아니다). 남의 것이어도 owner_id 조건 때문에 0건일 뿐이다.
    mallId: filterTextSchema(TEXT_LIMITS.shortText),
    deliveryCompany: filterCodeSchema(withAll(DELIVERY_COMPANY)),
    orderStatus: filterCodeSchema(withAll(ORDER_STATUS)),
    searchType: filterCodeSchema(ORDER_SEARCH_TYPE.map(({ id }) => id)),
    searchValue: filterTextSchema(TEXT_LIMITS.search),
  }),
  ...listPageFields,
});

/** POST /api/orders/invoice/list 요청. 주문목록과 같은 필터에서 택배사를 빼고, 날짜 기준·상태를 송장 대상으로 좁힌다. */
export const orderInvoiceListRequestSchema = z.object({
  filters: orderListRequestSchema.shape.filters.omit({ deliveryCompany: true }).extend({
    dateType: filterCodeSchema(INVOICE_DATE_TYPE.map(({ id }) => id)),
    orderStatus: filterCodeSchema(withAll(INVOICE_STATUS_FILTER)),
  }),
  ...listPageFields,
});

/** POST /api/orders/invoice 요청. 모양만 본다 — 필드 규칙은 planInvoiceSave 하나가 맡는다(msw-rules.md). */
export const orderInvoiceSaveRequestSchema = z.object({
  rows: z
    .array(z.object({ orderNumber: z.string(), deliveryCompany: z.string(), invoiceNumber: z.string() }))
    .min(1)
    .max(ORDER_INVOICE_SAVE_MAX_ROWS),
});

/** POST /api/orders/status 요청. ids 누락은 400이다 — 0건으로 답하면 "대상 없음" 거짓 안내가 뜬다(msw-rules.md). */
export const orderStatusBulkRequestSchema = bulkIdsRequestSchema.extend({
  orderStatus: z.enum(ORDER_STATUS_CODES, { errorMap: () => ({ message: INVALID_ORDER_STATUS_MESSAGE }) }),
});

const ORDER_COMMENT_EMPTY_MESSAGE = '코멘트를 입력해주세요.';

export const orderCommentRequestSchema = z.object({
  content: z
    .string({ required_error: ORDER_COMMENT_EMPTY_MESSAGE, invalid_type_error: ORDER_COMMENT_EMPTY_MESSAGE })
    .trim()
    .min(1, ORDER_COMMENT_EMPTY_MESSAGE)
    .max(TEXT_LIMITS.longText, maxLengthMessage(TEXT_LIMITS.longText)),
});
