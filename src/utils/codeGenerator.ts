import { v4 as uuidv4 } from 'uuid';

// 프로그램 자체 코드 생성
// 상품
export const generatorProductCode = () => {
  return `prod_${uuidv4().split('-')[0]}`;
};

// 옵션
export const generatorOptionId = () => {
  return `opt_${uuidv4().split('-')[0]}`;
};

// 옵션 SKU
// 접두사를 인자로 받는 이유: 화면 일괄생성은 'SKU', 엑셀은 사용자가 시트에 적은 값을 쓴다.
// 순번(index + 1)은 모든 상품이 001부터 시작해 상품 간 값이 겹친다.
export const generatorSkuCode = (prefix: string) => {
  return `${prefix}-${uuidv4().split('-')[0]}`;
};

// 주문
export const generatorOrderCode = () => {
  const uuid = uuidv4().split('-');
  return `order_${uuid[0]}${uuid[1]}`;
};

// 사용자 — 가입·사용자 등록 route가 쓴다
export const generatorUserId = () => {
  return `usr_${uuidv4().replace(/-/g, '').slice(0, 8)}`;
};

// 엑셀폼 쇼핑몰 코드 — 폼 생성 때 서버가 부여한다. 'XL_'로 시작해 고정 몰 코드와 겹치지 않는다(isExcelMallCode).
export const generatorExcelMallCode = (): `XL_${string}` => {
  return `XL_${uuidv4().split('-')[0].toUpperCase()}`;
};

// 주문 엑셀폼 행 id
export const generatorOrderExcelFormCode = () => {
  return `oef_${uuidv4().split('-')[0]}`;
};

// 주문 다운로드 폼 행 id
export const generatorOrderDownloadFormCode = () => {
  return `odf_${uuidv4().split('-')[0]}`;
};

// 송장등록 폼 행 id
export const generatorOrderInvoiceFormCode = () => {
  return `oif_${uuidv4().split('-')[0]}`;
};

// 쇼핑몰계정 — 서버가 채번한다(클라이언트 채번을 신뢰하지 않는다)
export const generatorShoppingAccountCode = () => {
  return `sa_${uuidv4().split('-')[0]}`;
};
