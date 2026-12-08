import { ORDER_EXCEL_FIELDS, OrderExcelFieldKey } from '../constant/orderExcelField.constant';
import { OrderExcelMappings } from '../types/orderExcelForm.types';

/** 매칭되지 않은 필수 필드의 라벨(필드 표 순서). 하나라도 있으면 폼을 저장할 수 없다. */
export const findUnmappedRequiredFields = (mappings: OrderExcelMappings): string[] => {
  const mapped = new Set(Object.values(mappings));
  return ORDER_EXCEL_FIELDS.filter(({ key, required }) => required && !mapped.has(key)).map(({ label }) => label);
};

/** 이 필드를 이미 고른 다른 제목. 같은 필드를 두 제목에 고를 수 없다(고르면 alert 후 원래 값 유지 — 사용자). */
export const findHeaderUsingField = (
  mappings: OrderExcelMappings,
  field: OrderExcelFieldKey,
  exceptHeader: string,
): string | null =>
  Object.entries(mappings).find(([header, value]) => value === field && header !== exceptHeader)?.[0] ?? null;

/** 폼 파일을 다시 올렸을 때 — 남아 있는 제목의 매칭은 유지하고 사라진 제목의 매칭은 지운다. */
export const mergeMappingsForNewHeaders = (old: OrderExcelMappings, newHeaders: string[]): OrderExcelMappings =>
  Object.fromEntries(newHeaders.filter((header) => header in old).map((header) => [header, old[header]]));

/** 기본 양식의 제목 = 주문 필드 라벨 전체(필드 표 순서). */
export const defaultFormHeaders = (): string[] => ORDER_EXCEL_FIELDS.map(({ label }) => label);

/** 기본 양식의 매칭 = 라벨 ↔ 필드 1:1. 기본 양식을 복제하면 이 매칭으로 시작한다. */
export const defaultFormMappings = (): OrderExcelMappings =>
  Object.fromEntries(ORDER_EXCEL_FIELDS.map(({ key, label }) => [label, key]));
