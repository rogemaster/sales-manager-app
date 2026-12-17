import { describe, expect, it } from 'vitest';
import { decodeCsvBytes } from './csvText';

// '주문,A\n' — CP949(엑셀 "CSV(쉼표로 분리)" 기본 저장 형식)
const CP949_BYTES = Uint8Array.from([0xc1, 0xd6, 0xb9, 0xae, 0x2c, 0x41, 0x0a]);

describe('decodeCsvBytes', () => {
  it('UTF-8은 그대로 푼다', () => {
    expect(decodeCsvBytes(new TextEncoder().encode('주문,A\n'))).toBe('주문,A\n');
  });

  it('UTF-8 BOM은 떼어 낸다', () => {
    const bytes = Uint8Array.from([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('주문,A\n')]);
    expect(decodeCsvBytes(bytes)).toBe('주문,A\n');
  });

  it('UTF-8로 풀리지 않으면 CP949로 푼다', () => {
    expect(decodeCsvBytes(CP949_BYTES)).toBe('주문,A\n');
  });

  it('영문·숫자만 있으면 그대로다', () => {
    expect(decodeCsvBytes(new TextEncoder().encode('id,qty\n1,2\n'))).toBe('id,qty\n1,2\n');
  });
});
