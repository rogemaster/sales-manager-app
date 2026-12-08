import { OrderExcelFieldKey } from '../constant/orderExcelField.constant';
import { OrderExcelMappings } from '../types/orderExcelForm.types';

/** 엑셀 제목 비교 기준. 앞뒤 공백은 사용자가 의도한 차이가 아니다 — 폼 파일과 업로드 파일 양쪽에 같은 규칙을 쓴다. */
export const normalizeHeader = (value: unknown): string => String(value ?? '').trim();

/**
 * 폼 파일 첫 행 → 제목 목록. 빈 칸은 뺀다.
 * 같은 제목이 둘이면 거부한다 — 업로드는 열 위치가 아니라 제목으로 칸을 찾으므로 어느 칸인지 정할 수 없다.
 */
export const extractFormHeaders = (
  firstRow: unknown[],
): { ok: true; headers: string[] } | { ok: false; error: string } => {
  const headers = firstRow.map(normalizeHeader).filter((header) => header !== '');
  if (headers.length === 0) return { ok: false, error: '첫 행에 제목이 없습니다.' };

  const seen = new Set<string>();
  for (const header of headers) {
    if (seen.has(header)) return { ok: false, error: `같은 제목이 두 번 이상 있습니다: ${header}` };
    seen.add(header);
  }
  return { ok: true, headers };
};

/** 매칭해 둔 제목 중 업로드 파일에 없는 것. 열 순서와 매칭하지 않은 제목은 보지 않는다. */
export const findMissingHeaders = (mappings: OrderExcelMappings, fileHeaders: string[]): string[] => {
  const present = new Set(fileHeaders.map(normalizeHeader));
  return Object.keys(mappings).filter((header) => !present.has(header));
};

/** 시트 행 → 매칭된 주문 필드 값. 매칭하지 않은 칸(과 시트 행 번호 같은 내부 키)은 버린다. */
export const mapSheetRow = (
  row: Record<string, unknown>,
  mappings: OrderExcelMappings,
): Partial<Record<OrderExcelFieldKey, unknown>> => {
  const mapped: Partial<Record<OrderExcelFieldKey, unknown>> = {};
  for (const [key, value] of Object.entries(row)) {
    const field = mappings[normalizeHeader(key)];
    if (field) mapped[field] = value;
  }
  return mapped;
};

/** 0부터의 열 위치 → 엑셀 열 문자(A, …, Z, AA, …). 매칭 모달이 제목 앞에 붙인다. */
export const toColumnLetter = (index: number): string => {
  let letter = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letter = String.fromCharCode(65 + ((n - 1) % 26)) + letter;
  }
  return letter;
};
