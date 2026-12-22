import { describe, expect, it } from 'vitest';
import { OrderView } from '@/features/order/types/order.types';
import { ORDER_DOWNLOAD_FIELDS } from '../constant/orderDownloadField.constant';
import { buildOrderExportSheet, defaultDownloadColumns } from './orderExportSheet';

const order: OrderView = {
  orderNumber: 'ORD-0001',
  shopOrderNumber: '2026122212345678',
  orderStatus: 'CONFIRMED_ORDER',
  paymentDate: '2026-12-22 09:00:00',
  orderCollectionDate: '2026-12-22 10:00:00',
  mallCode: 'NSST',
  mallName: '네이버 스마트스토어',
  mallId: 'seller01',
  shopProductId: 'P-1',
  orderProductName: '상품',
  orderPrice: 15000,
  orderTotalQuantity: 2,
  orderDeliveryType: 'NOT_FREE',
  orderDeliveryPrice: 3000,
  orderName: '홍길동',
  payeeName: '김철수',
  orderPhoneNumber: '010-1111-2222',
  payeePhoneNumber: '010-3333-4444',
  orderZipCode: '06236',
  orderAddress: '서울',
  payeeZipCode: '01234',
  payeeAddress: '서울',
  deliveryCompany: 'CJ',
  ownerId: 'owner',
};

const columnsOf = (...fields: string[]) => fields.map((field) => ({ field, header: '' }));

describe('buildOrderExportSheet', () => {
  it('제목이 비면 항목 label을 쓴다', () => {
    const sheet = buildOrderExportSheet(
      [order],
      [
        { field: 'payeeName', header: '' },
        { field: 'orderNumber', header: '고객주문번호' },
      ],
    );
    expect(sheet.headers).toEqual(['수취인명', '고객주문번호']);
  });

  it('직접 적은 제목은 앞뒤 공백을 지운다', () => {
    const sheet = buildOrderExportSheet([order], [{ field: 'payeeName', header: '  받는분 ' }]);
    expect(sheet.headers).toEqual(['받는분']);
  });

  it('코드는 표시명으로, 빈 선택값은 빈 칸으로', () => {
    const sheet = buildOrderExportSheet(
      [order],
      columnsOf('orderStatus', 'orderDeliveryType', 'deliveryCompany', 'orderDetailAddress', 'mallName'),
    );
    expect(sheet.rows[0]).toEqual(['발주확인', '유료배송', '대한통운', '', '네이버 스마트스토어']);
  });

  // 서식은 전 열 텍스트로 통일한다(2026-12-22 사용자). 금액·수량·배송비는 값을 숫자로 둬 엑셀에서 SUM이 된다.
  it('금액·수량·배송비는 숫자 값, 우편번호·연락처는 글자 값', () => {
    const sheet = buildOrderExportSheet(
      [order],
      columnsOf('orderPrice', 'orderTotalQuantity', 'orderDeliveryPrice', 'payeeZipCode', 'payeePhoneNumber'),
    );
    expect(sheet.rows[0]).toEqual([15000, 2, 3000, '01234', '010-3333-4444']);
  });

  it('숫자 열을 따로 고르지 않는다 — 시트 내용은 제목과 행뿐', () => {
    const sheet = buildOrderExportSheet([order], columnsOf('orderPrice'));
    expect(Object.keys(sheet).sort()).toEqual(['headers', 'rows']);
  });

  it('알 수 없는 field 열은 건너뛴다', () => {
    const sheet = buildOrderExportSheet(
      [order],
      [
        { field: 'removedField', header: 'X' },
        { field: 'orderNumber', header: '' },
      ],
    );
    expect(sheet.headers).toEqual(['주문번호']);
    expect(sheet.rows[0]).toEqual(['ORD-0001']);
  });

  it('주문 수만큼 행을 만든다', () => {
    const sheet = buildOrderExportSheet([order, { ...order, orderNumber: 'ORD-0002' }], columnsOf('orderNumber'));
    expect(sheet.rows).toEqual([['ORD-0001'], ['ORD-0002']]);
  });
});

describe('defaultDownloadColumns', () => {
  it('전 항목을 정본 순서로, 제목은 비운다', () => {
    const columns = defaultDownloadColumns();
    expect(columns.map(({ field }) => field)).toEqual(ORDER_DOWNLOAD_FIELDS.map(({ key }) => key));
    expect(columns.every(({ header }) => header === '')).toBe(true);
  });
});
