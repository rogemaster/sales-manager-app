import { describe, expect, it } from 'vitest';
import { formatPhone, PHONE_REGEX } from './phone';

describe('PHONE_REGEX', () => {
  it.each(['010-1234-5678', '01012345678', '02-123-4567', '031-123-4567', '0503-1234-5678', '050312345678'])(
    'accepts %s',
    (value) => expect(PHONE_REGEX.test(value)).toBe(true),
  );

  it.each(['1234-5678', '010-12-5678', '05031-1234-5678'])('rejects %s', (value) =>
    expect(PHONE_REGEX.test(value)).toBe(false),
  );
});

describe('formatPhone', () => {
  it('formats 11 digits', () => expect(formatPhone('01012345678')).toBe('010-1234-5678'));
  it('formats 12-digit safe number 4-4-4', () => expect(formatPhone('050312345678')).toBe('0503-1234-5678'));
  it('keeps partial input', () => expect(formatPhone('0101')).toBe('010-1'));
});

describe('safe number prefix is limited to 050X', () => {
  it.each(['0101-234-5678', '0101-2345-6789'])('rejects %s', (value) => expect(PHONE_REGEX.test(value)).toBe(false));
  it('does not format 12 non-050 digits as 4-4-4', () => expect(formatPhone('010123456789')).toBe('010-1234-5678'));
});
