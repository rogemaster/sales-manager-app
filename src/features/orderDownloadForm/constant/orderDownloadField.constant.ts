import { OrderView } from '@/features/order/types/order.types';
import { ORDER_STATUS } from '@/features/order/constant/status.constants';
import { DELIVERY_COMPANY, DELIVERY_TYPE_OPTION } from '@/shared/constant/delivery.constant';

/**
 * 주문 엑셀 다운로드로 내보낼 수 있는 항목의 정본. 다운로드 폼 모달·시트 빌더·기본양식이 이 표를 읽는다.
 *
 * 배열 순서 = 기본양식의 열 순서다. 사용자는 택배사 프로그램에 "몇 번째 열이 수취인인지"를 지정해 두고 쓰므로,
 * 새 항목은 맨 뒤에만 추가한다 — 중간에 끼우면 그 설정이 전부 어긋난다(2026-12-22 설계).
 * 주문 엑셀 등록(ORDER_EXCEL_FIELDS)과 겹치는 항목은 같은 label을 쓴다.
 *
 * 파일의 서식은 전 열 텍스트다(writeOrderExportFile). 금액·수량·배송비는 value가 숫자를 돌려줘 엑셀에서 계산이 된다.
 * 내부 상태(ownerId, shoppingAccountId, 몰 연동 실패 사유)는 내보내지 않는다.
 */
const nameOf = (options: { id: string; name: string }[], code: string | undefined): string =>
  code ? (options.find(({ id }) => id === code)?.name ?? code) : '';

const text = (value: string | undefined): string => value ?? '';

export const ORDER_DOWNLOAD_FIELDS = [
  { key: 'orderNumber', label: '주문번호', value: (o: OrderView) => o.orderNumber },
  { key: 'shopOrderNumber', label: '쇼핑몰주문번호', value: (o: OrderView) => o.shopOrderNumber },
  { key: 'orderStatus', label: '주문상태', value: (o: OrderView) => nameOf(ORDER_STATUS, o.orderStatus) },
  { key: 'mallName', label: '쇼핑몰', value: (o: OrderView) => o.mallName },
  { key: 'mallId', label: '쇼핑몰ID', value: (o: OrderView) => o.mallId },
  { key: 'paymentDate', label: '결제일', value: (o: OrderView) => o.paymentDate },
  { key: 'orderCollectionDate', label: '주문수집일', value: (o: OrderView) => o.orderCollectionDate },
  { key: 'shopProductId', label: '쇼핑몰상품코드', value: (o: OrderView) => o.shopProductId },
  { key: 'orderProductName', label: '주문상품명', value: (o: OrderView) => o.orderProductName },
  { key: 'orderOption', label: '주문옵션명', value: (o: OrderView) => text(o.orderOption) },
  { key: 'orderTotalQuantity', label: '주문수량', value: (o: OrderView) => o.orderTotalQuantity },
  { key: 'orderSubOption', label: '주문추가옵션명', value: (o: OrderView) => text(o.orderSubOption) },
  {
    key: 'orderSubTotalQuantity',
    label: '주문추가옵션수량',

    value: (o: OrderView) => text(o.orderSubTotalQuantity),
  },
  { key: 'orderPrice', label: '총주문금액', value: (o: OrderView) => o.orderPrice },
  {
    key: 'orderDeliveryType',
    label: '배송타입',

    value: (o: OrderView) => nameOf(DELIVERY_TYPE_OPTION, o.orderDeliveryType),
  },
  { key: 'orderDeliveryPrice', label: '배송비', value: (o: OrderView) => o.orderDeliveryPrice },
  { key: 'orderName', label: '주문자명', value: (o: OrderView) => o.orderName },
  { key: 'orderPhoneNumber', label: '주문자연락처', value: (o: OrderView) => o.orderPhoneNumber },
  { key: 'orderZipCode', label: '주문자우편번호', value: (o: OrderView) => o.orderZipCode },
  { key: 'orderAddress', label: '주문자주소', value: (o: OrderView) => o.orderAddress },
  {
    key: 'orderDetailAddress',
    label: '주문자상세주소',

    value: (o: OrderView) => text(o.orderDetailAddress),
  },
  { key: 'payeeName', label: '수취인명', value: (o: OrderView) => o.payeeName },
  { key: 'payeePhoneNumber', label: '수취인연락처', value: (o: OrderView) => o.payeePhoneNumber },
  { key: 'payeeZipCode', label: '수취인우편번호', value: (o: OrderView) => o.payeeZipCode },
  { key: 'payeeAddress', label: '수취인주소', value: (o: OrderView) => o.payeeAddress },
  {
    key: 'payeeDetailAddress',
    label: '수취인상세주소',

    value: (o: OrderView) => text(o.payeeDetailAddress),
  },
  { key: 'deliveryMessage', label: '배송메세지', value: (o: OrderView) => text(o.deliveryMessage) },
  {
    key: 'deliveryCompany',
    label: '택배사',

    value: (o: OrderView) => nameOf(DELIVERY_COMPANY, o.deliveryCompany),
  },
  { key: 'invoiceNumber', label: '송장번호', value: (o: OrderView) => text(o.invoiceNumber) },
  {
    key: 'invoiceRegisteredAt',
    label: '송장등록일',

    value: (o: OrderView) => text(o.invoiceRegisteredAt),
  },
  { key: 'invoiceSentAt', label: '송장전송완료일', value: (o: OrderView) => text(o.invoiceSentAt) },
] as const satisfies readonly {
  key: string;
  label: string;
  value: (order: OrderView) => string | number;
}[];

export type OrderDownloadField = (typeof ORDER_DOWNLOAD_FIELDS)[number];

export type OrderDownloadFieldKey = OrderDownloadField['key'];

const FIELD_BY_KEY = new Map<string, OrderDownloadField>(ORDER_DOWNLOAD_FIELDS.map((field) => [field.key, field]));

export const getOrderDownloadField = (key: string): OrderDownloadField | undefined => FIELD_BY_KEY.get(key);

export const isOrderDownloadFieldKey = (key: string): key is OrderDownloadFieldKey => FIELD_BY_KEY.has(key);
