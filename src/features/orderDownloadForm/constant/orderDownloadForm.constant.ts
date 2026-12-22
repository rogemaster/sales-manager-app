/** 기본양식을 가리키는 id. DB 행이 아니라 화면이 목록 맨 위에 붙이는 행이다. */
export const DEFAULT_DOWNLOAD_FORM_ID = 'DEFAULT';

/** 기본양식 이름. 사용자 다운로드 폼은 이 이름을 쓸 수 없다. */
export const DEFAULT_DOWNLOAD_FORM_NAME = '기본양식';

/** 한 번에 내려받는 주문 수 상한. 화면 확인 창과 export route가 같은 값을 쓴다(무료 인프라 — 처리 한도를 제품 정책으로). */
export const ORDER_EXPORT_MAX_ROWS = 1000;

export const ORDER_DOWNLOAD_FORM_NOT_FOUND_MESSAGE = '다운로드 폼을 찾을 수 없습니다.';

export const ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE = '이미 같은 이름의 다운로드 폼이 있습니다.';

/** 주문목록의 "폼 설정" 링크 — 주문 엑셀 관리 화면의 다운로드 폼 탭을 바로 연다. */
export const ORDER_DOWNLOAD_FORM_SETTINGS_HREF = '/order/create?tab=download';

/** 다운로드 폼 이름 길이 상한(2026-12-22 사용자: 80자). 스키마·모달 입력칸·복제 이름이 같은 값을 쓴다. */
export const DOWNLOAD_FORM_NAME_MAX_LENGTH = 80;
