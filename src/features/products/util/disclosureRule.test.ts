import { describe, expect, it } from 'vitest';
import { PRODUCT_INFO_DISC_TYPES } from '@/features/products/constant/informationDisclosure.constants';
import {
  emptyDisclosureFields,
  findDisclosureTypeById,
  findInformationDisclosureViolation,
  isBlankDisclosureValue,
} from './disclosureRule';

const clothingFields = Object.fromEntries(PRODUCT_INFO_DISC_TYPES.clothing.fields.map((f) => [f.key, '값']));
const clothing = { key: 'clothing', id: 'PID-01', name: '의류', fields: clothingFields };

describe('isBlankDisclosureValue', () => {
  it('공백만·빈 문자열·null·undefined는 빈 값, 0과 글자는 값', () => {
    expect([undefined, null, '', '   '].map(isBlankDisclosureValue)).toEqual([true, true, true, true]);
    expect([0, '0', 'a'].map(isBlankDisclosureValue)).toEqual([false, false, false]);
  });
});

describe('findDisclosureTypeById', () => {
  it('앞뒤 공백을 무시하고 key를 함께 돌려준다', () => {
    expect(findDisclosureTypeById(' PID-01 ')?.key).toBe('clothing');
  });

  it('대소문자가 다르면 찾지 않는다', () => {
    expect(findDisclosureTypeById('pid-01')).toBeUndefined();
  });
});

describe('findInformationDisclosureViolation', () => {
  it('필수 항목이 모두 있으면 null', () => {
    expect(findInformationDisclosureViolation(clothing)).toBeNull();
  });

  it('종류에 없는 키가 섞여 있어도 null', () => {
    expect(findInformationDisclosureViolation({ ...clothing, fields: { ...clothingFields, stale: 'x' } })).toBeNull();
  });

  it('숫자 0은 값으로 본다', () => {
    expect(findInformationDisclosureViolation({ ...clothing, fields: { ...clothingFields, size: 0 } })).toBeNull();
  });

  it('없는 종류면 거부', () => {
    expect(findInformationDisclosureViolation({ ...clothing, key: '' })).toBe(
      "상품정보고시 종류에 사용할 수 없는 값입니다: ''",
    );
  });

  it('id·name이 종류와 다르면 거부', () => {
    expect(findInformationDisclosureViolation({ ...clothing, id: 'PID-02' })).toBe(
      '상품정보고시 종류 정보가 일치하지 않습니다',
    );
    expect(findInformationDisclosureViolation({ ...clothing, name: '가방' })).toBe(
      '상품정보고시 종류 정보가 일치하지 않습니다',
    );
  });

  it('필수 항목이 공백뿐이면 항목명으로 거부', () => {
    expect(findInformationDisclosureViolation({ ...clothing, fields: { ...clothingFields, color: '  ' } })).toBe(
      "상품정보고시 '색상'이 없습니다",
    );
  });

  it('라벨 끝 공백은 메시지에 싣지 않는다', () => {
    expect(findInformationDisclosureViolation({ ...clothing, fields: { ...clothingFields, manufacturer: '' } })).toBe(
      "상품정보고시 '제조자, 수입품의 경우 수입자를 함께 표기'가 없습니다",
    );
  });

  it('선택 항목은 비어도 통과 (휴대형 통신기기)', () => {
    const t = PRODUCT_INFO_DISC_TYPES.mobileCommunication;
    const fields = Object.fromEntries(t.fields.map((f) => [f.key, f.required ? '값' : '']));
    expect(
      findInformationDisclosureViolation({ key: 'mobileCommunication', id: t.id, name: t.name, fields }),
    ).toBeNull();
  });
});

describe('emptyDisclosureFields', () => {
  // 수정 화면에서 값이 undefined인 칸이 새로 마운트되면 react-hook-form이 처음 불러온 값으로 되살린다.
  // 새 종류의 모든 칸을 빈 문자열로 채워 두어야 종류를 바꿨다 돌아와도 빈 칸이 된다.
  it('그 종류의 모든 항목 key를 빈 문자열로 채운다', () => {
    expect(emptyDisclosureFields('clothing')).toEqual(
      Object.fromEntries(PRODUCT_INFO_DISC_TYPES.clothing.fields.map((f) => [f.key, ''])),
    );
  });

  it('모르는 종류면 빈 객체', () => {
    expect(emptyDisclosureFields('toString')).toEqual({});
  });
});
