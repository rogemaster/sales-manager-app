import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { findInvoiceExcelErrors, INVOICE_EXCEL_EXPONENT_MESSAGE } from './invoiceExcelRow';
import { readInvoiceExcelFile, readInvoiceSheetRows } from './invoiceExcelSheet';

const COLUMNS = { orderNumberColumn: 'A', invoiceNumberColumn: 'B' };

/** 실제 파일처럼 표시 글자(w)가 생기도록 xlsx로 쓰고 다시 읽는다. */
const roundTrip = (sheet: XLSX.WorkSheet): XLSX.WorkSheet => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 's');
  return XLSX.read(XLSX.write(book, { type: 'array', bookType: 'xlsx' }), { type: 'array' }).Sheets.s;
};
const sheetOf = (rows: unknown[][], origin = 'A1') =>
  roundTrip(XLSX.utils.sheet_add_aoa(XLSX.utils.aoa_to_sheet([]), rows, { origin }));

describe('readInvoiceSheetRows', () => {
  it('1행은 읽지 않고 2행부터 읽는다', () =>
    expect(
      readInvoiceSheetRows(
        sheetOf([
          ['주문번호', '송장번호'],
          ['O-1', '123'],
        ]),
        COLUMNS,
      ),
    ).toEqual([{ sheetRow: 2, orderNumber: 'O-1', invoiceNumber: '123' }]));

  it('긴 숫자 셀을 지수 표기로 바꾸지 않는다', () => {
    const sheet = sheetOf([
      ['h', 'h'],
      ['O-1', 512345678901],
      ['O-2', 5123456789012],
    ]);
    expect(readInvoiceSheetRows(sheet, COLUMNS).map((row) => row.invoiceNumber)).toEqual([
      '512345678901',
      '5123456789012',
    ]);
  });

  it('글자 셀의 앞자리 0을 지키고 공백만 지운다', () =>
    expect(
      readInvoiceSheetRows(
        sheetOf([
          ['h', 'h'],
          [' O-1 ', ' 0123 '],
        ]),
        COLUMNS,
      )[0],
    ).toMatchObject({ orderNumber: 'O-1', invoiceNumber: '0123' }));

  it('0을 채우는 서식은 보이는 글자를, 쉼표 서식은 원래 숫자를 쓴다', () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ['h', 'h'],
      ['O-1', 123456789],
      ['O-2', 123456789],
    ]);
    sheet.B2.z = '000000000000';
    sheet.B3.z = '#,##0';
    expect(readInvoiceSheetRows(roundTrip(sheet), COLUMNS).map((row) => row.invoiceNumber)).toEqual([
      '000123456789',
      '123456789',
    ]);
  });

  it('시트가 B열에서 시작하고 빈 행이 있어도 열 문자와 행 번호가 맞다', () =>
    expect(
      readInvoiceSheetRows(sheetOf([['h', 'h'], ['O-1', '1'], [], ['O-2', '2']], 'B2'), {
        orderNumberColumn: 'B',
        invoiceNumberColumn: 'C',
      }),
    ).toEqual([
      { sheetRow: 2, orderNumber: 'h', invoiceNumber: 'h' },
      { sheetRow: 3, orderNumber: 'O-1', invoiceNumber: '1' },
      { sheetRow: 5, orderNumber: 'O-2', invoiceNumber: '2' },
    ]));

  it('다른 칸에만 값이 있는 행은 빈 값으로 남긴다(합계 줄)', () =>
    expect(
      readInvoiceSheetRows(
        sheetOf([
          ['h', 'h', 'h'],
          ['', '', '합계 3건'],
        ]),
        COLUMNS,
      ),
    ).toEqual([{ sheetRow: 2, orderNumber: '', invoiceNumber: '' }]));

  it('15자리까지는 원래 숫자, 16자리부터는 끝자리를 잃었으므로 지수 표기로 돌려 검증에서 막는다', () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ['h', 'h'],
      ['O-1', 123456789012345],
      ['O-2', 1234567890123450],
      ['O-3', 1234567890123450],
    ]);
    sheet.B4.z = '0';
    const rows = readInvoiceSheetRows(roundTrip(sheet), COLUMNS);
    expect(rows[0].invoiceNumber).toBe('123456789012345');
    expect(findInvoiceExcelErrors(rows, 'CJ')).toEqual([
      { row: 3, message: INVOICE_EXCEL_EXPONENT_MESSAGE },
      { row: 4, message: INVOICE_EXCEL_EXPONENT_MESSAGE },
    ]);
  });

  it('엑셀 오류 셀은 내부 코드(42)가 아니라 보이는 글자로 읽는다', () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ['h', 'h'],
      ['O-1', '1'],
    ]);
    sheet.B2 = { t: 'e', v: 42, w: '#N/A' };
    expect(readInvoiceSheetRows(roundTrip(sheet), COLUMNS)[0].invoiceNumber).toBe('#N/A');
  });

  it('범위만 백만 행인 시트도 값이 있는 행만 읽는다', () => {
    const sheet = sheetOf([
      ['h', 'h'],
      ['O-1', '1'],
    ]);
    sheet['!ref'] = 'A1:XFD1048576';
    expect(readInvoiceSheetRows(sheet, COLUMNS)).toHaveLength(1);
  }, 1000);
});

describe('readInvoiceExcelFile', () => {
  it('CSV의 긴 숫자와 앞자리 0도 적힌 그대로다', async () => {
    const file = new File(['주문번호,송장번호\nO-1,512345678901\nO-2,0123\n'], 'a.csv', { type: 'text/csv' });
    const result = await readInvoiceExcelFile(file, COLUMNS);
    expect(result.ok && result.rows.map((row) => row.invoiceNumber)).toEqual(['512345678901', '0123']);
  });

  it('CSV의 ="번호" 표기는 번호만 읽는다', async () => {
    const file = new File(['주문번호,송장번호\n="O-1",="012345678901"\n'], 'a.csv', { type: 'text/csv' });
    const result = await readInvoiceExcelFile(file, COLUMNS);
    expect(result.ok && result.rows).toEqual([{ sheetRow: 2, orderNumber: 'O-1', invoiceNumber: '012345678901' }]);
  });

  it('내용이 HTML 표인 .xls도 앞자리 0을 지킨다', async () => {
    const html =
      '<html><body><table><tr><td>주문번호</td><td>송장번호</td></tr><tr><td>O-1</td><td>012345678901</td></tr></table></body></html>';
    const result = await readInvoiceExcelFile(new File([html], 'a.xls'), COLUMNS);
    expect(result.ok && result.rows).toEqual([{ sheetRow: 2, orderNumber: 'O-1', invoiceNumber: '012345678901' }]);
  });

  it.each(['xlsx', 'xls'] as const)('%s 파일의 긴 숫자 셀은 원래 번호다', async (bookType) => {
    const book = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([
      ['h', 'h'],
      ['O-1', 512345678901],
    ]);
    XLSX.utils.book_append_sheet(book, sheet, 's');
    const file = new File([XLSX.write(book, { type: 'array', bookType })], `a.${bookType}`);
    const result = await readInvoiceExcelFile(file, COLUMNS);
    expect(result.ok && result.rows[0].invoiceNumber).toBe('512345678901');
  });
});
