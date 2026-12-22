/** 기본 양식의 쇼핑몰 코드. 모든 워크스페이스가 이 코드 하나를 쓴다 — 이름이 고정이라 따로 만들 이유가 없다. */
export const DEFAULT_EXCEL_MALL_CODE = 'XL_DEFAULT';

/** 기본 양식의 쇼핑몰명. 사용자 엑셀폼은 이 이름을 쓸 수 없다. */
export const DEFAULT_EXCEL_FORM_NAME = '기본양식';

/** 업로드 요청에서 기본 양식을 가리키는 formId. */
export const DEFAULT_EXCEL_FORM_ID = 'DEFAULT';

/** 주문 엑셀 1회 최대 건수. 업로드와 route가 같은 값을 쓴다(상품 대량등록과 같은 한도 — 서버리스 실행 시간). */
export const ORDER_EXCEL_MAX_ROWS = 50;

/** 엑셀폼 몰의 화면 표시 접미사. 폼에 저장되는 이름에는 붙이지 않는다. */
export const EXCEL_MALL_NAME_SUFFIX = ' (엑셀)';

export const ORDER_EXCEL_FORM_NOT_FOUND_MESSAGE = '엑셀폼을 찾을 수 없습니다.';

/** 엑셀폼 이름(=쇼핑몰명) 길이 상한(2026-12-22 사용자: 80자, 다운로드 폼과 같은 값). 스키마·모달 입력칸이 쓴다. */
export const ORDER_EXCEL_FORM_NAME_MAX_LENGTH = 80;
