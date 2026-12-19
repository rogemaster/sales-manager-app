'use client';

import { useMemo } from 'react';
import { useAtom } from 'jotai';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { mallCodeAtom, mallIdAtom } from '@/features/order/store/search.store';
import { SHOPPING_MALL_OPTIONS } from '@/shared/constant/shoppingMall.constant';
import { MallCode } from '@/shared/types/mallCode';
import { useGetOrderMallOptions } from '@/features/order/api/useGetOrderMallOptions';
import { useMallIdFilterOptions } from '@/features/order/hook/useMallIdFilterOptions';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { FilterOption } from '@/types/common.type';

export const OrderMallFilter = () => {
  const [mallCode, setMallCode] = useAtom(mallCodeAtom);
  const [mallId, setMallId] = useAtom(mallIdAtom);

  // 엑셀폼 몰은 워크스페이스마다 달라 서버에서 받는다. 받기 전에는 고정 몰만 보인다.
  const { data } = useGetOrderMallOptions();
  const mallOptions = useMemo<FilterOption[]>(
    () => [ALL_FILTER_OPTION, ...(data?.options ?? SHOPPING_MALL_OPTIONS)],
    [data],
  );

  const accountOptions = useMallIdFilterOptions(mallCode);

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
          {mallOptions.map((option: FilterOption) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={mallId} onValueChange={setMallId}>
        <SelectTrigger className="w-36">
          <SelectValue placeholder="아이디 선택" />
        </SelectTrigger>
        <SelectContent>
          {accountOptions.map((option: FilterOption) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
