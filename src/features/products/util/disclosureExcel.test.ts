import { describe, expect, it } from 'vitest';
import { PRODUCT_INFO_DISC_CATEGORY, PRODUCT_INFO_DISC_TYPES } from '@/features/products/constant/informationDisclosure.constants';
import {
  buildDisclosureGuideSheet,
  buildDisclosureTemplateColumns,
  DISCLOSURE_EXCEL_MAX_FIELDS,
  toInformationDisclosure,
} from './disclosureExcel';

const fieldHeaders = Array.from({ length: 14 }, (_, i) => `정보고시 ${i + 1}`);

describe('buildDisclosureTemplateColumns', () => {
  it('최대 칸 수는 14', () => {
    expect(DISCLOSURE_EXCEL_MAX_FIELDS).toBe(14);
  });

  it('코드(필수, 40개 id) + 정보고시 1~14', () => {
    const cols = buildDisclosureTemplateColumns();

    expect(cols.map((c) => c.name)).toEqual(['상품정보고시코드', ...fieldHeaders]);
    expect(cols[0]).toMatchObject({
      req: true,
      allowed: Object.values(PRODUCT_INFO_DISC_CATEGORY).map(({ id }) => id),
    });
    expect(cols.slice(1).every((c) => c.req === false && !c.numeric)).toBe(true);
  });

  it('정보고시 2는 의류(PID-01)에서 색상으로 필수, 휴대형 통신기기(PID-13)에서는 선택', () => {
    const col2 = buildDisclosureTemplateColumns()[2];

    expect(col2.requiredByCode?.header).toBe('상품정보고시코드');
    expect(col2.requiredByCode?.labels['PID-01']).toBe('색상');
    expect(col2.requiredByCode?.labels['PID-13']).toBeUndefined();
  });

  it('라벨은 앞뒤 공백을 지워 담는다', () => {
    expect(buildDisclosureTemplateColumns()[4].requiredByCode?.labels['PID-01']).toBe(
      '제조자, 수입품의 경우 수입자를 함께 표기',
    );
  });
});

describe('buildDisclosureGuideSheet', () => {
  it('헤더 행 + 종류 40행, 칸 표기는 "라벨 (필수)" 또는 "라벨"', () => {
    const sheet = buildDisclosureGuideSheet();

    expect(sheet.name).toBe('상품정보고시 안내');
    expect(sheet.rows[0]).toEqual(['코드', '종류', ...fieldHeaders]);
    expect(sheet.rows).toHaveLength(41);
    expect(sheet.rows[1].slice(0, 4)).toEqual(['PID-01', '의류', '제품 소재 (필수)', '색상 (필수)']);
  });

  it('선택 항목은 (필수) 표기 없이, 항목이 없는 칸은 빈 글자', () => {
    const mobile = buildDisclosureGuideSheet().rows.find((r) => r[0] === 'PID-13');

    expect(mobile?.[2]).toBe('품명 및 모델명');
    expect(mobile?.[15]).toBe('');
  });
});

const clothingRow = {
  상품정보고시코드: ' PID-01 ',
  '정보고시 1': ' 면 100% ',
  '정보고시 2': '블랙',
  '정보고시 9': '밀린 값',
};

describe('toInformationDisclosure', () => {
  it('코드로 종류를 찾아 key·id·name을 채우고, 그 종류 항목 수만큼만 읽는다', () => {
    const d = toInformationDisclosure(clothingRow);

    expect(d).toMatchObject({ key: 'clothing', id: 'PID-01', name: '의류' });
    expect(d.fields.material).toBe('면 100%');
    expect(d.fields.color).toBe('블랙');
    expect(Object.keys(d.fields)).toEqual(PRODUCT_INFO_DISC_TYPES.clothing.fields.map((f) => f.key));
    expect(d.fields.size).toBe('');
  });

  it('시트에서 숫자로 읽힌 값도 글자로 담는다', () => {
    expect(toInformationDisclosure({ 상품정보고시코드: 'PID-01', '정보고시 3': 95 }).fields.size).toBe('95');
  });

  it('모르는 코드면 빈 고시', () => {
    expect(toInformationDisclosure({ 상품정보고시코드: 'X' })).toEqual({ key: '', id: '', name: '', fields: {} });
  });
});
