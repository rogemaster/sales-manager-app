'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSetAtom } from 'jotai';
import { useAlert } from '@/hooks/useAlert';
import { OrderExcelUploadResultSection } from '@/features/orderExcelForm/ui/sections/OrderExcelUploadResultSection';
import { selectedInvoiceOrdersAtom } from '@/features/order/store/invoice.store';
import { useGetInvoiceTargetOrders } from '@/features/order/api/useGetInvoiceTargetOrders';
import { useIsOrderListActionRunning } from '@/features/order/api/useBulkUpdateOrderStatus';
import { InvoiceTargetOrder } from '@/features/order/types/order.types';
import { collectDirtyRows, InvoiceDraft, InvoiceDrafts, removeDraft } from '@/features/order/util/invoiceDraft';
import { InvoiceSearchFilterSection } from './InvoiceSearchFilterSection';
import { InvoiceActionSection } from './InvoiceActionSection';
import { InvoiceTableSection } from './InvoiceTableSection';
import { InvoiceExcelUploadDialog } from './components/InvoiceExcelUploadDialog';
import { useInvoiceExcelUpload } from './hooks/useInvoiceExcelUpload';

const EMPTY_ORDERS: InvoiceTargetOrder[] = [];

/**
 * 송장등록 화면(/order/invoice). 행 입력값(drafts)은 이 화면 지역 상태다 — 저장 전까지 서버 값과 따로 들고,
 * 저장 성공 또는 "입력 버리기" 확인 뒤에 비운다.
 */
export const OrderInvoiceLayout = () => {
  const [drafts, setDrafts] = useState<InvoiceDrafts>({});
  const { data, isLoading } = useGetInvoiceTargetOrders();
  const { showAlert } = useAlert();
  const setSelectedOrders = useSetAtom(selectedInvoiceOrdersAtom);

  // 화면을 떠나면 체크를 비운다(2026-12-19 사용자 요청: "화면을 떠났다 돌아오면 … 모두 초기화").
  // 검색 필터·페이지는 메뉴 범위(filterScope의 orderInvoice)가 비우고, 행 입력(drafts)은 지역 상태라 함께 사라진다.
  // 체크는 필터 묶음 밖이라(ui-conventions.md) 여기서 비운다.
  useEffect(() => () => setSelectedOrders([]), [setSelectedOrders]);

  const orders = data?.orders ?? EMPTY_ORDERS;
  const dirtyRows = useMemo(() => collectDirtyRows(orders, drafts), [orders, drafts]);
  const dirtyCount = dirtyRows.length;

  // 새로고침·탭 닫기 경고. 앱 안 메뉴 이동은 가로채지 않는다(스펙 4-6 최소선).
  useEffect(() => {
    if (dirtyCount === 0) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirtyCount]);

  /** 저장 안 한 입력이 있으면 확인 후 입력을 비우고 action(검색·페이지 이동)을 실행한다. */
  const confirmDiscard = useCallback(
    (action: () => void) => {
      if (dirtyCount === 0) {
        action();
        return;
      }
      showAlert({
        title: '저장하지 않은 입력',
        message: `저장하지 않은 입력 ${dirtyCount}건이 사라집니다. 계속하시겠습니까?`,
        type: 'warning',
        showCancel: true,
        onConfirm: () => {
          setDrafts({});
          action();
        },
      });
    },
    [dirtyCount, showAlert],
  );

  const handleChangeDraft = useCallback((order: InvoiceTargetOrder, patch: Partial<InvoiceDraft>) => {
    setDrafts((prev) => {
      const base = prev[order.orderNumber] ?? {
        deliveryCompany: order.deliveryCompany ?? '',
        invoiceNumber: order.invoiceNumber ?? '',
      };
      return { ...prev, [order.orderNumber]: { ...base, ...patch } };
    });
  }, []);

  const handleResetDraft = useCallback(
    (orderNumber: string) => setDrafts((prev) => removeDraft(prev, orderNumber)),
    [],
  );

  const handleSaved = useCallback(() => setDrafts({}), []);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { upload, result: uploadResult, isReading } = useInvoiceExcelUpload(handleSaved);
  // 저장이 끝나면 입력(drafts)을 비우므로, 그 사이 입력한 값이 말없이 사라지지 않게 입력칸을 잠근다(2026-12-23 사용자).
  const isActionRunning = useIsOrderListActionRunning();
  const isInputLocked = isActionRunning || isReading;

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">송장등록</h1>
          <p className="text-muted-foreground">
            택배사와 송장번호를 입력하거나 엑셀로 올려 저장한 뒤 쇼핑몰로 전송하세요.
          </p>
        </div>
      </div>

      <InvoiceSearchFilterSection confirmDiscard={confirmDiscard} />

      <InvoiceActionSection
        orders={orders}
        drafts={drafts}
        dirtyRows={dirtyRows}
        onSaved={handleSaved}
        onOpenUpload={() => confirmDiscard(() => setIsUploadOpen(true))}
        isExcelReading={isReading}
      />

      <OrderExcelUploadResultSection result={uploadResult} />

      <InvoiceTableSection
        orders={orders}
        isLoading={isLoading}
        total={isLoading ? undefined : data?.total}
        totalPages={data?.totalPages ?? 1}
        drafts={drafts}
        isInputLocked={isInputLocked}
        onChangeDraft={handleChangeDraft}
        onResetDraft={handleResetDraft}
        confirmDiscard={confirmDiscard}
      />

      {isUploadOpen && <InvoiceExcelUploadDialog onSelectFile={upload} onClose={() => setIsUploadOpen(false)} />}
    </>
  );
};
