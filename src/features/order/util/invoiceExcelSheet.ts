import * as XLSX from 'xlsx';
import { ExcelReadFailure, failExcelRead, openFirstSheet } from '@/components/excel/utils/openFirstSheet';

/** 송장 엑셀의 한 행. sheetRow는 엑셀 시트 행 번호. */
export interface InvoiceExcelRow {
  sheetRow: number;
  orderNumber: string;
  invoiceNumber: string;
}

/** 읽을 열 문자('B') */
export interface InvoiceExcelColumns {
  orderNumberColumn: string;
  invoiceNumberColumn: string;
}

/** 1행은 제목으로 보고 읽지 않는다. 설정이 아니라 시스템 고정값이다(2026-12-23 사용자). */
export const INVOICE_EXCEL_FIRST_ROW = 2;

/** 16자리가 되는 첫 수 */
const EXCEL_EXACT_LIMIT = 1e15;

/**
 * 번호는 글자로 읽는다. "일반" 서식의 12자리 숫자는 보이는 글자가 '5.12346E+11'이라, 공용 readSheetRows처럼
 * 보이는 글자를 그대로 쓰면 틀린 송장번호가 조용히 저장된다.
 */
const cellText = (cell: XLSX.CellObject | undefined): string => {
  if (!cell) return '';
  // 오류 셀의 v는 내부 코드다('#N/A' → 42). 보이는 글자를 돌려주고 검증(findInvoiceExcelErrors)이 막는다.
  if (cell.t === 'e') return (cell.w ?? '#N/A').trim();
  if (cell.t !== 'n') {
    const text = String(cell.v ?? '').trim();
    // CSV 내보내기가 앞자리 0을 지키려고 쓰는 ="0123" 표기
    return /^="([^"]*)"$/.exec(text)?.[1].trim() ?? text;
  }
  const value = Number(cell.v);
  // 엑셀은 숫자를 15자리까지만 보존한다. 그보다 길면 끝자리가 이미 0으로 바뀌어 있어 지수 표기로 돌려 검증이 막게 한다.
  if (value >= EXCEL_EXACT_LIMIT) return value.toExponential(5).toUpperCase();
  const shown = XLSX.utils.format_cell(cell).trim();
  if (/^\d+$/.test(shown)) return shown; // '000…' 서식의 앞자리 0을 지킨다
  return Number.isInteger(value) ? String(value) : shown;
};

/**
 * 지정한 두 열을 2행부터 읽는다. 시트 전체가 빈 행은 건너뛰고, 다른 칸에만 값이 있는 행은 빈 값으로 남긴다(검증이 오류로 잡는다).
 * 시트 범위(!ref)를 돌지 않고 실제 셀만 본다 — 서식만 넓게 걸린 파일은 범위가 백만 행이라 브라우저가 멈춘다.
 */
export const readInvoiceSheetRows = (sheet: XLSX.WorkSheet, columns: InvoiceExcelColumns): InvoiceExcelRow[] => {
  const filledRows = new Set<number>();
  for (const address of Object.keys(sheet)) {
    if (address.startsWith('!')) continue;
    const sheetRow = XLSX.utils.decode_cell(address).r + 1;
    if (sheetRow >= INVOICE_EXCEL_FIRST_ROW && cellText(sheet[address]) !== '') filledRows.add(sheetRow);
  }

  return [...filledRows]
    .sort((a, b) => a - b)
    .map((sheetRow) => ({
      sheetRow,
      orderNumber: cellText(sheet[`${columns.orderNumberColumn}${sheetRow}`]),
      invoiceNumber: cellText(sheet[`${columns.invoiceNumberColumn}${sheetRow}`]),
    }));
};

export const readInvoiceExcelFile = async (
  file: File,
  columns: InvoiceExcelColumns,
): Promise<{ ok: true; rows: InvoiceExcelRow[] } | ExcelReadFailure> => {
  try {
    const opened = await openFirstSheet(file, { keepText: true });
    return opened.ok ? { ok: true, rows: readInvoiceSheetRows(opened.sheet, columns) } : opened;
  } catch (error) {
    console.error(error);
    return failExcelRead('PROCESSING_ERROR');
  }
};
