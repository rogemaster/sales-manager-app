import { useMemo } from 'react';
import { useGetShoppingAccountsByMall } from '@/features/shoppingAccount/api/useGetShoppingAccountsByMall';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { isExcelMallCode, MallCode } from '@/shared/types/mallCode';
import { FilterOption, ShoppingMalls } from '@/types/common.type';

/**
 * 주문 검색 필터의 쇼핑몰ID 선택지 — 선택한 쇼핑몰에 등록된 활성 계정의 ID(2026-12-19 사용자 결정, 사용안함 계정 제외).
 * 주문목록·송장등록 두 화면이 같은 규칙을 쓴다. 쇼핑몰이 '전체'거나 엑셀폼 몰이면 '전체'만 —
 * 엑셀폼 몰은 계정이 없고, 계정 API가 엑셀 코드를 400으로 거절하므로 요청하지 않는다.
 */
export const useMallIdFilterOptions = (mallCode: MallCode | 'ALL'): FilterOption[] => {
  const accountMallCode: ShoppingMalls | 'ALL' =
    mallCode === 'ALL' || isExcelMallCode(mallCode) ? 'ALL' : (mallCode as ShoppingMalls);
  const { data: accounts } = useGetShoppingAccountsByMall(accountMallCode);

  return useMemo(() => {
    const ids = accountMallCode === 'ALL' ? [] : [...new Set((accounts ?? []).map((account) => account.mallId))];
    return [ALL_FILTER_OPTION, ...ids.map((id) => ({ id, name: id }))];
  }, [accountMallCode, accounts]);
};
