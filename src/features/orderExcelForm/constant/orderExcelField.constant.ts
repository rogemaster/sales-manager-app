/**
 * 엑셀폼에서 매칭할 수 있는 주문 필드의 정본. 매칭 드롭다운, 기본 양식 제목(label), 행 검증(kind)이 전부 이 표를 읽는다.
 * DB에서 NOT NULL인 필드는 필수다(2026-12-08 사용자: "db에서 필수면 엑셀폼도 전부 필수").
 * 주문상태·수집일·쇼핑몰·쇼핑몰ID는 매칭 대상이 아니다 — 서버가 채운다.
 *
 * kind
 * - text / longText: 글자(길이 상한 shortText / longText)
 * - number: 0 이상 정수
 * - date: 결제일 — 'YYYY-MM-DD' 또는 'YYYY-MM-DD HH:mm', 엑셀 날짜 셀
 * - phone: phone.ts 규칙
 * - deliveryType: 배송타입 표시명(DELIVERY_TYPE_OPTION)
 * - freeText: 형식 검사 없는 글자(주문추가옵션수량 — "1,2"처럼 여러 값을 적는다)
 */
export type OrderExcelFieldKind = 'text' | 'longText' | 'number' | 'date' | 'phone' | 'deliveryType' | 'freeText';

export const ORDER_EXCEL_FIELDS = [
  { key: 'shopOrderNumber', label: '쇼핑몰주문번호', required: true, kind: 'text' },
  { key: 'paymentDate', label: '결제일', required: true, kind: 'date' },
  { key: 'shopProductId', label: '쇼핑몰상품코드', required: true, kind: 'text' },
  { key: 'orderProductName', label: '주문상품명', required: true, kind: 'longText' },
  { key: 'orderPrice', label: '총주문금액', required: true, kind: 'number' },
  { key: 'orderTotalQuantity', label: '주문수량', required: true, kind: 'number' },
  { key: 'orderOption', label: '주문옵션명', required: false, kind: 'longText' },
  { key: 'orderSubOption', label: '주문추가옵션명', required: false, kind: 'longText' },
  { key: 'orderSubTotalQuantity', label: '주문추가옵션수량', required: false, kind: 'freeText' },
  { key: 'orderDeliveryType', label: '배송타입', required: true, kind: 'deliveryType' },
  { key: 'orderDeliveryPrice', label: '배송비', required: true, kind: 'number' },
  { key: 'deliveryMessage', label: '배송메세지', required: false, kind: 'longText' },
  { key: 'orderName', label: '주문자명', required: true, kind: 'text' },
  { key: 'orderPhoneNumber', label: '주문자연락처', required: true, kind: 'phone' },
  { key: 'orderZipCode', label: '주문자우편번호', required: true, kind: 'text' },
  { key: 'orderAddress', label: '주문자주소', required: true, kind: 'longText' },
  { key: 'orderDetailAddress', label: '주문자상세주소', required: false, kind: 'longText' },
  { key: 'payeeName', label: '수취인명', required: true, kind: 'text' },
  { key: 'payeePhoneNumber', label: '수취인연락처', required: true, kind: 'phone' },
  { key: 'payeeZipCode', label: '수취인우편번호', required: true, kind: 'text' },
  { key: 'payeeAddress', label: '수취인주소', required: true, kind: 'longText' },
  { key: 'payeeDetailAddress', label: '수취인상세주소', required: false, kind: 'longText' },
] as const satisfies readonly { key: string; label: string; required: boolean; kind: OrderExcelFieldKind }[];

export type OrderExcelField = (typeof ORDER_EXCEL_FIELDS)[number];

export type OrderExcelFieldKey = OrderExcelField['key'];

export const ORDER_EXCEL_FIELD_KEYS: readonly OrderExcelFieldKey[] = ORDER_EXCEL_FIELDS.map(({ key }) => key);

export const ORDER_EXCEL_REQUIRED_KEYS: readonly OrderExcelFieldKey[] = ORDER_EXCEL_FIELDS.filter(
  ({ required }) => required,
).map(({ key }) => key);

const FIELD_BY_KEY = new Map<string, OrderExcelField>(ORDER_EXCEL_FIELDS.map((field) => [field.key, field]));

export const getOrderExcelField = (key: string): OrderExcelField | undefined => FIELD_BY_KEY.get(key);

export const isOrderExcelFieldKey = (key: string): key is OrderExcelFieldKey => FIELD_BY_KEY.has(key);
