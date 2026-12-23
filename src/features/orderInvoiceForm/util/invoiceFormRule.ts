import { findFormNameLengthProblem, toFormNameKey } from '@/features/orderExcelForm/util/formNameRule';
import {
  DEFAULT_INVOICE_FORM_NAME,
  INVOICE_FORM_NAME_MAX_LENGTH,
  ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE,
} from '../constant/orderInvoiceForm.constant';

/** 엑셀의 마지막 열 */
const LAST_COLUMN = 'XFD';

/** 열 문자를 대문자로 맞춘다. 엑셀에 없는 열이면 null. */
export const normalizeColumnLetter = (input: string): string | null => {
  const letter = input.trim().toUpperCase();
  if (!/^[A-Z]{1,3}$/.test(letter)) return null;
  return letter.length === LAST_COLUMN.length && letter > LAST_COLUMN ? null : letter;
};

/** 송장등록 폼의 열 규칙. 모달과 route(쓰기 스키마)가 이 함수 하나를 쓴다. */
export const findInvoiceColumnsProblem = (columns: {
  orderNumberColumn: string;
  invoiceNumberColumn: string;
}): string | null => {
  const orderNumberColumn = normalizeColumnLetter(columns.orderNumberColumn);
  const invoiceNumberColumn = normalizeColumnLetter(columns.invoiceNumberColumn);
  if (!orderNumberColumn) return `주문번호 열을 A~${LAST_COLUMN} 사이의 열 문자로 입력해주세요.`;
  if (!invoiceNumberColumn) return `송장번호 열을 A~${LAST_COLUMN} 사이의 열 문자로 입력해주세요.`;
  if (orderNumberColumn === invoiceNumberColumn) return '주문번호와 송장번호는 서로 다른 열이어야 합니다.';
  return null;
};

/** 비교 기준은 다른 두 폼과 같다(앞뒤 공백·대소문자 무시, DB 유니크 인덱스 lower(name)). */
export const findInvoiceFormNameProblem = (name: string, otherFormNames: readonly string[]): string | null => {
  const key = toFormNameKey(name);
  if (key === toFormNameKey(DEFAULT_INVOICE_FORM_NAME))
    return `'${DEFAULT_INVOICE_FORM_NAME}'은 사용할 수 없는 이름입니다.`;
  if (otherFormNames.some((other) => toFormNameKey(other) === key)) return ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE;
  return null;
};

export const findInvoiceFormNameLengthProblem = (name: string): string | null =>
  findFormNameLengthProblem(name, INVOICE_FORM_NAME_MAX_LENGTH);

/** 복제 폼의 초기 이름. 상한을 넘어도 자르지 않는다 — 저장할 때 알림을 보고 사용자가 고친다(다운로드 폼과 같음). */
export const toInvoiceFormCopyName = (name: string): string => `${name} (복사)`;
