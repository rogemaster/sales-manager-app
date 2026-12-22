import { describe, expect, it } from 'vitest';
import { defaultFormHeaders, defaultFormMappings } from './formMapping';
import { orderExcelFormWriteSchema } from './orderExcelFormSchema';

const valid = { name: '도매꾹', headers: defaultFormHeaders(), mappings: defaultFormMappings() };

describe('orderExcelFormWriteSchema', () => {
  it('accepts default headers and mappings', () =>
    expect(orderExcelFormWriteSchema.safeParse(valid).success).toBe(true));

  it('trims the name', () =>
    expect(orderExcelFormWriteSchema.parse({ ...valid, name: ' 도매꾹 ' }).name).toBe('도매꾹'));

  it('rejects unmapped required fields', () => {
    const result = orderExcelFormWriteSchema.safeParse({ ...valid, mappings: {} });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.map((i) => i.message).join()).toContain('필수 필드');
  });

  it('rejects the same field on two headers', () => {
    const result = orderExcelFormWriteSchema.safeParse({
      ...valid,
      headers: [...valid.headers, '받는분'],
      mappings: { ...valid.mappings, 받는분: 'payeeName' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects a mapping key that is not a header', () =>
    expect(
      orderExcelFormWriteSchema.safeParse({ ...valid, mappings: { ...valid.mappings, 없는제목: 'deliveryMessage' } })
        .success,
    ).toBe(false));

  it('rejects an unknown field key', () =>
    expect(
      orderExcelFormWriteSchema.safeParse({
        ...valid,
        headers: [...valid.headers, '기타'],
        mappings: { ...valid.mappings, 기타: 'ownerId' },
      }).success,
    ).toBe(false));

  it('rejects duplicate headers', () =>
    expect(orderExcelFormWriteSchema.safeParse({ ...valid, headers: [...valid.headers, ' 결제일'] }).success).toBe(
      false,
    ));

  it('rejects an empty name', () =>
    expect(orderExcelFormWriteSchema.safeParse({ ...valid, name: '  ' }).success).toBe(false));
});

describe('orderExcelFormWriteSchema 이름 길이', () => {
  it('폼 이름(쇼핑몰명)은 80자까지', () => {
    expect(orderExcelFormWriteSchema.safeParse({ ...valid, name: 'a'.repeat(80) }).success).toBe(true);
    const result = orderExcelFormWriteSchema.safeParse({ ...valid, name: 'a'.repeat(81) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('80자 이하로 입력해주세요.');
  });
});
