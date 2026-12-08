import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { FilterOption } from '@/types/common.type';

export const getOrderMallOptions = async (): Promise<{ options: FilterOption[] }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/orders/mall-options`);
  await throwIfNotOk(response, '쇼핑몰 목록 조회 실패');
  return response.json();
};
