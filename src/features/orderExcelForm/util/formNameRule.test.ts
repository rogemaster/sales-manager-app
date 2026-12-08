import { describe, expect, it } from 'vitest';
import { findFormNameProblem } from './formNameRule';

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
