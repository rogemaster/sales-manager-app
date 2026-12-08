import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { workspaceOwnerIdAtom } from '@/features/auth/store/auth.store';
import { ORDER_EXCEL_FORMS_QUERY_KEY } from '../constant/queryKey.constant';
import { getOrderExcelForms } from './getOrderExcelForms';

export const useGetOrderExcelForms = (isActive: boolean) => {
  const workspaceOwnerId = useAtomValue(workspaceOwnerIdAtom);

  return useQuery({
    queryKey: [ORDER_EXCEL_FORMS_QUERY_KEY, isActive, workspaceOwnerId],
    queryFn: () => getOrderExcelForms(isActive),
    enabled: !!workspaceOwnerId,
  });
};
