import { MallCode } from '@/shared/types/mallCode';
import { DeliveryTypeId } from '@/shared/constant/delivery.constant';
import { BulkFailure } from '@/shared/utils/bulkResultAlert';

export interface OrderSearchType {
  dateType: string;
  startDate: string;
  endDate: string;
  mallCode: MallCode | 'ALL';
  mallId: string;
  deliveryCompany: string;
  orderStatus: string;
  searchType: string;
  searchValue: string;
}

export interface OrderStatus {
  id: string;
  name: string;
}

export type OrderStatusTypes =
  | 'NEW_ORDER'
  | 'CONFIRMED_ORDER'
  | 'INVOICE_REGISTER'
  | 'INVOICE_COMPLETE'
  | 'REQUEST_CANCEL'
  | 'PROGRESS_CANCEL'
  | 'COMPLETE_CANCEL'
  | 'REQUEST_EXCHANGE'
  | 'PROGRESS_EXCHANGE'
  | 'COMPLETE_EXCHANGE'
  | 'REQUEST_RETURN'
  | 'PROGRESS_RETURN'
  | 'COMPLETE_RETURN';

/** 몰 연동 동작. 실패 사유 컬럼(orders.mall_sync_action)과 이력(order_edit_histories.mall_action)이 같은 값을 쓴다. */
export type MallSyncAction = 'CONFIRM' | 'INVOICE';

/** 수정이력의 몰 연동 종류. CANCEL은 쇼핑몰 취소를 시스템이 반영한 이력이다(실패 이력이 없다). */
export type OrderHistoryMallAction = MallSyncAction | 'CANCEL';

export type OrderDateType = 'orderCollectionDate' | 'paymentDate' | 'invoiceRegisteredAt' | 'invoiceSentAt';

export type OrderSearchKey = 'orderName' | 'payeeName' | 'orderProductName' | 'orderNumber' | 'shopOrderNumber';

/*
주문번호 - orderNumber
쇼핑몰주문번호 - shopOrderNumber
주문상태 - orderStatus
결제일 - paymentDate
주문수집일 - orderCollectionDate

쇼핑몰명(코드) - mallCode - 글로벌 쇼핑몰 인터페이스 참조
쇼핑몰계정ID - mallId
쇼핑몰상품코드 - shopProductId
주문상품명 - orderProductName
총주문금액(실결제가) - orderPrice
주문수량 - orderTotalQuantity
주문옵션명? - orderOption
주문추가옵션명? - orderSubOption
주문추가옵션수량? - orderSubTotalQuantity
배송타입 - orderDeliveryType
배송비 - orderDeliveryPrice

주문자명 - orderName
수취인명 - payeeName
주문자연락처 - orderPhoneNumber
수취인연락처 - payeePhoneNumber
보낸사람우편번호 - orderZipCode
보낸사람주소 - orderAddress
받는사람우편번호 - payeeZipCode
받는사람주소 - payeeAddress
배송메세지? - deliveryMessage
*/

export interface Order {
  orderNumber: string;
  shopOrderNumber: string;
  orderStatus: OrderStatusTypes;
  paymentDate: string;
  orderCollectionDate: string;
  mallCode: MallCode; // 고정 몰 또는 엑셀폼 몰(XL_) — 화면 표시명은 서버가 mallName으로 준다
  mallId: string;
  shopProductId: string;
  orderProductName: string;
  orderPrice: number;
  orderTotalQuantity: number;
  orderOption?: string;
  orderSubOption?: string;
  orderSubTotalQuantity?: string;
  orderDeliveryType: DeliveryTypeId;
  orderDeliveryPrice: number;
  orderName: string;
  payeeName: string;
  orderPhoneNumber: string;
  payeePhoneNumber: string;
  orderZipCode: string;
  orderAddress: string;
  orderDetailAddress?: string;
  payeeZipCode: string;
  payeeAddress: string;
  payeeDetailAddress?: string;
  deliveryMessage?: string;
  deliveryCompany?: string;   // 택배사
  invoiceNumber?: string;     // 송장번호
  invoiceRegisteredAt?: string; // 송장등록일 — 상태가 송장등록으로 바뀐 순간(서버 기록)
  invoiceSentAt?: string;       // 송장전송완료일 — 송장을 몰로 보내 완료된 순간(라운드 4)
  shoppingAccountId?: string;      // 수집에 쓴 쇼핑몰계정 — 없으면 몰 연동 없이 처리되는 주문(시드·엑셀)
  mallSyncAction?: MallSyncAction; // 마지막으로 실패한 몰 연동 동작 — 같은 동작이 성공하면 비워진다
  mallSyncError?: string;          // 그 실패 사유
  ownerId: string;
}

/** 목록·상세 응답. mallName은 서버가 채운 쇼핑몰 표시명이다(고정 몰·엑셀폼 몰 공통) — 화면은 코드로 이름을 찾지 않는다. */
export type OrderView = Order & { mallName: string };

export interface OrderDetail extends OrderView {
  claim?: OrderClaim;
}

export type OrderClaimType = 'CANCEL' | 'EXCHANGE' | 'RETURN';

export interface OrderClaim {
  claimType: OrderClaimType;
  claimMessage: string;
  handlerNote?: string;
}

export interface OrderComment {
  id: string;
  content: string;
  authorName: string;
  createdAt: string;
}

export interface OrderEditHistory {
  id: string;
  modifiedAt: string;
  modifiedBy: string;
  changedFields: string[];
  mallAction?: OrderHistoryMallAction; // 몰을 호출했거나 몰의 취소를 반영한 이력에만
  mallError?: string;          // 몰 연동 실패 사유(실패 이력은 changedFields가 빈 배열)
}

/** POST /api/orders/status 응답. 부분 성공이 정상 결과다(bulkRequest.ts 선례). */
export interface BulkOrderStatusResult {
  successCount: number;
  /** 쇼핑몰에서 이미 취소돼 취소완료로 바꾼 건수. 쇼핑몰을 부르지 않는 상태 변경에는 없다. */
  cancelledCount?: number;
  failures: BulkFailure[];
}

/** 송장등록 화면 검색 필터. 택배사 필터는 없다(입력 대상이라). */
export type InvoiceSearchType = Omit<OrderSearchType, 'deliveryCompany'>;

/** POST /api/orders/invoice/list 행 — 송장 입력에 필요한 축약 컬럼만. */
export interface InvoiceTargetOrder {
  orderNumber: string;
  shopOrderNumber: string;
  mallCode: MallCode;
  mallName: string;
  mallId: string;
  orderProductName: string;
  payeeName: string;
  orderStatus: OrderStatusTypes;
  deliveryCompany: string | null;
  invoiceNumber: string | null;
  mallSyncAction: MallSyncAction | null;
  mallSyncError: string | null;
}

export interface InvoiceTargetOrderList {
  orders: InvoiceTargetOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
