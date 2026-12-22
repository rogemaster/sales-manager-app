import { OrderDownloadFieldKey } from '../constant/orderDownloadField.constant';

/** 다운로드 폼의 열 하나. 배열 순서 = 엑셀 열 순서. header가 비면 다운로드 때 항목 label을 쓴다. */
export interface OrderDownloadColumn {
  field: OrderDownloadFieldKey;
  header: string;
}

/** 사용자 다운로드 폼. 기본양식은 DB 행이 아니라 화면이 맨 위에 붙인다. */
export interface OrderDownloadForm {
  id: string;
  name: string;
  columns: OrderDownloadColumn[];
  isActive: boolean;
  createdAt: string; // KST YYYY-MM-DD
}

/** 다운로드 폼 만들기·수정 요청 본문. 모달과 route가 같은 스키마(orderDownloadFormWriteSchema)를 쓴다. */
export interface OrderDownloadFormWriteBody {
  name: string;
  columns: OrderDownloadColumn[];
}
