import { describe, expect, it } from 'vitest';
import { readOrderExcelFile } from './readOrderExcelFile';

const csvFile = (text: string) => new File([text], 'orders.csv', { type: 'text/csv' });

describe('readOrderExcelFile — csv', () => {
  it('keeps payment date text as typed (no local-time serial conversion)', async () => {
    const result = await readOrderExcelFile(csvFile('결제일,주문번호\n2026-12-08 14:30,A-1\n2026-12-08,A-2\n'), [
      '결제일',
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rows.map((row) => row['결제일'])).toEqual(['2026-12-08 14:30', '2026-12-08']);
  });
});

describe('readOrderExcelFile — csv with BOM', () => {
  it('reads korean headers and keeps date text', async () => {
    const result = await readOrderExcelFile(csvFile('\uFEFF결제일,주문번호\n2026-12-08 14:30,A-1\n'), ['결제일']);
    expect(result.ok && result.headers).toEqual(['결제일', '주문번호']);
    expect(result.ok && result.rows[0]['결제일']).toBe('2026-12-08 14:30');
  });
});

describe('readOrderExcelFile — csv saved as CP949', () => {
  it('reads korean headers (엑셀 "CSV(쉼표로 분리)" 기본 저장 형식)', async () => {
    // '주문번호,수량\nA-1,2\n' in CP949
    const bytes = Uint8Array.from([
      0xc1, 0xd6, 0xb9, 0xae, 0xb9, 0xf8, 0xc8, 0xa3, 0x2c, 0xbc, 0xf6, 0xb7, 0xae, 0x0a, 0x41, 0x2d, 0x31, 0x2c, 0x32,
      0x0a,
    ]);
    const result = await readOrderExcelFile(new File([bytes], 'orders.csv', { type: 'text/csv' }), []);
    expect(result.ok && result.headers).toEqual(['주문번호', '수량']);
    expect(result.ok && result.rows[0]['주문번호']).toBe('A-1');
  });
});
