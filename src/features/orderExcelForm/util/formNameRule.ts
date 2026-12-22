import { DEFAULT_EXCEL_FORM_NAME } from '../constant/orderExcelForm.constant';

/** 폼 이름 비교 기준 — 앞뒤 공백·대소문자 무시. DB 유니크 인덱스(lower(name), 저장은 trim)와 같은 기준이다. */
export const toFormNameKey = (name: string): string => name.trim().toLowerCase();

export interface FormNameContext {
  /** 이 워크스페이스의 다른 엑셀폼 이름(수정 중인 폼 자신은 뺀다) */
  otherFormNames: string[];
  /** 이 워크스페이스에 쇼핑몰계정이 등록된 고정 몰의 이름 */
  accountMallNames: string[];
}

/**
 * 폼 이름(=쇼핑몰명) 금지 규칙. 생성과 이름 변경 때만 검사한다 — 폼을 먼저 만들고 나중에 같은 몰 계정을
 * 등록하는 것은 막지 않는다(2026-12-08 사용자 승인).
 * 계정이 등록된 몰은 수집 경로가 있으니 엑셀 경로와 섞이지 않게 막고, 계정이 없는 몰은 엑셀이 유일한 입구라 허용한다.
 */
export const findFormNameProblem = (
  name: string,
  { otherFormNames, accountMallNames }: FormNameContext,
): string | null => {
  const key = toFormNameKey(name);
  if (key === toFormNameKey(DEFAULT_EXCEL_FORM_NAME))
    return `'${DEFAULT_EXCEL_FORM_NAME}'은 사용할 수 없는 이름입니다.`;
  if (otherFormNames.some((other) => toFormNameKey(other) === key)) return '이미 같은 이름의 엑셀폼이 있습니다.';
  const mallName = accountMallNames.find((mall) => toFormNameKey(mall) === key);
  if (mallName) return `쇼핑몰계정이 등록된 쇼핑몰(${mallName})과 같은 이름은 사용할 수 없습니다.`;
  return null;
};

/**
 * 폼 이름 길이 검사 — 모달이 저장 직전에 부르고 알림으로 띄운다(복제 이름은 자르지 않고, 사용자가 알림을 보고 직접 고친다).
 * 등록 폼과 다운로드 폼이 각자의 상한으로 부른다. 서버 스키마도 같은 상한으로 한 번 더 막는다.
 */
export const findFormNameLengthProblem = (name: string, maxLength: number): string | null => {
  const length = name.trim().length;
  return length > maxLength ? `폼 이름은 ${maxLength}자 이하로 입력해주세요. (현재 ${length}자)` : null;
};
