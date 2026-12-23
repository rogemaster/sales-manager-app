import { z } from 'zod';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { INVALID_IS_ACTIVE_MESSAGE } from '@/shared/utils/bulkRequest';
import { maxLengthMessage } from '@/shared/utils/textLimit';
import {
  INVALID_DELIVERY_COMPANY_MESSAGE,
  ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE,
} from '@/features/order/util/orderWrite';
import { INVOICE_FORM_NAME_MAX_LENGTH } from '../constant/orderInvoiceForm.constant';
import { OrderInvoiceFormWriteBody } from '../types/orderInvoiceForm.types';
import { findInvoiceColumnsProblem, normalizeColumnLetter } from './invoiceFormRule';

const requiredText = (message: string) =>
  z.string({ required_error: message, invalid_type_error: message }).trim().min(1, message);

/**
 * 송장등록 폼 만들기·수정 본문. 모달과 route가 이 스키마 하나를 쓴다.
 * 이름 중복(DB가 필요한 규칙)은 route가 findInvoiceFormNameProblem으로 따로 본다.
 */
export const orderInvoiceFormWriteSchema = z
  .object({
    name: requiredText('폼 이름을 입력해주세요.').max(
      INVOICE_FORM_NAME_MAX_LENGTH,
      maxLengthMessage(INVOICE_FORM_NAME_MAX_LENGTH),
    ),
    deliveryCompany: requiredText(ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE).refine(
      (value) => value === '' || DELIVERY_COMPANY.some(({ id }) => id === value),
      INVALID_DELIVERY_COMPANY_MESSAGE,
    ),
    // 빈 값·범위는 findInvoiceColumnsProblem이 본다.
    orderNumberColumn: z.string({ invalid_type_error: '주문번호 열이 올바르지 않습니다.' }).default(''),
    invoiceNumberColumn: z.string({ invalid_type_error: '송장번호 열이 올바르지 않습니다.' }).default(''),
  })
  .superRefine((value, ctx) => {
    const problem = findInvoiceColumnsProblem(value);
    if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['orderNumberColumn'], message: problem });
  })
  .transform(
    (value): OrderInvoiceFormWriteBody => ({
      ...value,
      orderNumberColumn: normalizeColumnLetter(value.orderNumberColumn) ?? '',
      invoiceNumberColumn: normalizeColumnLetter(value.invoiceNumberColumn) ?? '',
    }),
  );

/** POST /api/order-invoice-forms/list 요청 — 검색 영역의 사용여부 라디오. */
export const orderInvoiceFormListRequestSchema = z.object({
  isActive: z.boolean({ required_error: INVALID_IS_ACTIVE_MESSAGE, invalid_type_error: INVALID_IS_ACTIVE_MESSAGE }),
});
