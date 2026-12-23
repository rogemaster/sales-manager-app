import { describe, expect, it } from 'vitest';
import { InvoiceTargetOrder } from '../types/order.types';
import { findIncompleteDirtyRows, isDraftDirty } from './invoiceDraft';
import { findInvoiceExcelErrors } from './invoiceExcelRow';
import { normalizeInvoiceNumber } from './invoiceNumber';
import { planInvoiceSave } from './orderInvoiceWrite';
import {
  buildOrderUpdate,
  ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE,
  orderWriteSchema,
  OrderWriteValues,
} from './orderWrite';

describe('normalizeInvoiceNumber', () => {
  it.each([
    ['1234-5678-9012', '123456789012'],
    [' 1234 5678 9012 ', '123456789012'],
    ['1234–5678—9012', '123456789012'],
    ['0123-4567', '01234567'],
    ['AB-12', 'AB12'],
    [' - ', ''],
  ])('%s → %s', (input, expected) => expect(normalizeInvoiceNumber(input)).toBe(expected));
});

describe('화면·엑셀 저장', () => {
  const plan = (invoiceNumber: string, saved: string | null) =>
    planInvoiceSave(
      [{ orderNumber: 'O-1', deliveryCompany: 'CJ', invoiceNumber }],
      [{ orderNumber: 'O-1', orderStatus: 'INVOICE_REGISTER', deliveryCompany: 'CJ', invoiceNumber: saved }],
    );

  it('하이픈을 빼고 저장한다', () => expect(plan('1234-5678', null).targets[0].invoiceNumber).toBe('12345678'));
  it('하이픈만 다른 번호는 변경 없음이다', () => expect(plan('1234-5678', '12345678').unchangedCount).toBe(1));
  it('하이픈뿐이면 송장번호가 없는 것이다', () => {
    expect(plan('-', null).errors[0].error).toBe(ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE);
    expect(findInvoiceExcelErrors([{ sheetRow: 2, orderNumber: 'O-1', invoiceNumber: '-' }], 'CJ')).toEqual([
      { row: 2, message: ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE },
    ]);
  });
});

describe('송장등록 화면의 "저장 안 한 행" 판정', () => {
  const order = (invoiceNumber: string) => ({ deliveryCompany: 'CJ', invoiceNumber }) as InvoiceTargetOrder;
  const draft = (invoiceNumber: string) => ({ deliveryCompany: 'CJ', invoiceNumber });

  it('하이픈만 더한 입력은 바뀐 행이 아니다', () =>
    expect(isDraftDirty(order('12345678'), draft('1234-5678'))).toBe(false));
  it('하이픈으로 저장된 기존 값은 손대지 않으면 바뀐 행이 아니고, 빼면 바뀐 행이다', () => {
    expect(isDraftDirty(order('1234-5678'), draft('1234-5678'))).toBe(false);
    expect(isDraftDirty(order('1234-5678'), draft('12345678'))).toBe(true);
  });
  it('하이픈뿐인 입력은 덜 채운 행이다', () =>
    expect(findIncompleteDirtyRows([{ orderNumber: 'O-1', ...draft('-') }])).toEqual(['O-1']));
});

describe('주문 상세 저장', () => {
  const values: OrderWriteValues = {
    orderName: '주문자',
    orderPhoneNumber: '010-1234-5678',
    orderZipCode: '06236',
    orderAddress: '서울',
    payeeName: '수취인',
    payeePhoneNumber: '010-1234-5678',
    payeeZipCode: '06236',
    payeeAddress: '서울',
    orderStatus: 'INVOICE_REGISTER',
    deliveryCompany: 'CJ',
    invoiceNumber: '1234-5678',
  };
  const update = (saved: string | null) =>
    buildOrderUpdate(
      values,
      { orderStatus: 'INVOICE_REGISTER', deliveryCompany: 'CJ', invoiceNumber: saved },
      new Date(),
    ).invoiceNumber;

  it('하이픈을 빼고 저장한다', () => expect(update(null)).toBe('12345678'));
  it('손대지 않은 기존 값은 그대로 둔다 — 주소만 고친 저장이 송장번호를 바꾸지 않는다', () =>
    expect(update('1234-5678')).toBe('1234-5678'));
  it('하이픈뿐이면 거절한다', () =>
    expect(orderWriteSchema.safeParse({ ...values, invoiceNumber: '-' }).error?.issues[0].message).toBe(
      ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE,
    ));
});
