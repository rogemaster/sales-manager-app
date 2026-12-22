import Exceljs from 'exceljs';
import { saveAs } from 'file-saver';
import { OrderExportSheet } from './orderExportSheet';

/**
 * 시트 내용을 xlsx로 내려받는다. 제목 줄 모양은 양식 다운로드(excelDownload)와 같다.
 * 서식은 전 열 텍스트다(2026-12-22 사용자) — 일반 서식이면 Excel이 '01234'를 1234로, 긴 주문번호를 지수 표기로 바꾼다.
 * 금액·수량·배송비는 값이 숫자라 텍스트 서식이어도 SUM이 된다(사용자 확인). 숫자 열을 따로 고르지 않으므로 제목이 겹쳐도 서식이 어긋날 일이 없다.
 */
export const writeOrderExportFile = async (sheet: OrderExportSheet, fileName: string): Promise<void> => {
  const workbook = new Exceljs.Workbook();
  const worksheet = workbook.addWorksheet('주문');

  // 서식을 먼저 걸고 값을 넣는다 — 값을 넣은 뒤 열 서식을 바꾸면 이미 들어간 셀에는 적용되지 않는다.
  sheet.headers.forEach((_, index) => {
    const column = worksheet.getColumn(index + 1);
    column.width = 15;
    column.numFmt = '@';
  });

  worksheet.addRow(sheet.headers);
  worksheet.getRow(1).eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF00' } };
    cell.font = { bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      right: { style: 'thin' },
      bottom: { style: 'thin' },
    };
  });
  worksheet.addRows(sheet.rows);

  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), fileName);
};
