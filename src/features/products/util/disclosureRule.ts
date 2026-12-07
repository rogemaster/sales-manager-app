import { PRODUCT_INFO_DISC_TYPES } from '@/features/products/constant/informationDisclosure.constants';
import { InformationDisclosure, ProductInformationDisclosure } from '@/features/products/types/product.types';

/**
 * 고시 항목의 "값 없음". 공백만 있는 것도 빈 값이다 — 화면 폼과 서버가 같은 기준을 쓴다.
 * 숫자는 0이라도 값이다(fields는 string | number | null).
 */
export const isBlankDisclosureValue = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/** 엑셀에 적는 고시 코드(PID-xx)로 종류를 찾는다. 앞뒤 공백은 무시하고 대소문자는 구분한다. */
export const findDisclosureTypeById = (id: string): { key: string; type: InformationDisclosure } | undefined => {
  const target = id.trim();
  const entry = Object.entries(PRODUCT_INFO_DISC_TYPES).find(([, type]) => type.id === target);
  return entry ? { key: entry[0], type: entry[1] } : undefined;
};

/**
 * 종류를 바꿀 때 폼에 넣을 새 종류의 빈 값. 모든 항목을 빈 문자열로 채운다.
 * 수정 화면에서 값이 undefined인 칸이 새로 마운트되면 react-hook-form이 처음 불러온 값(_defaultValues)으로
 * 되살리므로, 비워 두지 않고 빈 문자열을 넣어야 의류→화장품→의류로 돌아와도 빈 칸이 된다.
 */
export const emptyDisclosureFields = (typeKey: string): Record<string, string> => {
  const type = Object.hasOwn(PRODUCT_INFO_DISC_TYPES, typeKey) ? PRODUCT_INFO_DISC_TYPES[typeKey] : undefined;
  return Object.fromEntries((type?.fields ?? []).map((field) => [field.key, '']));
};

// productWriteSchema.ts의 hasFinalConsonant와 같은 규칙이다. 그쪽이 이 모듈을 import하므로 순환을 피해 따로 둔다.
const subject = (label: string) => {
  const last = label.charCodeAt(label.length - 1);
  const hasFinal = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return `'${label}'${hasFinal ? '이' : '가'}`;
};

/**
 * 고시 하나의 첫 위반을 한글 메시지로 돌려준다. 없으면 null.
 *
 * 종류에 없는 항목 키는 거부하지도 지우지도 않는다 — 기존 상품에 남은 값이 있으면
 * 화면에서 보이지 않는 칸 때문에 수정 저장이 막힌다(스펙 2026-12-07 §7).
 */
export const findInformationDisclosureViolation = (disclosure: ProductInformationDisclosure): string | null => {
  // hasOwn: 'toString' 같은 프로토타입 키가 종류로 통과하지 않게 한다.
  const type = Object.hasOwn(PRODUCT_INFO_DISC_TYPES, disclosure.key)
    ? PRODUCT_INFO_DISC_TYPES[disclosure.key]
    : undefined;
  if (!type) {
    return `상품정보고시 종류에 사용할 수 없는 값입니다: '${disclosure.key}'`;
  }

  // key와 id·name 중 어느 쪽을 믿을지 모호하므로 보정하지 않고 거부한다.
  if (disclosure.id !== type.id || disclosure.name !== type.name) {
    return '상품정보고시 종류 정보가 일치하지 않습니다';
  }

  const missing = type.fields.find((field) => field.required && isBlankDisclosureValue(disclosure.fields[field.key]));
  // 상수 라벨에 끝 공백이 섞인 것이 있다('제조자, … 표기 ').
  return missing ? `상품정보고시 ${subject(missing.label.trim())} 없습니다` : null;
};
