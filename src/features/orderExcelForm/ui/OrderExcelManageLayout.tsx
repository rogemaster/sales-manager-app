'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OrderDownloadFormTab } from '@/features/orderDownloadForm/ui/OrderDownloadFormTab';
import { OrderInvoiceFormTab } from '@/features/orderInvoiceForm/ui/OrderInvoiceFormTab';
import { OrderExcelFormLayout } from './OrderExcelFormLayout';

/** URL의 ?tab= 값. 주문목록과 송장등록의 "폼 설정" 링크가 ?tab=download·?tab=invoice로 해당 탭을 바로 연다. */
const ORDER_EXCEL_MANAGE_TABS = { upload: 'upload', download: 'download', invoice: 'invoice' } as const;

type ManageTab = (typeof ORDER_EXCEL_MANAGE_TABS)[keyof typeof ORDER_EXCEL_MANAGE_TABS];

/** 알 수 없는 값과 빈 값은 첫 탭(등록 폼)이다. */
const toManageTab = (value: string | null): ManageTab =>
  Object.values(ORDER_EXCEL_MANAGE_TABS).find((tab) => tab === value) ?? ORDER_EXCEL_MANAGE_TABS.upload;

/**
 * 주문 엑셀 관리(/order/create) — 등록 폼 탭 + 다운로드 폼 탭(2026-12-22 사용자) + 송장등록 폼 탭(2026-12-23).
 * 세 탭은 같은 모양(기본양식 행 + 사용자 폼)이지만 뜻이 다르다: 등록 폼만 사용자 정의 쇼핑몰이다.
 * 탭 내용은 모두 마운트해 둔다(forceMount) — 등록 폼 탭의 업로드 결과·진행 상태가 탭을 오가는 사이 사라지지 않게.
 */
export const OrderExcelManageLayout = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab = toManageTab(searchParams.get('tab'));

  const handleTabChange = (next: string) =>
    router.replace(next === ORDER_EXCEL_MANAGE_TABS.upload ? pathname : `${pathname}?tab=${next}`, {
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
          <TabsTrigger value={ORDER_EXCEL_MANAGE_TABS.invoice} className="px-4">
            송장등록 폼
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
        <TabsContent
          value={ORDER_EXCEL_MANAGE_TABS.invoice}
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <OrderInvoiceFormTab />
        </TabsContent>
      </Tabs>
    </>
  );
};
