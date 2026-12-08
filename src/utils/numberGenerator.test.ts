import { describe, expect, it } from 'vitest';
import { phoneNumberFormatter } from './numberGenerator';

describe('phoneNumberFormatter', () => {
  it('formats 11 digits', () => expect(phoneNumberFormatter('01012345678')).toBe('010-1234-5678'));
  it('formats 12-digit safe number 4-4-4', () => expect(phoneNumberFormatter('050312345678')).toBe('0503-1234-5678'));
  it('leaves a hyphenated number as is', () => expect(phoneNumberFormatter('0503-1234-5678')).toBe('0503-1234-5678'));
});
