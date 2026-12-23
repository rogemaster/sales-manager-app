/** 붙임표로 쓰이는 글자들 — 키보드 하이픈과, 문서·엑셀에서 복사할 때 섞이는 비슷한 글자. */
const SEPARATORS = /[\s\-\u2010-\u2015\u2212\uFF0D]/g;

/**
 * 송장번호 저장 형식 — 하이픈과 공백을 뺀다(2026-12-23 사용자). 읽기 쉽게 나눈 표시일 뿐이라 번호는 같다.
 * 엑셀 업로드·송장등록 화면·주문 상세가 이 함수 하나를 쓴다. 한 곳만 빠지면 같은 송장이 두 형식으로 저장된다.
 */
export const normalizeInvoiceNumber = (value: string): string => value.replace(SEPARATORS, '');
