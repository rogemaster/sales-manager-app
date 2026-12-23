/** 기본양식을 가리키는 id. DB 행이 아니라 화면이 목록 맨 위에 붙이는 행이다. */
export const DEFAULT_INVOICE_FORM_ID = 'DEFAULT';

/** 기본양식 이름. 사용자 송장등록 폼은 이 이름을 쓸 수 없다. */
export const DEFAULT_INVOICE_FORM_NAME = '기본양식';

/** 기본양식의 열(2026-12-21 사용자). 택배사는 폼에 없으므로 업로드할 때 고른다. */
export const DEFAULT_INVOICE_FORM_COLUMNS = { orderNumberColumn: 'A', invoiceNumberColumn: 'B' } as const;

export const INVOICE_FORM_NAME_MAX_LENGTH = 80;

export const ORDER_INVOICE_FORM_NOT_FOUND_MESSAGE = '송장등록 폼을 찾을 수 없습니다.';

export const ORDER_INVOICE_FORM_NAME_TAKEN_MESSAGE = '이미 같은 이름의 송장등록 폼이 있습니다.';

/** 송장등록 화면의 "폼 설정" 링크 — 주문 엑셀 관리 화면의 송장등록 폼 탭을 바로 연다. */
export const ORDER_INVOICE_FORM_SETTINGS_HREF = '/order/create?tab=invoice';
