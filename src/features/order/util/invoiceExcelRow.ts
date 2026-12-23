import { findInvoiceRowFieldErrors, InvoiceSaveRow, ORDER_INVOICE_DUPLICATE_ROW_MESSAGE } from './orderInvoiceWrite';
import { InvoiceExcelRow } from './invoiceExcelSheet';

export const INVOICE_EXCEL_ORDER_NUMBER_REQUIRED_MESSAGE = '주문번호가 비어 있습니다.';
export const INVOICE_EXCEL_EXPONENT_MESSAGE =
  '번호가 지수 표기(예: 5.12E+11)로 바뀌어 있습니다. 엑셀에서 칸 서식을 텍스트로 바꾸고 원래 번호를 다시 입력해주세요.';

export const INVOICE_EXCEL_ERROR_VALUE_MESSAGE =
  '엑셀 오류 값(예: #N/A)이 들어 있습니다. 엑셀에서 수식을 고치거나 번호를 직접 입력해주세요.';

/** 오류 한 줄. row는 엑셀 시트 행 번호. */
export interface SheetRowError {
  row: number;
  message: string;
}

/** 엑셀이 CSV로 저장하며 이미 잃은 번호. 원래 값을 되살릴 수 없어 저장하지 않고 막는다. */
const isExponent = (value: string): boolean => /^\d(\.\d+)?E\+\d+$/i.test(value);

/** 수식이 실패한 칸(#N/A, #REF! 등) */
const isErrorValue = (value: string): boolean =>
  /^#(N\/A|REF!|VALUE!|NAME\?|DIV\/0!|NULL!|NUM!|GETTING_DATA|SPILL!|CALC!)$/i.test(value);

const findBrokenNumberMessage = (value: string): string | null => {
  if (isExponent(value)) return INVOICE_EXCEL_EXPONENT_MESSAGE;
  return isErrorValue(value) ? INVOICE_EXCEL_ERROR_VALUE_MESSAGE : null;
};

/**
 * 서버에 보내기 전 검증. 한 행의 오류를 전부 모은다. 택배사·송장번호 규칙은 서버 판정(planInvoiceSave)과 같은 함수를 쓰고,
 * 주문 존재·상태는 서버만 안다.
 */
export const findInvoiceExcelErrors = (rows: InvoiceExcelRow[], deliveryCompany: string): SheetRowError[] => {
  const counts = new Map<string, number>();
  rows.forEach(({ orderNumber }) => counts.set(orderNumber, (counts.get(orderNumber) ?? 0) + 1));

  return rows.flatMap(({ sheetRow, orderNumber, invoiceNumber }) => {
    const messages: string[] = [];
    const brokenOrderNumber = findBrokenNumberMessage(orderNumber);
    const brokenInvoiceNumber = findBrokenNumberMessage(invoiceNumber);
    if (!orderNumber) messages.push(INVOICE_EXCEL_ORDER_NUMBER_REQUIRED_MESSAGE);
    else if (brokenOrderNumber) messages.push(brokenOrderNumber);
    else if ((counts.get(orderNumber) ?? 0) > 1) messages.push(ORDER_INVOICE_DUPLICATE_ROW_MESSAGE);

    if (brokenInvoiceNumber) messages.push(brokenInvoiceNumber);
    messages.push(...findInvoiceRowFieldErrors({ deliveryCompany, invoiceNumber }));
    return messages.map((message) => ({ row: sheetRow, message }));
  });
};

export const toInvoiceSaveRows = (rows: InvoiceExcelRow[], deliveryCompany: string): InvoiceSaveRow[] =>
  rows.map(({ orderNumber, invoiceNumber }) => ({ orderNumber, deliveryCompany, invoiceNumber }));

/** 서버 오류의 rowIndex(요청 배열 기준)를 시트 행 번호로 바꾼다. */
export const toSheetRowErrors = (
  rows: InvoiceExcelRow[],
  errors: { rowIndex: number; error: string }[],
): SheetRowError[] =>
  errors.map(({ rowIndex, error }) => ({ row: rows[rowIndex].sheetRow, message: error })).sort((a, b) => a.row - b.row);
