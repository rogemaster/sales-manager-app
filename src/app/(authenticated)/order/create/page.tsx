import { Suspense } from 'react';
import { OrderExcelManageLayout } from '@/features/orderExcelForm/ui/OrderExcelManageLayout';

export default function OrderCreate() {
  return (
    // 탭을 URL(?tab=)로 고르므로 useSearchParams를 쓴다 — Next.js 빌드 요구사항상 Suspense로 감싸야 한다.
    <Suspense
      fallback={<div className="flex h-40 items-center justify-center text-sm text-muted-foreground">불러오는 중...</div>}
    >
      <OrderExcelManageLayout />
    </Suspense>
  );
}
