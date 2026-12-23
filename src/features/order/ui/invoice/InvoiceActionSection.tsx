'use client';

import { useAtomValue } from 'jotai';
import { Button } from '@/components/ui/button';
import { useAlert } from '@/hooks/useAlert';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { selectedInvoiceOrdersAtom } from '@/features/order/store/invoice.store';
import { InvoiceTargetOrder } from '@/features/order/types/order.types';
import { useIsOrderListActionRunning } from '@/features/order/api/useBulkUpdateOrderStatus';
import { useSaveOrderInvoices } from '@/features/order/api/useSaveOrderInvoices';
import { useSendInvoiceTargetOrders } from '@/features/order/api/useSendInvoiceTargetOrders';
import { InvoiceSaveRowErrorsError } from '@/features/order/api/saveOrderInvoices';
import { findInvoiceSendViolation } from '@/features/order/util/orderBulkStatus';
import { findIncompleteDirtyRows, findUnsavedSelected, InvoiceDrafts } from '@/features/order/util/invoiceDraft';
import { InvoiceSaveRow } from '@/features/order/util/orderInvoiceWrite';

type Props = {
  orders: InvoiceTargetOrder[];
  drafts: InvoiceDrafts;
  dirtyRows: InvoiceSaveRow[];
  onSaved: () => void;
  onOpenUpload: () => void;
  /** 엑셀 파일을 읽는 중 — mutation이 아니라 isRunning에 잡히지 않는다 */
  isExcelReading: boolean;
};

export const InvoiceActionSection = ({ orders, drafts, dirtyRows, onSaved, onOpenUpload, isExcelReading }: Props) => {
  const selectedOrders = useAtomValue(selectedInvoiceOrdersAtom);
  const { mutate: save } = useSaveOrderInvoices();
  const { mutate: send } = useSendInvoiceTargetOrders();
  // 저장·전송(그리고 주문목록의 몰 호출) 중에는 버튼을 모두 막는다. mutation 캐시로 판정한다.
  const isRunning = useIsOrderListActionRunning() || isExcelReading;
  const { showAlert } = useAlert();

  // 저장은 체크와 무관하게 바꾼 행 전부(2026-12-19 결정).
  const handleSave = () => {
    if (dirtyRows.length === 0) {
      showAlert({ message: '저장할 변경이 없습니다.', type: 'warning' });
      return;
    }
    const incomplete = findIncompleteDirtyRows(dirtyRows);
    if (incomplete.length > 0) {
      showAlert({
        title: '저장 불가',
        message: `택배사와 송장번호를 모두 입력해주세요.\n(주문번호: ${incomplete.join(', ')})`,
        type: 'warning',
      });
      return;
    }

    save(dirtyRows, {
      onSuccess: ({ savedCount, unchangedCount }) => {
        onSaved();
        const unchanged = unchangedCount > 0 ? `\n(변경 없음 ${unchangedCount}건)` : '';
        showAlert({ message: `${savedCount}건 저장했습니다.${unchanged}`, type: 'success' });
      },
      onError: (error) => {
        // 전부 아니면 전무 — 아무것도 저장되지 않았으니 입력은 그대로 둔다.
        if (error instanceof InvoiceSaveRowErrorsError) {
          showAlert({
            title: '송장 저장 실패',
            message: `아래 주문 때문에 저장하지 않았습니다.\n${error.errors
              .map(({ orderNumber, error: reason }) => `${orderNumber}: ${reason}`)
              .join('\n')}`,
            type: 'error',
          });
          return;
        }
        showAlert({ type: 'error', message: getErrorMessage(error, '송장 저장 실패') });
      },
    });
  };

  // 전송은 체크한 행만. 저장 안 된 값이 아니라 이전 송장이 몰로 가지 않게 저장 안 한 행이 섞이면 막는다.
  const handleSend = () => {
    if (selectedOrders.length === 0) {
      showAlert({ message: '전송할 주문을 선택해주세요.', type: 'warning' });
      return;
    }
    if (findUnsavedSelected(selectedOrders, orders, drafts).length > 0) {
      showAlert({ message: '저장하지 않은 주문이 있습니다. 저장 후 전송해주세요.', type: 'warning' });
      return;
    }
    const violation = orders
      .filter((order) => selectedOrders.includes(order.orderNumber))
      .map((order) => findInvoiceSendViolation(order))
      .find((message) => message !== null);
    if (violation) {
      showAlert({ title: '송장전송 불가', message: violation, type: 'warning' });
      return;
    }

    showAlert({
      title: '송장전송',
      message: `선택한 ${selectedOrders.length}건의 송장을 쇼핑몰로 전송하시겠습니까?`,
      showCancel: true,
      onConfirm: () => send([...selectedOrders]),
    });
  };

  return (
    <div className="flex items-center gap-3 py-1">
      <span className="text-sm text-muted-foreground">
        선택 <span className="font-medium text-foreground">{selectedOrders.length}</span>건 · 저장 안 한 행{' '}
        <span className="font-medium text-foreground">{dirtyRows.length}</span>건
      </span>
      <Button size="sm" onClick={handleSave} disabled={isRunning}>
        저장
      </Button>
      <Button variant="outline" size="sm" onClick={handleSend} disabled={isRunning}>
        송장전송
      </Button>
      <Button variant="outline" size="sm" onClick={onOpenUpload} disabled={isRunning}>
        엑셀 업로드
      </Button>
    </div>
  );
};
