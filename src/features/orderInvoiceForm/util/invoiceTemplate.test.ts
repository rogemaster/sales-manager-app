import { describe, expect, it } from 'vitest';
import { readInvoiceExcelFile } from '@/features/order/util/invoiceExcelSheet';
import { buildInvoiceTemplateWorkbook, toInvoiceTemplateFileName } from './invoiceTemplate';

describe('buildInvoiceTemplateWorkbook', () => {
  it.each([
    { orderNumberColumn: 'A', invoiceNumberColumn: 'B' },
    { orderNumberColumn: 'F', invoiceNumberColumn: 'B' },
    { orderNumberColumn: 'B', invoiceNumberColumn: 'XFD' },
  ])('설정한 열 1행에만 제목을 넣는다 %o', (columns) => {
    const sheet = buildInvoiceTemplateWorkbook(columns).worksheets[0];
    const cells: Record<string, unknown> = {};
    sheet.eachRow((row) => row.eachCell((cell) => (cells[cell.address] = cell.value)));
    expect(cells).toEqual({
      [`${columns.orderNumberColumn}1`]: '주문번호',
      [`${columns.invoiceNumberColumn}1`]: '송장번호',
    });
  });

  it('번호 열은 텍스트 서식이다(긴 번호·앞자리 0 보존)', () => {
    const sheet = buildInvoiceTemplateWorkbook({ orderNumberColumn: 'B', invoiceNumberColumn: 'F' }).worksheets[0];
    expect([sheet.getColumn('B').numFmt, sheet.getColumn('F').numFmt]).toEqual(['@', '@']);
  });

  it('내려받은 양식을 채워 같은 폼으로 올리면 그대로 읽힌다', async () => {
    const columns = { orderNumberColumn: 'B', invoiceNumberColumn: 'F' };
    const workbook = buildInvoiceTemplateWorkbook(columns);
    workbook.worksheets[0].getCell('B2').value = 'O-1';
    workbook.worksheets[0].getCell('F2').value = '012345678901';
    const file = new File([await workbook.xlsx.writeBuffer()], 'a.xlsx');
    expect(await readInvoiceExcelFile(file, columns)).toEqual({
      ok: true,
      rows: [{ sheetRow: 2, orderNumber: 'O-1', invoiceNumber: '012345678901' }],
    });
  });
});

it('파일 이름의 금지 문자는 _로 바꾼다', () =>
  expect(toInvoiceTemplateFileName('한진/출고:1')).toBe('송장등록_한진_출고_1.xlsx'));
