import { describe, expect, it } from 'vitest';
import { orderDownloadFormListRequestSchema, orderDownloadFormWriteSchema } from './orderDownloadFormSchema';

describe('orderDownloadFormWriteSchema', () => {
  it('이름·제목을 trim하고 빈 제목은 빈 문자열로 둔다', () => {
    expect(
      orderDownloadFormWriteSchema.parse({ name: ' 택배 ', columns: [{ field: 'orderNumber', header: '  ' }] }),
    ).toEqual({ name: '택배', columns: [{ field: 'orderNumber', header: '' }] });
  });

  it('빈 이름은 실패', () => {
    expect(
      orderDownloadFormWriteSchema.safeParse({ name: '  ', columns: [{ field: 'orderNumber', header: '' }] }).success,
    ).toBe(false);
  });

  it('columns가 배열이 아니면 실패', () => {
    expect(orderDownloadFormWriteSchema.safeParse({ name: 'a', columns: 'x' }).success).toBe(false);
  });

  it('열 규칙 위반은 그 메시지로 실패', () => {
    const result = orderDownloadFormWriteSchema.safeParse({
      name: 'a',
      columns: [
        { field: 'payeeName', header: '' },
        { field: 'orderName', header: '수취인명' },
      ],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('엑셀 제목이 겹칩니다: 수취인명');
  });

  it('제목이 100자를 넘으면 실패', () => {
    expect(
      orderDownloadFormWriteSchema.safeParse({
        name: 'a',
        columns: [{ field: 'orderNumber', header: 'x'.repeat(101) }],
      }).success,
    ).toBe(false);
  });
});

describe('orderDownloadFormListRequestSchema', () => {
  it('isActive boolean만 받는다', () => {
    expect(orderDownloadFormListRequestSchema.safeParse({ isActive: true }).success).toBe(true);
    expect(orderDownloadFormListRequestSchema.safeParse({ isActive: 'true' }).success).toBe(false);
  });
});

describe('orderDownloadFormWriteSchema 이름 길이', () => {
  const columns = [{ field: 'orderNumber', header: '' }];
  it('폼 이름은 80자까지', () => {
    expect(orderDownloadFormWriteSchema.safeParse({ name: 'a'.repeat(80), columns }).success).toBe(true);
    const result = orderDownloadFormWriteSchema.safeParse({ name: 'a'.repeat(81), columns });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('80자 이하로 입력해주세요.');
  });
});
