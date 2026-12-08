import { isExcelMallCode } from '@/shared/types/mallCode';
import { getShoppingMallName } from '@/utils/shoppingMallGenerator';
import { SHOPPING_MALL_OPTIONS } from '@/shared/constant/shoppingMall.constant';
import { FilterOption } from '@/types/common.type';
import {
  DEFAULT_EXCEL_FORM_NAME,
  DEFAULT_EXCEL_MALL_CODE,
  EXCEL_MALL_NAME_SUFFIX,
} from '../constant/orderExcelForm.constant';

/**
 * 쇼핑몰 코드 → 화면 표시명. 주문 화면의 몰 이름은 서버가 이 함수로 채워 내려준다(설계 방식 A) —
 * 화면마다 이름을 찾으면 한 곳만 빠져도 그 화면만 이름이 빈다.
 *
 * @param excelFormNames 이 워크스페이스 엑셀폼의 mallCode → 폼 이름(사용안함 포함)
 */
export const resolveMallName = (code: string, excelFormNames: ReadonlyMap<string, string>): string => {
  if (code === DEFAULT_EXCEL_MALL_CODE) return DEFAULT_EXCEL_FORM_NAME;
  if (isExcelMallCode(code)) {
    const name = excelFormNames.get(code);
    return name === undefined ? code : `${name}${EXCEL_MALL_NAME_SUFFIX}`;
  }
  return getShoppingMallName(code);
};

/** 주문 쇼핑몰 필터 선택지 — 고정 몰, 기본양식, 엑셀폼 몰(표시명 순서는 폼 이름 가나다순). */
export const toOrderMallOptions = (excelFormNames: ReadonlyMap<string, string>): FilterOption[] => [
  ...SHOPPING_MALL_OPTIONS,
  { id: DEFAULT_EXCEL_MALL_CODE, name: DEFAULT_EXCEL_FORM_NAME },
  ...[...excelFormNames.keys()]
    .map((code) => ({ id: code, name: resolveMallName(code, excelFormNames) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko')),
];
