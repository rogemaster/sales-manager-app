import { describe, expect, it } from 'vitest';
import { maxLengthMessage } from '@/shared/utils/textLimit';
import { ORDER_NOT_FOUND_MESSAGE, OrderStatusSnapshot } from './orderBulkStatus';
import {
  INVALID_DELIVERY_COMPANY_MESSAGE,
  ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE,
  ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE,
} from './orderWrite';
import {
  InvoiceSaveRow,
  ORDER_INVOICE_DUPLICATE_ROW_MESSAGE,
  ORDER_INVOICE_NOT_EDITABLE_MESSAGE,
  planInvoiceSave,
} from './orderInvoiceWrite';

const current = (
  orderNumber: string,
  orderStatus: OrderStatusSnapshot['orderStatus'],
  deliveryCompany: string | null = null,
  invoiceNumber: string | null = null,
): OrderStatusSnapshot => ({ orderNumber, orderStatus, deliveryCompany, invoiceNumber });

const input = (orderNumber: string, deliveryCompany = 'CJ', invoiceNumber = '123'): InvoiceSaveRow => ({
  orderNumber,
  deliveryCompany,
  invoiceNumber,
});

describe('planInvoiceSave', () => {
  it('발주확인 주문은 송장등록으로 바꾸고 송장등록일을 기록한다', () => {
    const plan = planInvoiceSave([input('A')], [current('A', 'CONFIRMED_ORDER')]);
    expect(plan.errors).toEqual([]);
    expect(plan.targets).toEqual([
      {
        orderNumber: 'A',
        deliveryCompany: 'CJ',
        invoiceNumber: '123',
        fromStatus: 'CONFIRMED_ORDER',
        setRegisteredAt: true,
        changedFields: ['orderStatus', 'deliveryCompany', 'invoiceNumber'],
      },
    ]);
  });

  it('송장등록 주문의 송장번호만 바뀌면 날짜는 그대로, 바뀐 필드는 송장번호뿐', () => {
    const plan = planInvoiceSave([input('A', 'CJ', '999')], [current('A', 'INVOICE_REGISTER', 'CJ', '123')]);
    expect(plan.targets).toHaveLength(1);
    expect(plan.targets[0].setRegisteredAt).toBe(false);
    expect(plan.targets[0].changedFields).toEqual(['invoiceNumber']);
  });

  it('송장등록 주문을 같은 값(앞뒤 공백 차이)으로 보내면 변경 없음으로 센다', () => {
    const plan = planInvoiceSave([input('A', 'CJ', ' 123 ')], [current('A', 'INVOICE_REGISTER', 'CJ', '123')]);
    expect(plan.targets).toEqual([]);
    expect(plan.unchangedCount).toBe(1);
    expect(plan.errors).toEqual([]);
  });

  it('저장 대상의 송장번호는 앞뒤 공백을 지운 값이다', () => {
    const plan = planInvoiceSave([input('A', 'CJ', '  555  ')], [current('A', 'CONFIRMED_ORDER')]);
    expect(plan.targets[0].invoiceNumber).toBe('555');
  });

  it('택배사가 비었거나 목록에 없으면 거절한다', () => {
    const plan = planInvoiceSave(
      [input('A', ''), input('B', 'XYZ')],
      [current('A', 'CONFIRMED_ORDER'), current('B', 'CONFIRMED_ORDER')],
    );
    expect(plan.errors).toEqual([
      { rowIndex: 0, orderNumber: 'A', error: ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE },
      { rowIndex: 1, orderNumber: 'B', error: INVALID_DELIVERY_COMPANY_MESSAGE },
    ]);
  });

  it('송장번호가 공백뿐이거나 100자를 넘으면 거절한다', () => {
    const plan = planInvoiceSave(
      [input('A', 'CJ', '   '), input('B', 'CJ', 'x'.repeat(101))],
      [current('A', 'CONFIRMED_ORDER'), current('B', 'CONFIRMED_ORDER')],
    );
    expect(plan.errors.map((e) => e.error)).toEqual([ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE, maxLengthMessage(100)]);
  });

  it('한 행의 사유를 모두 모아 이어 붙인다', () => {
    const plan = planInvoiceSave([input('A', '', '')], [current('A', 'CONFIRMED_ORDER')]);
    expect(plan.errors[0].error).toBe(
      `${ORDER_INVOICE_COMPANY_REQUIRED_MESSAGE}, ${ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE}`,
    );
  });

  it('같은 주문번호가 두 행이면 두 행 모두 거절한다', () => {
    const plan = planInvoiceSave([input('A'), input('A', 'CJ', '456')], [current('A', 'CONFIRMED_ORDER')]);
    expect(plan.errors).toEqual([
      { rowIndex: 0, orderNumber: 'A', error: ORDER_INVOICE_DUPLICATE_ROW_MESSAGE },
      { rowIndex: 1, orderNumber: 'A', error: ORDER_INVOICE_DUPLICATE_ROW_MESSAGE },
    ]);
  });

  it('없는 주문은 거절한다', () => {
    const plan = planInvoiceSave([input('Z')], []);
    expect(plan.errors).toEqual([{ rowIndex: 0, orderNumber: 'Z', error: ORDER_NOT_FOUND_MESSAGE }]);
  });

  it.each(['INVOICE_COMPLETE', 'NEW_ORDER', 'REQUEST_CANCEL'] as const)('%s 주문은 거절한다', (status) => {
    const plan = planInvoiceSave([input('A')], [current('A', status)]);
    expect(plan.errors).toEqual([{ rowIndex: 0, orderNumber: 'A', error: ORDER_INVOICE_NOT_EDITABLE_MESSAGE }]);
  });

  it('오류는 행 순서대로 전부 돌려준다', () => {
    const plan = planInvoiceSave(
      [input('A', ''), input('B'), input('C', 'CJ', '')],
      [current('A', 'CONFIRMED_ORDER'), current('B', 'CONFIRMED_ORDER'), current('C', 'CONFIRMED_ORDER')],
    );
    expect(plan.errors.map((e) => e.rowIndex)).toEqual([0, 2]);
  });
});
