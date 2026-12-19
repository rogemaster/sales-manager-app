import { describe, expect, it } from 'vitest';
import { hasPgErrorCode } from './pgErrorCode';

describe('hasPgErrorCode', () => {
  it('오류 자신의 code를 본다', () => {
    expect(hasPgErrorCode({ code: '22012' }, '22012')).toBe(true);
  });

  it('drizzle이 감싼 cause 사슬을 따라간다', () => {
    expect(hasPgErrorCode(new Error('wrapped', { cause: { code: '22012' } }), '22012')).toBe(true);
  });

  it('다른 코드·코드 없는 값은 false', () => {
    expect(hasPgErrorCode({ code: '23505' }, '22012')).toBe(false);
    expect(hasPgErrorCode(new Error('x'), '22012')).toBe(false);
    expect(hasPgErrorCode(null, '22012')).toBe(false);
  });
});
