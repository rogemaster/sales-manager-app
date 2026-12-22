'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAtomValue } from 'jotai';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAlert } from '@/hooks/useAlert';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { committedFiltersAtom, selectedOrdersAtom } from '@/features/order/store/search.store';
import { useGetOrders } from '@/features/order/api/useGetOrders';
import { useIsOrderListActionRunning } from '@/features/order/api/useBulkUpdateOrderStatus';
import { exportOrders } from '@/features/order/api/exportOrders';
import { useGetOrderDownloadForms } from '@/features/orderDownloadForm/api/useGetOrderDownloadForms';
import {
  DEFAULT_DOWNLOAD_FORM_ID,
  DEFAULT_DOWNLOAD_FORM_NAME,
  ORDER_DOWNLOAD_FORM_SETTINGS_HREF,
} from '@/features/orderDownloadForm/constant/orderDownloadForm.constant';
import { buildOrderExportSheet, defaultDownloadColumns } from '@/features/orderDownloadForm/util/orderExportSheet';
import { describeExportTarget, toExportFileName } from '@/features/orderDownloadForm/util/exportTarget';
import { writeOrderExportFile } from '@/features/orderDownloadForm/util/writeOrderExportFile';

/**
 * 주문목록의 엑셀 다운로드 — 폼 Select + 버튼 + 폼 설정 링크(2026-12-22 설계).
 * 대상은 선택한 주문, 선택이 없으면 확정된 검색 조건(화면 목록과 같은 조건) 전체다.
 */
export const OrderExportControl = () => {
  const { showAlert } = useAlert();
  const selectedOrders = useAtomValue(selectedOrdersAtom);
  const committedFilters = useAtomValue(committedFiltersAtom);
  const { data: orderList } = useGetOrders();
  const { data: formList } = useGetOrderDownloadForms(true);
  const isRunning = useIsOrderListActionRunning();
  const [formId, setFormId] = useState<string>(DEFAULT_DOWNLOAD_FORM_ID);
  const [isExporting, setIsExporting] = useState(false);

  const forms = formList?.forms ?? [];
  // 고른 폼이 그 사이 사용안함이 되어 선택지에서 빠지면 기본양식으로 돌아간다.
  const form = forms.find(({ id }) => id === formId);
  const formName = form?.name ?? DEFAULT_DOWNLOAD_FORM_NAME;
  const columns = form?.columns ?? defaultDownloadColumns();

  const runExport = async (useSelection: boolean) => {
    setIsExporting(true);
    try {
      const { orders } = await exportOrders(
        useSelection ? { orderNumbers: [...selectedOrders] } : { filters: committedFilters },
      );
      if (orders.length === 0) {
        showAlert({ message: '다운로드할 주문이 없습니다.', type: 'warning' });
        return;
      }
      await writeOrderExportFile(buildOrderExportSheet(orders, columns), toExportFileName(formName, new Date()));
    } catch (error) {
      showAlert({ message: getErrorMessage(error, '주문 엑셀 다운로드에 실패했습니다.'), type: 'error' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    const target = describeExportTarget(selectedOrders.length, orderList?.total, formName);
    if (target.kind !== 'confirm') {
      showAlert({ message: target.message, type: 'warning' });
      return;
    }
    showAlert({
      title: '주문 엑셀 다운로드',
      message: target.message,
      showCancel: true,
      onConfirm: () => runExport(target.useSelection),
    });
  };

  return (
    <div className="ml-auto flex items-center gap-3">
      <Select value={form ? formId : DEFAULT_DOWNLOAD_FORM_ID} onValueChange={setFormId}>
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={DEFAULT_DOWNLOAD_FORM_ID}>{DEFAULT_DOWNLOAD_FORM_NAME}</SelectItem>
          {forms.map(({ id, name }) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="outline" size="sm" onClick={handleDownload} disabled={isExporting || isRunning}>
        {isExporting ? '다운로드 중...' : '엑셀 다운로드'}
      </Button>
      <Button variant="link" size="sm" asChild className="px-0">
        <Link href={ORDER_DOWNLOAD_FORM_SETTINGS_HREF}>폼 설정</Link>
      </Button>
    </div>
  );
};
