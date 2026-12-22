import { useQuery } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { workspaceOwnerIdAtom } from '@/features/auth/store/auth.store';
import { ORDER_DOWNLOAD_FORMS_QUERY_KEY } from '../constant/queryKey.constant';
import { getOrderDownloadForms } from './getOrderDownloadForms';

export const useGetOrderDownloadForms = (isActive: boolean) => {
  const workspaceOwnerId = useAtomValue(workspaceOwnerIdAtom);

  return useQuery({
    queryKey: [ORDER_DOWNLOAD_FORMS_QUERY_KEY, isActive, workspaceOwnerId],
    queryFn: () => getOrderDownloadForms(isActive),
    enabled: !!workspaceOwnerId,
  });
};
