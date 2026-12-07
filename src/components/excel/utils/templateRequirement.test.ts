import { describe, expect, it } from 'vitest';
import { describeTemplateRequirement } from './templateRequirement';

describe('describeTemplateRequirement', () => {
  it('필수 컬럼은 (필수)', () => {
    expect(describeTemplateRequirement({ key: 'a', name: '상품명', req: true })).toBe('(필수)');
  });

  it('조건부 필수 컬럼은 조건을 보여준다', () => {
    expect(
      describeTemplateRequirement({
        key: 'b',
        name: '원산지(기타)',
        req: false,
        requiredWhen: { header: '원산지', value: '기타' },
      }),
    ).toBe("(원산지 '기타' 선택 시 필수)");
  });

  it('코드별 필수 컬럼은 (선택)이 아니라 코드에 따라 필수로 보여준다', () => {
    expect(
      describeTemplateRequirement({
        key: 'c',
        name: '정보고시 2',
        req: false,
        requiredByCode: { header: '상품정보고시코드', labels: { 'PID-01': '색상' } },
      }),
    ).toBe('(상품정보고시코드 값에 따라 필수)');
  });

  it('그 밖에는 (선택)', () => {
    expect(describeTemplateRequirement({ key: 'd', name: '메모', req: false })).toBe('(선택)');
  });
});
