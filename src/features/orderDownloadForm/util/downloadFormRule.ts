import { findFormNameLengthProblem, toFormNameKey } from '@/features/orderExcelForm/util/formNameRule';
import { getOrderDownloadField } from '../constant/orderDownloadField.constant';
import {
  DEFAULT_DOWNLOAD_FORM_NAME,
  DOWNLOAD_FORM_NAME_MAX_LENGTH,
  ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE,
} from '../constant/orderDownloadForm.constant';

/**
 * 다운로드 폼의 열 규칙. 모달과 route(쓰기 스키마)가 이 함수 하나를 쓴다.
 * 제목 중복은 "최종 제목"(비우면 항목 label)으로 본다 — 한 열은 비워 '수취인명'이 되고 다른 열이 '수취인명'을
 * 직접 적으면, 파일에 같은 제목이 둘 생겨 제목으로 칸을 찾는 프로그램이 엉뚱한 칸을 읽는다.
 */
export const findDownloadColumnsProblem = (columns: readonly { field: string; header: string }[]): string | null => {
  if (columns.length === 0) return '다운로드할 항목을 하나 이상 고르세요.';

  const fields = new Set<string>();
  const headers = new Set<string>();
  for (const { field, header } of columns) {
    const definition = getOrderDownloadField(field);
    if (!definition) return `알 수 없는 항목입니다: ${field}`;
    if (fields.has(field)) return '같은 항목을 두 번 넣을 수 없습니다.';
    fields.add(field);

    const finalHeader = header.trim() || definition.label;
    if (headers.has(finalHeader)) return `엑셀 제목이 겹칩니다: ${finalHeader}`;
    headers.add(finalHeader);
  }
  return null;
};

/**
 * 다운로드 폼 이름 규칙. 등록 폼(=사용자 정의 쇼핑몰)과 달리 쇼핑몰 이름 규칙은 없다 — 다운로드 폼은 쇼핑몰이 아니다.
 * 비교 기준은 등록 폼과 같다(앞뒤 공백·대소문자 무시, DB 유니크 인덱스 lower(name)).
 */
export const findDownloadFormNameProblem = (name: string, otherFormNames: readonly string[]): string | null => {
  const key = toFormNameKey(name);
  if (key === toFormNameKey(DEFAULT_DOWNLOAD_FORM_NAME))
    return `'${DEFAULT_DOWNLOAD_FORM_NAME}'은 사용할 수 없는 이름입니다.`;
  if (otherFormNames.some((other) => toFormNameKey(other) === key)) return ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE;
  return null;
};

/**
 * 복제 폼의 초기 이름. 상한을 넘어도 자르지 않는다 — 저장할 때 길이 알림을 보고 사용자가 직접 고친다
 * (2026-12-22 사용자: 자동으로 잘린 이름은 사용자가 고른 이름이 아니다).
 */
export const toDownloadFormCopyName = (name: string): string => `${name} (복사)`;

/** 폼 이름 길이 검사. 모달이 저장 직전에 부르고 알림으로 띄운다 — 서버 스키마도 같은 상한으로 한 번 더 막는다. */
export const findDownloadFormNameLengthProblem = (name: string): string | null =>
  findFormNameLengthProblem(name, DOWNLOAD_FORM_NAME_MAX_LENGTH);
