import { ShoppingMalls } from '@/types/common.type';

/**
 * 엑셀폼 쇼핑몰 코드. 엑셀폼 1개 = 사용자 정의 쇼핑몰 1개이고(2026-12-08 주문 엑셀 등록), 코드는 폼 생성 때 서버가 부여한다.
 * 기본 양식은 전 워크스페이스 공통 코드 `XL_DEFAULT` 하나를 쓴다. 고정 몰 코드(`ShoppingMalls`)는 `XL_`로 시작하지 않는다.
 */
export type ExcelMallCode = `XL_${string}`;

/** 주문이 가질 수 있는 쇼핑몰 코드 — 고정 몰 + 엑셀폼 몰. */
export type MallCode = ShoppingMalls | ExcelMallCode;

const EXCEL_MALL_CODE_PATTERN = /^XL_[A-Z0-9]+$/;

export const isExcelMallCode = (code: string): code is ExcelMallCode => EXCEL_MALL_CODE_PATTERN.test(code);
