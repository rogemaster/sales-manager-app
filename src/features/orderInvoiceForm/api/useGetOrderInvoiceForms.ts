import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { workspaceOwnerIdAtom } from '@/features/auth/store/auth.store';
import { ORDER_INVOICE_FORMS_QUERY_KEY } from '../constant/queryKey.constant';
import { getOrderInvoiceForms } from './getOrderInvoiceForms';

export const useGetOrderInvoiceForms = (isActive: boolean) => {
  const workspaceOwnerId = useAtomValue(workspaceOwnerIdAtom);

  return useQuery({
    queryKey: [ORDER_INVOICE_FORMS_QUERY_KEY, isActive, workspaceOwnerId],
    queryFn: () => getOrderInvoiceForms(isActive),
    enabled: !!workspaceOwnerId,
  });
};
