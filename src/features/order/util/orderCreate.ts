import { z } from 'zod';
import { orders } from '@/db/schema';
import { MallCode } from '@/shared/types/mallCode';
import { INVALID_BODY_MESSAGE } from '@/shared/utils/requestBody';
import { OrderExcelRowInput, OrderExcelRowValues } from '@/features/orderExcelForm/util/orderExcelRow';

export const ORDER_FORM_INACTIVE_MESSAGE = '사용안함 상태의 쇼핑몰(엑셀폼)로는 주문을 등록할 수 없습니다.';

/**
 * 몰 계정 없는 주문(엑셀 등록·직접 등록)의 INSERT 값. 두 입구가 이 함수 하나를 쓴다 —
 * 한쪽만 바뀌면 같은 종류의 주문이 입구에 따라 다른 값을 갖게 된다.
 * 쇼핑몰ID는 등록한 사용자의 로그인 ID(이메일)다(2026-12-08 사용자).
 */
export const buildManualOrderInsert = (
  values: OrderExcelRowValues,
  ctx: { orderNumber: string; ownerId: string; mallCode: MallCode; email: string; now: Date },
): typeof orders.$inferInsert => ({
  ...values,
  orderNumber: ctx.orderNumber,
  ownerId: ctx.ownerId,
  mallCode: ctx.mallCode,
  mallId: ctx.email,
  orderStatus: 'NEW_ORDER',
  collectedAt: ctx.now,
  shoppingAccountId: null,
});

/**
 * 직접 등록의 쇼핑몰주문번호는 선택이다(2026-12-18 사용자). 비었으면 우리 주문번호로 채운다 — 주문번호는 겹치지 않으므로
 * 중복 판정(워크스페이스 + 몰 + 번호)에 걸리지 않는다. 엑셀 등록은 이 함수를 쓰지 않는다(엑셀은 번호 필수).
 */
export const fillShopOrderNumber = (order: OrderExcelRowInput, orderNumber: string): OrderExcelRowInput => {
  const current = order.shopOrderNumber;
  const blank = current === null || current === undefined || String(current).trim() === '';
  return blank ? { ...order, shopOrderNumber: orderNumber } : { ...order };
};

/** POST /api/orders 요청. 모양만 본다 — 필드 규칙은 validateOrderRowFields 하나가 맡는다. */
export const orderCreateRequestSchema = z.object(
  {
    formId: z.string({ required_error: INVALID_BODY_MESSAGE, invalid_type_error: INVALID_BODY_MESSAGE }).min(1),
    order: z.record(z.union([z.string(), z.number(), z.null()]), {
      required_error: INVALID_BODY_MESSAGE,
      invalid_type_error: INVALID_BODY_MESSAGE,
    }),
  },
  { invalid_type_error: INVALID_BODY_MESSAGE },
);
