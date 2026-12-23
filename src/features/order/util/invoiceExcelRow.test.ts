import { describe, expect, it } from 'vitest';
import { ORDER_INVOICE_DUPLICATE_ROW_MESSAGE } from './orderInvoiceWrite';
import { ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE } from './orderWrite';
import {
  findInvoiceExcelErrors,
  INVOICE_EXCEL_ERROR_VALUE_MESSAGE,
  INVOICE_EXCEL_EXPONENT_MESSAGE,
  INVOICE_EXCEL_ORDER_NUMBER_REQUIRED_MESSAGE,
  toInvoiceSaveRows,
  toSheetRowErrors,
} from './invoiceExcelRow';

const row = (sheetRow: number, orderNumber: string, invoiceNumber: string) => ({
  sheetRow,
  orderNumber,
  invoiceNumber,
});

describe('findInvoiceExcelErrors', () => {
  it('정상 행은 오류가 없다', () => expect(findInvoiceExcelErrors([row(2, 'O-1', '123')], 'CJ')).toEqual([]));

  it('한 행의 오류를 전부 모은다', () =>
    expect(findInvoiceExcelErrors([row(3, '', '')], 'CJ')).toEqual([
      { row: 3, message: INVOICE_EXCEL_ORDER_NUMBER_REQUIRED_MESSAGE },
      { row: 3, message: ORDER_INVOICE_NUMBER_REQUIRED_MESSAGE },
    ]));

  it('같은 주문번호는 해당 행 전부 오류다', () =>
    expect(findInvoiceExcelErrors([row(2, 'O-1', '1'), row(3, 'O-2', '2'), row(4, 'O-1', '3')], 'CJ')).toEqual([
      { row: 2, message: ORDER_INVOICE_DUPLICATE_ROW_MESSAGE },
      { row: 4, message: ORDER_INVOICE_DUPLICATE_ROW_MESSAGE },
    ]));

  it('빈 주문번호끼리는 중복으로 세지 않는다', () =>
    expect(findInvoiceExcelErrors([row(2, '', '1'), row(3, '', '2')], 'CJ').map(({ message }) => message)).toEqual([
      INVOICE_EXCEL_ORDER_NUMBER_REQUIRED_MESSAGE,
      INVOICE_EXCEL_ORDER_NUMBER_REQUIRED_MESSAGE,
    ]));

  it.each(['5.12346E+11', '5E+11', '5.12346e+11'])('지수 표기 %s는 막는다', (value) =>
    expect(findInvoiceExcelErrors([row(2, 'O-1', value)], 'CJ')).toEqual([
      { row: 2, message: INVOICE_EXCEL_EXPONENT_MESSAGE },
    ]),
  );

  it('지수 표기로 뭉개진 주문번호는 중복이 아니라 지수 표기 오류다', () =>
    expect(
      findInvoiceExcelErrors([row(2, '5.1E+11', '1'), row(3, '5.1E+11', '2')], 'CJ').map(({ message }) => message),
    ).toEqual([INVOICE_EXCEL_EXPONENT_MESSAGE, INVOICE_EXCEL_EXPONENT_MESSAGE]));

  it.each(['#N/A', '#REF!', '#VALUE!', '#NAME?', '#DIV/0!', '#NULL!', '#NUM!'])('엑셀 오류 값 %s는 막는다', (value) =>
    expect(findInvoiceExcelErrors([row(2, value, '1'), row(3, value, value)], 'CJ')).toEqual([
      { row: 2, message: INVOICE_EXCEL_ERROR_VALUE_MESSAGE },
      { row: 3, message: INVOICE_EXCEL_ERROR_VALUE_MESSAGE },
      { row: 3, message: INVOICE_EXCEL_ERROR_VALUE_MESSAGE },
    ]),
  );

  it('같은 송장번호를 여러 주문이 써도 된다', () =>
    expect(findInvoiceExcelErrors([row(2, 'O-1', '9'), row(3, 'O-2', '9')], 'CJ')).toEqual([]));
});

describe('저장 요청·응답 변환', () => {
  it('저장 행에 폼의 택배사를 넣는다', () =>
    expect(toInvoiceSaveRows([row(2, 'O-1', '9')], 'HANJIN')).toEqual([
      { orderNumber: 'O-1', deliveryCompany: 'HANJIN', invoiceNumber: '9' },
    ]));

  it('서버 오류의 rowIndex를 시트 행 번호로 바꾼다', () =>
    expect(
      toSheetRowErrors(
        [row(2, 'O-1', '1'), row(5, 'O-2', '2')],
        [
          { rowIndex: 1, error: 'b' },
          { rowIndex: 0, error: 'a' },
        ],
      ),
    ).toEqual([
      { row: 2, message: 'a' },
      { row: 5, message: 'b' },
    ]));
});
