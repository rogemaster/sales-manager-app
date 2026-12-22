'use client';

import { useState } from 'react';
import { OrderDownloadFormSearchSection } from './sections/OrderDownloadFormSearchSection';
import { OrderDownloadFormTableSection } from './sections/OrderDownloadFormTableSection';
import { OrderDownloadFormDialog, OrderDownloadFormDialogState } from './components/OrderDownloadFormDialog';

/** "주문 엑셀 관리"의 다운로드 폼 탭. 내려받기는 주문목록에서 한다 — 무엇을 담을지가 주문목록의 선택·검색으로 정해진다. */
export const OrderDownloadFormTab = () => {
  const [dialog, setDialog] = useState<OrderDownloadFormDialogState | null>(null);

  return (
    <>
      <p className="text-muted-foreground">
        주문목록에서 엑셀로 내려받을 항목과 순서, 엑셀 제목을 폼으로 정하세요. 주문목록의 엑셀 다운로드에서 폼을 고를 수
        있습니다.
      </p>
      <OrderDownloadFormSearchSection />
      <OrderDownloadFormTableSection onOpenDialog={setDialog} />
      {dialog && <OrderDownloadFormDialog state={dialog} onClose={() => setDialog(null)} />}
    </>
  );
};
