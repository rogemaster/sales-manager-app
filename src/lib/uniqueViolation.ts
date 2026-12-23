// db를 import하지 않는다 — 테스트에 DATABASE_URL이 필요 없게. schema.ts가 아래 상수로 인덱스를 만들어 이름이 어긋날 수 없다.

/** 엑셀폼 이름 유니크(워크스페이스 + lower(name)). */
export const ORDER_EXCEL_FORM_NAME_UNIQUE_INDEX = 'order_excel_forms_owner_name_unique';

/** 주문 다운로드 폼 이름 유니크(워크스페이스 + lower(name)). */
export const ORDER_DOWNLOAD_FORM_NAME_UNIQUE_INDEX = 'order_download_forms_owner_name_unique';

/** 송장등록 폼 이름 유니크(워크스페이스 + lower(name)). */
export const ORDER_INVOICE_FORM_NAME_UNIQUE_INDEX = 'order_invoice_forms_owner_name_unique';

/** 주문 중복 판정 키(워크스페이스 + 몰 + 쇼핑몰주문번호, 빈 번호 제외). */
export const ORDER_SHOP_ORDER_UNIQUE_INDEX = 'orders_owner_mall_shop_order_unique';

const MAX_CAUSE_DEPTH = 5;

/**
 * 앱 검사를 통과한 뒤 동시 저장으로 그 유니크 인덱스에 걸린 경우. 500이 아니라 400으로 답하기 위해 가려낸다.
 * drizzle은 드라이버 오류를 `cause`로 감싸 던지므로 사슬을 따라간다(customerCodeUniqueViolation.ts와 같은 방식).
 */
export const isUniqueViolation = (error: unknown, constraintName: string): boolean => {
  let current: unknown = error;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth++) {
    if (typeof current !== 'object' || current === null) return false;
    const { code, constraint, cause } = current as { code?: unknown; constraint?: unknown; cause?: unknown };
    if (code === '23505' && constraint === constraintName) return true;
    current = cause;
  }
  return false;
};
