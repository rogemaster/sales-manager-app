import { throwIfNotOk } from '@/shared/utils/apiResponse';
import { BulkFailure } from '@/shared/utils/bulkResultAlert';

export const updateOrderDownloadFormStatus = async (
  ids: string[],
  isActive: boolean,
): Promise<{ successCount: number; failures: BulkFailure[] }> => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/order-download-forms/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, isActive }),
  });
  await throwIfNotOk(response, '사용여부 변경 실패');
  return response.json();
};
