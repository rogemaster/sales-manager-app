import Exceljs from 'exceljs';
import { saveAs } from 'file-saver';

interface InvoiceTemplateColumns {
  orderNumberColumn: string;
  invoiceNumberColumn: string;
}

/** 폼에 설정한 열 1행에 제목만 넣은 양식(2026-12-23 사용자). 데이터는 2행부터 적는다. */
export const buildInvoiceTemplateWorkbook = (columns: InvoiceTemplateColumns): Exceljs.Workbook => {
  const workbook = new Exceljs.Workbook();
  const worksheet = workbook.addWorksheet('송장');

  const titles = [
    [columns.orderNumberColumn, '주문번호'],
    [columns.invoiceNumberColumn, '송장번호'],
  ];
  for (const [letter, title] of titles) {
    const column = worksheet.getColumn(letter);
    column.width = 20;
    // 일반 서식이면 Excel이 긴 송장번호를 지수 표기로, '0123'을 123으로 바꾼다.
    column.numFmt = '@';

    const cell = worksheet.getCell(`${letter}1`);
    cell.value = title;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF00' } };
    cell.font = { bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      right: { style: 'thin' },
      bottom: { style: 'thin' },
    };
  }
  return workbook;
};

/** 폼 이름의 파일명 금지 문자는 _로 바꾼다. */
export const toInvoiceTemplateFileName = (formName: string): string =>
  `송장등록_${formName.replace(/[\\/:*?"<>|]/g, '_')}.xlsx`;

export const downloadInvoiceTemplate = async (formName: string, columns: InvoiceTemplateColumns): Promise<void> => {
  const buffer = await buildInvoiceTemplateWorkbook(columns).xlsx.writeBuffer();
  saveAs(new Blob([buffer]), toInvoiceTemplateFileName(formName));
};
