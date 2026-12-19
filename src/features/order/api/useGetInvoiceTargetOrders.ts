import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { committedFiltersAtom, currentPageAtom } from '../store/invoice.store';
import { workspaceOwnerIdAtom } from '@/features/auth/store/auth.store';
import { getInvoiceTargetOrders } from './getInvoiceTargetOrders';
import { INVOICE_TARGET_ORDERS_QUERY_KEY } from '@/features/order/constant/queryKey.constant';

export const useGetInvoiceTargetOrders = () => {
  const filters = useAtomValue(committedFiltersAtom);
  const currentPage = useAtomValue(currentPageAtom);
  const workspaceOwnerId = useAtomValue(workspaceOwnerIdAtom);

  return useQuery({
    queryKey: [INVOICE_TARGET_ORDERS_QUERY_KEY, workspaceOwnerId, filters, currentPage],
    queryFn: () => getInvoiceTargetOrders(filters, currentPage),
    enabled: !!workspaceOwnerId,
  });
};
