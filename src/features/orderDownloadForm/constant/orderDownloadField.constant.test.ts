import { describe, expect, it } from 'vitest';
import { ORDER_EXCEL_FIELDS } from '@/features/orderExcelForm/constant/orderExcelField.constant';
import { getOrderDownloadField, ORDER_DOWNLOAD_FIELDS } from './orderDownloadField.constant';

describe('ORDER_DOWNLOAD_FIELDS', () => {
  // 이 순서가 기본양식의 열 순서이고, 사용자는 택배사 프로그램에 열 위치를 지정해 둔다.
  // 새 항목은 맨 뒤에만 추가한다 — 중간에 끼우면 이 테스트가 깨진다.
  it('기본양식 열 순서를 고정한다', () => {
    expect(ORDER_DOWNLOAD_FIELDS.map(({ key }) => key)).toEqual([
      'orderNumber',
      'shopOrderNumber',
      'orderStatus',
      'mallName',
      'mallId',
      'paymentDate',
      'orderCollectionDate',
      'shopProductId',
      'orderProductName',
      'orderOption',
      'orderTotalQuantity',
      'orderSubOption',
      'orderSubTotalQuantity',
      'orderPrice',
      'orderDeliveryType',
      'orderDeliveryPrice',
      'orderName',
      'orderPhoneNumber',
      'orderZipCode',
      'orderAddress',
      'orderDetailAddress',
      'payeeName',
      'payeePhoneNumber',
      'payeeZipCode',
      'payeeAddress',
      'payeeDetailAddress',
      'deliveryMessage',
      'deliveryCompany',
      'invoiceNumber',
      'invoiceRegisteredAt',
      'invoiceSentAt',
    ]);
  });

  it('key와 label이 겹치지 않는다', () => {
    expect(new Set(ORDER_DOWNLOAD_FIELDS.map(({ key }) => key)).size).toBe(ORDER_DOWNLOAD_FIELDS.length);
    expect(new Set(ORDER_DOWNLOAD_FIELDS.map(({ label }) => label)).size).toBe(ORDER_DOWNLOAD_FIELDS.length);
  });

  it('주문 엑셀 등록 필드와 겹치는 항목은 같은 label을 쓴다', () => {
    for (const field of ORDER_EXCEL_FIELDS) {
      const download = getOrderDownloadField(field.key);
      expect(download, field.key).toBeDefined();
      expect(download?.label).toBe(field.label);
    }
  });
});
