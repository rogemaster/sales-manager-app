'use client';

import { useMemo } from 'react';
import { useAtom } from 'jotai';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { mallCodeAtom, mallIdAtom } from '@/features/order/store/invoice.store';
import { SHOPPING_MALL_OPTIONS } from '@/shared/constant/shoppingMall.constant';
import { isExcelMallCode, MallCode } from '@/shared/types/mallCode';
import { useGetOrderMallOptions } from '@/features/order/api/useGetOrderMallOptions';
import { useGetShoppingAccountsByMall } from '@/features/shoppingAccount/api/useGetShoppingAccountsByMall';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { FilterOption, ShoppingMalls } from '@/types/common.type';

export const InvoiceMallFilter = () => {
  const [mallCode, setMallCode] = useAtom(mallCodeAtom);
  const [mallId, setMallId] = useAtom(mallIdAtom);

  // 엑셀폼 몰은 워크스페이스마다 달라 서버에서 받는다. 받기 전에는 고정 몰만 보인다.
  const { data: mallData } = useGetOrderMallOptions();
  const mallOptions = useMemo<FilterOption[]>(
    () => [ALL_FILTER_OPTION, ...(mallData?.options ?? SHOPPING_MALL_OPTIONS)],
    [mallData],
  );

  // 선택한 쇼핑몰에 등록된 활성 계정의 ID(2026-12-19 사용자 결정). 엑셀폼 몰은 계정이 없고
  // 계정 API가 엑셀 코드를 400으로 거절하므로 요청하지 않는다.
  const accountMallCode: ShoppingMalls | 'ALL' =
    mallCode === 'ALL' || isExcelMallCode(mallCode) ? 'ALL' : (mallCode as ShoppingMalls);
  const { data: accounts } = useGetShoppingAccountsByMall(accountMallCode);
  const accountOptions = useMemo<FilterOption[]>(() => {
    const ids = accountMallCode === 'ALL' ? [] : [...new Set((accounts ?? []).map((account) => account.mallId))];
    return [ALL_FILTER_OPTION, ...ids.map((id) => ({ id, name: id }))];
  }, [accountMallCode, accounts]);

  const handleMallChange = (value: string) => {
    setMallCode(value as MallCode | 'ALL');
    setMallId('ALL');
  };

  return (
    <div className="flex items-center gap-4">
      <Label className="w-20 text-right">쇼핑몰</Label>
      <Select value={mallCode} onValueChange={handleMallChange}>
        <SelectTrigger className="w-36">
          <SelectValue placeholder="쇼핑몰 선택" />
        </SelectTrigger>
        <SelectContent>
          {mallOptions.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={mallId} onValueChange={setMallId}>
        <SelectTrigger className="w-44">
          <SelectValue placeholder="쇼핑몰ID 선택" />
        </SelectTrigger>
        <SelectContent>
          {accountOptions.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
