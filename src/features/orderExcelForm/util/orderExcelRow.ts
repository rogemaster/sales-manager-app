import { DELIVERY_TYPE_OPTION, DeliveryTypeId } from '@/shared/constant/delivery.constant';
import { PHONE_REGEX } from '@/shared/utils/phone';
import { maxLengthMessage, TEXT_LIMITS } from '@/shared/utils/textLimit';
import { ORDER_EXCEL_FIELDS, OrderExcelField, OrderExcelFieldKey } from '../constant/orderExcelField.constant';

/**
 * 주문 엑셀 한 행 검증·변환. 업로드 화면과 bulk route가 이 함수 하나를 쓴다 — 규칙이 두 벌이면 한쪽만 바뀌어
 * 화면은 통과시키고 서버는 거절하는(또는 그 반대) 행이 생긴다.
 * 값은 우리 서비스 형식이어야 한다(2026-12-08 사용자: 엑셀은 지원하지 않는 몰의 주문을 한 번 손봐서 올리는 입구).
 */

/** 매칭으로 옮긴 셀 값. 숫자·날짜 칸은 시트의 원래 값(number)일 수 있다. */
export type OrderExcelRowInput = Partial<Record<OrderExcelFieldKey, string | number | null>>;

export interface OrderExcelRowValues {
  shopOrderNumber: string;
  paymentDate: Date;
  shopProductId: string;
  orderProductName: string;
  orderPrice: number;
  orderTotalQuantity: number;
  orderOption: string | null;
  orderSubOption: string | null;
  orderSubTotalQuantity: string | null;
  orderDeliveryType: DeliveryTypeId;
  orderDeliveryPrice: number;
  deliveryMessage: string | null;
  orderName: string;
  orderPhoneNumber: string;
  orderZipCode: string;
  orderAddress: string;
  orderDetailAddress: string | null;
  payeeName: string;
  payeePhoneNumber: string;
  payeeZipCode: string;
  payeeAddress: string;
  payeeDetailAddress: string | null;
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const EXCEL_EPOCH_UTC = Date.UTC(1899, 11, 30);
// 결제일로 받을 일련번호 범위 — 2000-01-01 이상 2100-01-01 미만. 범위 밖의 숫자는 날짜가 아니다: 일반 서식의
// 20261208(YYYYMMDD)은 서기 57373년, 금액 칸을 잘못 매칭한 25000은 1968년으로 조용히 저장된다.
const MIN_PAYMENT_SERIAL = 36526;
const MAX_PAYMENT_SERIAL = 73051;
// 일반 서식 숫자 칸에 긴 번호를 적으면 엑셀은 보이는 글자를 '2.02612E+11'처럼 줄인다. 글자로 읽는 칸이라
// 그대로 저장하면 자릿수가 사라지고, 다른 번호와 같은 글자가 되어 중복 판정까지 틀린다.
const EXPONENT_TEXT = /^[+-]?\d+(\.\d+)?E[+-]\d+$/i;
const DATE_TEXT = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/;

/** KST 벽시계 시각 → Date. 실재하지 않는 날짜·시각(2월 30일, 25시)이면 null. KST는 일광절약이 없어 고정 +9시간이다. */
const fromKstWallClock = (y: number, mo: number, d: number, h: number, mi: number): Date | null => {
  const wall = new Date(Date.UTC(y, mo - 1, d, h, mi));
  const real =
    wall.getUTCFullYear() === y &&
    wall.getUTCMonth() === mo - 1 &&
    wall.getUTCDate() === d &&
    wall.getUTCHours() === h &&
    wall.getUTCMinutes() === mi;
  return real ? new Date(wall.getTime() - KST_OFFSET_MS) : null;
};

/**
 * 결제일 셀 → Date. 글자는 'YYYY-MM-DD' 또는 'YYYY-MM-DD HH:mm'만 받는다.
 * 숫자는 엑셀 날짜 일련번호(1899-12-30 = 0, 소수부 = 시각)이고, 시트에 보이는 날짜·시각을 KST로 읽는다(분 단위 반올림).
 */
export const parseExcelPaymentDate = (value: string | number): Date | null => {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < MIN_PAYMENT_SERIAL || value >= MAX_PAYMENT_SERIAL) return null;
    const wallMs = Math.round((EXCEL_EPOCH_UTC + value * DAY_MS) / MINUTE_MS) * MINUTE_MS;
    return new Date(wallMs - KST_OFFSET_MS);
  }
  const match = DATE_TEXT.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h = '0', mi = '0'] = match;
  return fromKstWallClock(Number(y), Number(mo), Number(d), Number(h), Number(mi));
};

const DELIVERY_TYPE_NAMES = DELIVERY_TYPE_OPTION.map(({ name }) => name);

const isBlank = (value: unknown): boolean => value === null || value === undefined || String(value).trim() === '';

type FieldResult = { ok: true; value: string | number | Date | null } | { ok: false; reason: string };

const checkField = (field: OrderExcelField, raw: string | number | null | undefined): FieldResult => {
  if (isBlank(raw)) return field.required ? { ok: false, reason: '값이 비어 있습니다.' } : { ok: true, value: null };
  const text = String(raw).trim();

  switch (field.kind) {
    case 'number': {
      const parsed = typeof raw === 'number' ? raw : Number(text.replace(/,/g, ''));
      return Number.isInteger(parsed) && parsed >= 0
        ? { ok: true, value: parsed }
        : { ok: false, reason: `0 이상 정수여야 합니다. (입력값: ${text})` };
    }
    case 'date': {
      const date = parseExcelPaymentDate(typeof raw === 'number' ? raw : text);
      return date
        ? { ok: true, value: date }
        : { ok: false, reason: '날짜 형식이 올바르지 않습니다. (예: 2026-12-08 또는 2026-12-08 14:30)' };
    }
    case 'phone':
      return PHONE_REGEX.test(text)
        ? { ok: true, value: text }
        : { ok: false, reason: `연락처 형식이 올바르지 않습니다. (입력값: ${text})` };
    case 'deliveryType': {
      const option = DELIVERY_TYPE_OPTION.find(({ name }) => name === text);
      return option
        ? { ok: true, value: option.id }
        : { ok: false, reason: `'${text}'은(는) 허용되지 않습니다. (${DELIVERY_TYPE_NAMES.join(', ')})` };
    }
    case 'text':
    case 'longText':
    case 'freeText': {
      if (EXPONENT_TEXT.test(text)) {
        return {
          ok: false,
          reason: `지수 표기(${text})로 저장된 값입니다. 엑셀에서 이 칸을 텍스트 서식으로 바꿔 다시 적어 주세요.`,
        };
      }
      const max = field.kind === 'text' ? TEXT_LIMITS.shortText : TEXT_LIMITS.longText;
      return text.length <= max ? { ok: true, value: text } : { ok: false, reason: maxLengthMessage(max) };
    }
  }
};

/** 필드 하나의 오류. 주문 직접 등록 화면이 key로 입력칸 옆에 표시한다. */
export interface OrderFieldError {
  key: OrderExcelFieldKey;
  label: string;
  reason: string;
}

/** 행의 모든 오류를 필드별로 모은다. 엑셀 등록과 주문 직접 등록이 같은 규칙을 쓰도록 검증은 이 함수 하나다. */
export const validateOrderRowFields = (
  row: OrderExcelRowInput,
): { ok: true; values: OrderExcelRowValues } | { ok: false; fieldErrors: OrderFieldError[] } => {
  const values: Record<string, unknown> = {};
  const fieldErrors: OrderFieldError[] = [];

  for (const field of ORDER_EXCEL_FIELDS) {
    const result = checkField(field, row[field.key]);
    if (result.ok) values[field.key] = result.value;
    else fieldErrors.push({ key: field.key, label: field.label, reason: result.reason });
  }

  return fieldErrors.length > 0
    ? { ok: false, fieldErrors }
    : { ok: true, values: values as unknown as OrderExcelRowValues };
};

/** 행의 모든 오류를 모은다 — 사용자가 파일을 한 번에 고칠 수 있게(오류 목록 전부 표시, 사용자). 메시지는 '<라벨>: <사유>'. */
export const validateOrderExcelRow = (
  row: OrderExcelRowInput,
): { ok: true; values: OrderExcelRowValues } | { ok: false; errors: string[] } => {
  const result = validateOrderRowFields(row);
  return result.ok
    ? result
    : { ok: false, errors: result.fieldErrors.map(({ label, reason }) => `${label}: ${reason}`) };
};

/**
 * 파일 안에서 쇼핑몰주문번호가 겹치는 행(index → 메시지). 같은 번호를 가진 행 모두에 붙인다.
 * 쇼핑몰주문번호는 상품주문번호다 — 상품 줄마다 달라야 한다(2026-12-08 사용자). 빈 번호는 필수값 검사가 잡는다.
 */
export const findShopOrderNumberDuplicates = (rows: OrderExcelRowInput[]): Map<number, string> => {
  const indexesByNumber = new Map<string, number[]>();
  rows.forEach((row, index) => {
    const number = String(row.shopOrderNumber ?? '').trim();
    if (number === '') return;
    indexesByNumber.set(number, [...(indexesByNumber.get(number) ?? []), index]);
  });

  const duplicates = new Map<number, string>();
  for (const [number, indexes] of indexesByNumber) {
    if (indexes.length < 2) continue;
    const message = `쇼핑몰주문번호: 파일 안에 같은 번호가 있습니다(${number}). 상품 줄마다 다른 번호여야 합니다.`;
    indexes.forEach((index) => duplicates.set(index, message));
  }
  return new Map([...duplicates].sort(([a], [b]) => a - b));
};
