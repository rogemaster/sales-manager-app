'use client';

import { useEffect, useState } from 'react';
import { useAlert } from '@/hooks/useAlert';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { OrderExcelUploadResult } from '@/features/orderExcelForm/ui/hooks/useOrderExcelUpload';
import { InvoiceSaveRowErrorsError } from '@/features/order/api/saveOrderInvoices';
import { useSaveOrderInvoices } from '@/features/order/api/useSaveOrderInvoices';
import {
  findInvoiceExcelErrors,
  SheetRowError,
  toInvoiceSaveRows,
  toSheetRowErrors,
} from '@/features/order/util/invoiceExcelRow';
import {
  INVOICE_EXCEL_FIRST_ROW,
  InvoiceExcelColumns,
  readInvoiceExcelFile,
} from '@/features/order/util/invoiceExcelSheet';
import { ORDER_INVOICE_SAVE_MAX_ROWS } from '@/features/order/util/orderInvoiceWrite';

export interface InvoiceExcelUploadTarget extends InvoiceExcelColumns {
  formName: string;
  deliveryCompany: string;
}

/**
 * 송장 엑셀 업로드 흐름 — 파일 읽기 → 검증 → (오류 없으면) 확인 → 저장. 오류가 하나라도 있으면 저장하지 않는다(사용자).
 * 저장은 화면의 "저장"과 같은 API라 상태 규칙·수정 이력이 갈라지지 않는다. 몰 전송은 하지 않는다.
 */
export const useInvoiceExcelUpload = (onSaved: () => void) => {
  const { showAlert } = useAlert();
  const [result, setResult] = useState<OrderExcelUploadResult | null>(null);
  const [isReading, setIsReading] = useState(false);
  const { mutate: save, isPending } = useSaveOrderInvoices();
  const isUploading = isReading || isPending;

  useEffect(() => {
    if (!isUploading) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isUploading]);

  const upload = async (target: InvoiceExcelUploadTarget, file: File) => {
    setResult(null);
    setIsReading(true);
    const read = await readInvoiceExcelFile(file, target).finally(() => setIsReading(false));

    if (!read.ok) return showAlert({ message: read.error, type: 'error' });
    const { rows } = read;
    if (rows.length === 0) {
      return showAlert({
        message: `등록할 송장이 없습니다. 데이터는 ${INVOICE_EXCEL_FIRST_ROW}행부터 읽습니다.`,
        type: 'warning',
      });
    }
    if (rows.length > ORDER_INVOICE_SAVE_MAX_ROWS) {
      return showAlert({
        message: `한 번에 최대 ${ORDER_INVOICE_SAVE_MAX_ROWS.toLocaleString()}건까지 등록할 수 있습니다.`,
        type: 'warning',
      });
    }

    const showErrors = (errors: SheetRowError[]) =>
      setResult({ formName: target.formName, total: rows.length, errors });

    const errors = findInvoiceExcelErrors(rows, target.deliveryCompany);
    if (errors.length > 0) return showErrors(errors);

    const companyName =
      DELIVERY_COMPANY.find(({ id }) => id === target.deliveryCompany)?.name ?? target.deliveryCompany;
    showAlert({
      title: '송장 엑셀 등록',
      // 행 내용은 보여 주지 않는다 — 첫 행만 보이면 나머지가 왜 없는지 혼란스럽다(2026-12-23 사용자).
      message: `${companyName}(으)로 ${rows.length.toLocaleString()}건의 송장번호를 등록합니다.`,
      showCancel: true,
      onConfirm: () =>
        save(toInvoiceSaveRows(rows, target.deliveryCompany), {
          onSuccess: ({ savedCount, unchangedCount }) => {
            onSaved();
            const unchanged = unchangedCount > 0 ? `\n(변경 없음 ${unchangedCount}건)` : '';
            showAlert({
              message: `${companyName}(으)로 ${savedCount.toLocaleString()}건의 송장번호가 등록되었습니다.${unchanged}`,
              type: 'success',
            });
          },
          onError: (error) => {
            if (error instanceof InvoiceSaveRowErrorsError) return showErrors(toSheetRowErrors(rows, error.errors));
            showAlert({ message: getErrorMessage(error, '송장 엑셀 등록에 실패했습니다.'), type: 'error' });
          },
        }),
    });
  };

  return { upload, result, isReading, isUploading };
};
