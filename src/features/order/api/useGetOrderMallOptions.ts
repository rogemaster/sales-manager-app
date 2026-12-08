import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { workspaceOwnerIdAtom } from '@/features/auth/store/auth.store';
import { ORDER_MALL_OPTIONS_QUERY_KEY } from '../constant/queryKey.constant';
import { getOrderMallOptions } from './getOrderMallOptions';

/** 주문 쇼핑몰 필터 선택지(고정 몰 + 엑셀폼 몰). 엑셀폼을 만들거나 이름을 바꾸면 무효화한다. */
export const useGetOrderMallOptions = () => {
  const workspaceOwnerId = useAtomValue(workspaceOwnerIdAtom);

  return useQuery({
    queryKey: [ORDER_MALL_OPTIONS_QUERY_KEY, workspaceOwnerId],
    queryFn: getOrderMallOptions,
    enabled: !!workspaceOwnerId,
  });
};
