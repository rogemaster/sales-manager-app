import { describe, expect, it } from 'vitest';
import { ORDER_EXPORT_TOO_MANY_MESSAGE } from '@/features/order/util/orderExportRequest';
import { describeExportTarget, toExportFileName } from './exportTarget';

describe('describeExportTarget', () => {
  it('선택이 있으면 선택 건수로 확인', () => {
    expect(describeExportTarget(3, 120, '택배사용')).toEqual({
      kind: 'confirm',
      useSelection: true,
      message: "선택한 3건을 '택배사용'(으)로 다운로드합니다.",
    });
  });

  it('선택이 없으면 검색 결과 전체', () => {
    expect(describeExportTarget(0, 120, '기본양식')).toEqual({
      kind: 'confirm',
      useSelection: false,
      message: "검색 결과 120건 전체를 '기본양식'(으)로 다운로드합니다.",
    });
  });

  it('선택 0건·결과 0건이면 none', () => {
    expect(describeExportTarget(0, 0, '기본양식')).toEqual({
      kind: 'none',
      useSelection: false,
      message: '다운로드할 주문이 없습니다.',
    });
  });

  it('1,000건 초과면 tooMany, 1,000건은 confirm', () => {
    expect(describeExportTarget(0, 1001, 'x')).toMatchObject({
      kind: 'tooMany',
      message: ORDER_EXPORT_TOO_MANY_MESSAGE,
    });
    expect(describeExportTarget(0, 1000, 'x').kind).toBe('confirm');
    expect(describeExportTarget(1001, 0, 'x').kind).toBe('tooMany');
  });

  it('선택 없이 목록 건수를 아직 모르면(불러오는 중·조회 실패) 없다고 하지 않고 loading', () => {
    expect(describeExportTarget(0, undefined, '기본양식')).toEqual({
      kind: 'loading',
      useSelection: false,
      message: '주문 목록을 불러오는 중입니다. 잠시 후 다시 시도해주세요.',
    });
  });

  it('선택이 있으면 목록 건수를 몰라도 선택으로 확인', () => {
    expect(describeExportTarget(2, undefined, '기본양식')).toMatchObject({ kind: 'confirm', useSelection: true });
  });

  it('건수는 천 단위 구분', () => {
    expect(describeExportTarget(0, 1000, '기본양식').message).toBe(
      "검색 결과 1,000건 전체를 '기본양식'(으)로 다운로드합니다.",
    );
  });
});

describe('toExportFileName', () => {
  it('KST 시각, 금지 문자는 _', () => {
    expect(toExportFileName('택배/CJ:1', new Date('2026-12-22T00:05:00Z'))).toBe('주문_택배_CJ_1_20261222_0905.xlsx');
  });

  it('KST 자정을 넘긴 UTC 전날 시각도 KST 날짜로', () => {
    expect(toExportFileName('기본양식', new Date('2026-12-21T15:30:00Z'))).toBe('주문_기본양식_20261222_0030.xlsx');
  });
});
