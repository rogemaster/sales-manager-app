import { describe, expect, it } from 'vitest';
import { ORDER_EXCEL_FORM_NAME_MAX_LENGTH } from '../constant/orderExcelForm.constant';
import { findFormNameLengthProblem, findFormNameProblem } from './formNameRule';

const none = { otherFormNames: [], accountMallNames: [] };

describe('findFormNameProblem', () => {
  it('rejects the default form name', () => expect(findFormNameProblem(' 기본양식 ', none)).toContain('기본양식'));

  it('rejects a name used by another form', () =>
    expect(findFormNameProblem('도매꾹', { ...none, otherFormNames: ['도매꾹 '] })).toBe(
      '이미 같은 이름의 엑셀폼이 있습니다.',
    ));

  it('compares case-insensitively', () =>
    expect(findFormNameProblem('ABC', { ...none, otherFormNames: ['abc'] })).not.toBeNull());

  it('rejects the name of a mall with a registered account', () =>
    expect(findFormNameProblem('쿠팡', { ...none, accountMallNames: ['쿠팡'] })).toBe(
      '쇼핑몰계정이 등록된 쇼핑몰(쿠팡)과 같은 이름은 사용할 수 없습니다.',
    ));

  it('allows a fixed mall name without a registered account', () =>
    expect(findFormNameProblem('쿠팡', none)).toBeNull());
});

describe('findFormNameLengthProblem', () => {
  it('상한 이하는 통과', () => expect(findFormNameLengthProblem('가'.repeat(80), 80)).toBeNull());

  it('상한을 넘으면 현재 글자 수와 함께 알린다(앞뒤 공백 제외)', () =>
    expect(findFormNameLengthProblem(` ${'가'.repeat(85)}  `, 80)).toBe(
      '폼 이름은 80자 이하로 입력해주세요. (현재 85자)',
    ));
});

describe('ORDER_EXCEL_FORM_NAME_MAX_LENGTH', () => {
  it('등록 폼 이름 상한은 80자(2026-12-22 사용자)', () => expect(ORDER_EXCEL_FORM_NAME_MAX_LENGTH).toBe(80));
});
