'use client';

import { useState } from 'react';
import { OrderExcelFormSearchSection } from './sections/OrderExcelFormSearchSection';
import { OrderExcelFormTableSection } from './sections/OrderExcelFormTableSection';
import { OrderExcelUploadResultSection } from './sections/OrderExcelUploadResultSection';
import { OrderExcelFormDialog, OrderExcelFormDialogState } from './components/OrderExcelFormDialog';
import { useOrderExcelUpload } from './hooks/useOrderExcelUpload';

/** 주문 엑셀 등록 — 검색 영역 + 엑셀폼 관리 영역(사용자). 엑셀폼 만들기·수정은 모달이다(사용 빈도가 낮다 — 사용자). */
export const OrderExcelFormLayout = () => {
  const [dialog, setDialog] = useState<OrderExcelFormDialogState | null>(null);
  const { upload, result, isUploading } = useOrderExcelUpload();

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">주문 엑셀 등록</h1>
        <p className="text-muted-foreground">
          API로 연동하지 않는 쇼핑몰의 주문을 엑셀폼으로 등록하세요. 한 번에 최대 50건까지 등록할 수 있습니다.
        </p>
      </div>
      <OrderExcelFormSearchSection />
      <OrderExcelFormTableSection onOpenDialog={setDialog} onUpload={upload} isUploading={isUploading} />
      <OrderExcelUploadResultSection result={result} />
      {dialog && <OrderExcelFormDialog state={dialog} onClose={() => setDialog(null)} />}
    </>
  );
};
