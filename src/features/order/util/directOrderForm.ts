import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { DELIVERY_TYPE_OPTION, DeliveryTypeId } from '@/shared/constant/delivery.constant';
import { OptionCombination, Product } from '@/features/products/types/product.types';
import { OrderExcelRowInput } from '@/features/orderExcelForm/util/orderExcelRow';

dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * 주문 직접 등록 폼 값. 입력칸은 전부 글자로 들고, 보낼 때 toDirectOrderInput이 엑셀 행 입력 모양으로 바꾼다 —
 * 검증은 엑셀과 같은 validateOrderRowFields 하나다.
 */
export interface DirectOrderFormValues {
  formId: string;
  shopOrderNumber: string;
  /** datetime-local 값 'YYYY-MM-DDTHH:mm'(KST). */
  paymentDate: string;
  shopProductId: string;
  orderProductName: string;
  /** 고른 옵션 조합의 index. '' = 옵션 미선택(옵션 없는 상품이면 주문옵션명을 직접 입력). */
  optionIndex: string;
  orderOption: string;
  orderTotalQuantity: string;
  orderPrice: string;
  orderSubOption: string;
  orderSubTotalQuantity: string;
  orderDeliveryType: DeliveryTypeId | '';
  orderDeliveryPrice: string;
  deliveryMessage: string;
  orderName: string;
  orderPhoneNumber: string;
  orderZipCode: string;
  orderAddress: string;
  orderDetailAddress: string;
  payeeName: string;
  payeePhoneNumber: string;
  payeeZipCode: string;
  payeeAddress: string;
  payeeDetailAddress: string;
  sameAsOrderer: boolean;
}

/** 빈 폼. 결제일은 now의 KST 분(사용자가 바꿀 수 있다), 수량은 1. */
export const createDirectOrderDefaults = (formId: string, now: Date): DirectOrderFormValues => ({
  formId,
  shopOrderNumber: '',
  paymentDate: dayjs(now).tz('Asia/Seoul').format('YYYY-MM-DDTHH:mm'),
  shopProductId: '',
  orderProductName: '',
  optionIndex: '',
  orderOption: '',
  orderTotalQuantity: '1',
  orderPrice: '',
  orderSubOption: '',
  orderSubTotalQuantity: '',
  orderDeliveryType: '',
  orderDeliveryPrice: '',
  deliveryMessage: '',
  orderName: '',
  orderPhoneNumber: '',
  orderZipCode: '',
  orderAddress: '',
  orderDetailAddress: '',
  payeeName: '',
  payeePhoneNumber: '',
  payeeZipCode: '',
  payeeAddress: '',
  payeeDetailAddress: '',
  sameAsOrderer: false,
});

/** 옵션 조합의 표시·저장 이름 — 값을 순서대로 ' / '로 잇는다(예: '빨강 / L'). */
export const buildOptionLabel = (combination: OptionCombination): string =>
  Object.values(combination.values).join(' / ');

/**
 * 총주문금액 = (판매가 + 옵션 추가금액) × 수량. 수량이 숫자가 아니면 0 — 수량 규칙 판정은 검증 함수가 한다.
 * 쉼표는 검증 함수처럼 지우고 읽는다 — 안 지우면 '1,000'이 검증은 통과하고 금액만 0으로 저장된다.
 */
export const calcOrderPrice = (price: number, optionPrice: number, quantity: string): number => {
  const text = quantity.replace(/,/g, '').trim();
  const count = Number(text === '' ? NaN : text);
  return Number.isFinite(count) ? (price + optionPrice) * count : 0;
};

/** 상품을 고르면 채우는 값. 옵션 선택은 비우고, 금액은 수량 1 기준이다(화면이 수량에 맞춰 다시 계산한다). */
export const productToOrderFields = (
  product: Product,
): Pick<
  DirectOrderFormValues,
  | 'shopProductId'
  | 'orderProductName'
  | 'orderDeliveryType'
  | 'orderDeliveryPrice'
  | 'optionIndex'
  | 'orderOption'
  | 'orderPrice'
> => ({
  shopProductId: product.productId,
  orderProductName: product.name,
  orderDeliveryType: product.deliveryType as DeliveryTypeId,
  orderDeliveryPrice: String(product.deliveryPrice),
  optionIndex: '',
  orderOption: '',
  orderPrice: String(calcOrderPrice(product.price, 0, '1')),
});

/**
 * 폼 값 → POST /api/orders 요청. 배송타입은 표시명으로 보낸다 — 검증 함수는 엑셀 규칙대로 표시명만 받는다.
 * 빈 칸은 빈 글자 그대로 보낸다(필수 여부는 검증 함수가 판정).
 */
export const toDirectOrderInput = (values: DirectOrderFormValues): { formId: string; order: OrderExcelRowInput } => {
  // 폼 전용 값(formId·optionIndex·sameAsOrderer)은 주문 필드가 아니다.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { formId, optionIndex, sameAsOrderer, orderDeliveryType, paymentDate, ...fields } = values;
  const deliveryName = DELIVERY_TYPE_OPTION.find(({ id }) => id === orderDeliveryType)?.name ?? '';
  return {
    formId,
    order: { ...fields, orderDeliveryType: deliveryName, paymentDate: paymentDate.replace('T', ' ') },
  };
};
