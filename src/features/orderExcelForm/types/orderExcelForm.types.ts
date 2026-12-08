import { ExcelMallCode } from '@/shared/types/mallCode';
import { OrderExcelFieldKey } from '../constant/orderExcelField.constant';

/** 엑셀 제목(정규화된 글자) → 주문 필드. 매칭하지 않은 제목은 키가 없다 — 업로드 때 그 칸은 버린다. */
export type OrderExcelMappings = Record<string, OrderExcelFieldKey>;

/**
 * 엑셀폼 = 사용자 정의 쇼핑몰(2026-12-08). name이 쇼핑몰명, mallCode는 생성 때 부여되어 바뀌지 않는다.
 * headers는 폼 파일 첫 행의 제목 전체(원래 순서) — 다운로드 양식과 매칭 모달이 이 순서를 쓴다.
 */
export interface OrderExcelForm {
  id: string;
  name: string;
  mallCode: ExcelMallCode;
  headers: string[];
  mappings: OrderExcelMappings;
  isActive: boolean;
  createdAt: string; // KST YYYY-MM-DD
}

/** 엑셀폼 만들기·수정 요청 본문. 폼과 route가 같은 스키마(orderExcelFormWriteSchema)를 쓴다. */
export interface OrderExcelFormWriteBody {
  name: string;
  headers: string[];
  mappings: OrderExcelMappings;
}
