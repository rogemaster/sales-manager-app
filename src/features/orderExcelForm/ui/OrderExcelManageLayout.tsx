'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OrderDownloadFormTab } from '@/features/orderDownloadForm/ui/OrderDownloadFormTab';
import { OrderExcelFormLayout } from './OrderExcelFormLayout';

/** URL의 ?tab= 값. 주문목록의 "폼 설정" 링크가 ?tab=download로 다운로드 폼 탭을 바로 연다. */
const ORDER_EXCEL_MANAGE_TABS = { upload: 'upload', download: 'download' } as const;

type ManageTab = (typeof ORDER_EXCEL_MANAGE_TABS)[keyof typeof ORDER_EXCEL_MANAGE_TABS];

/**
 * 주문 엑셀 관리(/order/create) — 등록 폼 탭 + 다운로드 폼 탭(2026-12-22 사용자).
 * 두 탭은 같은 모양(기본양식 행 + 사용자 폼)이지만 뜻이 다르다: 등록 폼은 사용자 정의 쇼핑몰이고 다운로드 폼은 아니다.
 * 탭 내용은 둘 다 마운트해 둔다(forceMount) — 등록 폼 탭의 업로드 결과·진행 상태가 탭을 오가는 사이 사라지지 않게.
 */
export const OrderExcelManageLayout = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab: ManageTab =
    searchParams.get('tab') === ORDER_EXCEL_MANAGE_TABS.download
      ? ORDER_EXCEL_MANAGE_TABS.download
      : ORDER_EXCEL_MANAGE_TABS.upload;

  const handleTabChange = (next: string) =>
    router.replace(next === ORDER_EXCEL_MANAGE_TABS.download ? `${pathname}?tab=${next}` : pathname, {
      scroll: false,
    });

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">주문 엑셀 관리</h1>
      </div>
      <Tabs value={tab} onValueChange={handleTabChange} className="gap-6">
        <TabsList>
          <TabsTrigger value={ORDER_EXCEL_MANAGE_TABS.upload} className="px-4">
            등록 폼
          </TabsTrigger>
          <TabsTrigger value={ORDER_EXCEL_MANAGE_TABS.download} className="px-4">
            다운로드 폼
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value={ORDER_EXCEL_MANAGE_TABS.upload}
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <OrderExcelFormLayout />
        </TabsContent>
        <TabsContent
          value={ORDER_EXCEL_MANAGE_TABS.download}
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <OrderDownloadFormTab />
        </TabsContent>
      </Tabs>
    </>
  );
};
