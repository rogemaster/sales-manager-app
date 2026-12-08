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
