/** 송장등록 폼 만들기·수정 요청 본문. 모달과 route가 같은 스키마(orderInvoiceFormWriteSchema)를 쓴다. */
export interface OrderInvoiceFormWriteBody {
  name: string;
  /** DELIVERY_COMPANY의 id. 이 폼으로 올린 파일의 모든 행에 적용한다. */
  deliveryCompany: string;
  /** 엑셀 열 문자(대문자) */
  orderNumberColumn: string;
  invoiceNumberColumn: string;
}

/** 사용자 송장등록 폼. 기본양식은 DB 행이 아니라 화면이 맨 위에 붙인다. */
export interface OrderInvoiceForm extends OrderInvoiceFormWriteBody {
  id: string;
  isActive: boolean;
  createdAt: string; // KST YYYY-MM-DD
}
