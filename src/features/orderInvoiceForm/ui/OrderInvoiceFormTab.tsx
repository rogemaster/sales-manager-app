'use client';

import { useState } from 'react';
import { OrderInvoiceFormSearchSection } from './sections/OrderInvoiceFormSearchSection';
import { OrderInvoiceFormTableSection } from './sections/OrderInvoiceFormTableSection';
import { OrderInvoiceFormDialog, OrderInvoiceFormDialogState } from './components/OrderInvoiceFormDialog';

/** "주문 엑셀 관리"의 송장등록 폼 탭. 업로드는 송장등록 화면에서 한다 — 올린 뒤 같은 화면에서 확인하고 전송한다. */
export const OrderInvoiceFormTab = () => {
  const [dialog, setDialog] = useState<OrderInvoiceFormDialogState | null>(null);

  return (
    <>
      <p className="text-muted-foreground">
        택배사 엑셀에서 주문번호와 송장번호를 읽을 열, 적용할 택배사를 폼으로 정하세요. 송장등록의 엑셀 업로드에서 폼을
        고를 수 있습니다.
      </p>
      <OrderInvoiceFormSearchSection />
      <OrderInvoiceFormTableSection onOpenDialog={setDialog} />
      {dialog && <OrderInvoiceFormDialog state={dialog} onClose={() => setDialog(null)} />}
    </>
  );
};
