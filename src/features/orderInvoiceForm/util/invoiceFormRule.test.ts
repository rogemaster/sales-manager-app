import { describe, expect, it } from 'vitest';
import { ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE } from '../constant/orderInvoiceForm.constant';
import {
  findInvoiceColumnsProblem,
  findInvoiceFormNameLengthProblem,
  findInvoiceFormNameProblem,
  normalizeColumnLetter,
  toInvoiceFormCopyName,
} from './invoiceFormRule';

describe('normalizeColumnLetter', () => {
  it.each([
    ['b', 'B'],
    [' F ', 'F'],
    ['aa', 'AA'],
    ['XFD', 'XFD'],
    ['XFE', null],
    ['AAAA', null],
    ['', null],
    ['1', null],
    ['B2', null],
    ['가', null],
  ])('%s → %s', (input, expected) => expect(normalizeColumnLetter(input)).toBe(expected));
});

describe('findInvoiceColumnsProblem', () => {
  it.each([
    [{ orderNumberColumn: 'B', invoiceNumberColumn: 'F' }, null],
    [{ orderNumberColumn: '', invoiceNumberColumn: 'F' }, '주문번호 열을 A~XFD 사이의 열 문자로 입력해주세요.'],
    [{ orderNumberColumn: 'B', invoiceNumberColumn: '6' }, '송장번호 열을 A~XFD 사이의 열 문자로 입력해주세요.'],
    [{ orderNumberColumn: 'b', invoiceNumberColumn: 'B ' }, '주문번호와 송장번호는 서로 다른 열이어야 합니다.'],
  ])('%o', (columns, expected) => expect(findInvoiceColumnsProblem(columns)).toBe(expected));
});

describe('이름 규칙', () => {
  it('기본양식 금지', () =>
    expect(findInvoiceFormNameProblem(' 기본양식 ', [])).toBe("'기본양식'은 사용할 수 없는 이름입니다."));
  it('대소문자 무시 중복 금지', () =>
    expect(findInvoiceFormNameProblem('CJ', ['cj'])).toBe(ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE));
  it('겹치지 않으면 null', () => expect(findInvoiceFormNameProblem('한진', ['CJ'])).toBeNull());
  it('80자를 넘으면 현재 글자 수와 함께 알린다', () => {
    expect(findInvoiceFormNameLengthProblem('가'.repeat(80))).toBeNull();
    expect(findInvoiceFormNameLengthProblem('가'.repeat(85))).toBe('폼 이름은 80자 이하로 입력해주세요. (현재 85자)');
  });
  it('복제 이름은 자르지 않는다', () =>
    expect(toInvoiceFormCopyName('가'.repeat(80))).toBe(`${'가'.repeat(80)} (복사)`));
});
