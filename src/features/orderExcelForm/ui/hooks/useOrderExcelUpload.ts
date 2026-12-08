'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAlert } from '@/hooks/useAlert';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { getSheetRow } from '@/components/excel/utils/sheetRows';
import { bulkCreateOrders, OrderBulkRowErrorsError } from '@/features/order/api/bulkCreateOrders';
import { ORDER_LIST_QUERY_KEY } from '@/features/order/constant/queryKey.constant';
import { getOrderExcelField } from '../../constant/orderExcelField.constant';
import { ORDER_EXCEL_MAX_ROWS } from '../../constant/orderExcelForm.constant';
import { OrderExcelMappings } from '../../types/orderExcelForm.types';
import { findMissingHeaders, mapSheetRow } from '../../util/formHeaders';
import { findShopOrderNumberDuplicates, OrderExcelRowInput, validateOrderExcelRow } from '../../util/orderExcelRow';
import { readOrderExcelFile } from '../../util/readOrderExcelFile';

/** 업로드할 폼. 기본 양식은 formId 'DEFAULT'. */
export interface OrderExcelUploadTarget {
  formId: string;
  name: string;
  mappings: OrderExcelMappings;
}

/** 오류 목록 — row는 엑셀 시트 행 번호. 오류가 하나라도 있으면 아무것도 저장하지 않는다(사용자). */
export interface OrderExcelUploadResult {
  formName: string;
  total: number;
  errors: { row: number; message: string }[];
}

/** 원래 값으로 읽을 제목 — 숫자 칸(쉼표 서식)과 결제일(엑셀 날짜 일련번호). */
const rawReadHeaders = (mappings: OrderExcelMappings): string[] =>
  Object.entries(mappings)
    .filter(([, key]) => {
      const kind = getOrderExcelField(key)?.kind;
      return kind === 'number' || kind === 'date';
    })
    .map(([header]) => header);

const toCellValue = (value: unknown): string | number | null => {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' ? value : String(value);
};

const toRowInput = (row: Record<string, unknown>, mappings: OrderExcelMappings): OrderExcelRowInput =>
  Object.fromEntries(Object.entries(mapSheetRow(row, mappings)).map(([key, value]) => [key, toCellValue(value)]));

/**
 * 주문 엑셀 업로드 흐름 — 파일 읽기 → 제목 확인 → 매칭 → 검증 → (오류 없으면) 확인 → 저장.
 * 미리보기는 없다(사용자). 화면 검증과 서버 검증이 같은 함수(validateOrderExcelRow)라 서버 오류는 기존 주문 중복·동시 저장 때만 난다.
 */
export const useOrderExcelUpload = () => {
  const { showAlert } = useAlert();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<OrderExcelUploadResult | null>(null);
  const [isReading, setIsReading] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: ({ formId, rows }: { formId: string; rows: OrderExcelRowInput[] }) => bulkCreateOrders(formId, rows),
  });

  const isUploading = isReading || isPending;

  useEffect(() => {
    if (!isUploading) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isUploading]);

  const upload = async (target: OrderExcelUploadTarget, file: File) => {
    setResult(null);
    setIsReading(true);
    const read = await readOrderExcelFile(file, rawReadHeaders(target.mappings)).finally(() => setIsReading(false));

    if (!read.ok) return showAlert({ message: read.error, type: 'error' });
    if (read.rows.length === 0) return showAlert({ message: '등록할 주문이 없습니다.', type: 'warning' });
    if (read.rows.length > ORDER_EXCEL_MAX_ROWS) {
      return showAlert({ message: `한 번에 최대 ${ORDER_EXCEL_MAX_ROWS}건까지 등록할 수 있습니다.`, type: 'warning' });
    }

    const missing = findMissingHeaders(target.mappings, read.headers);
    if (missing.length > 0) {
      return showAlert({
        message: `이 파일은 '${target.name}' 형식과 다릅니다 — 없는 제목: ${missing.join(', ')}`,
        type: 'error',
      });
    }

    const inputs = read.rows.map((row) => toRowInput(row, target.mappings));
    const sheetRows = read.rows.map((row) => getSheetRow(row as Parameters<typeof getSheetRow>[0]));
    const toResult = (errors: { rowIndex: number; error: string }[]): OrderExcelUploadResult => ({
      formName: target.name,
      total: inputs.length,
      errors: errors
        .map(({ rowIndex, error }) => ({ row: sheetRows[rowIndex], message: error }))
        .sort((a, b) => a.row - b.row),
    });

    const errors: { rowIndex: number; error: string }[] = [];
    inputs.forEach((input, rowIndex) => {
      const validated = validateOrderExcelRow(input);
      if (!validated.ok) validated.errors.forEach((error) => errors.push({ rowIndex, error }));
    });
    findShopOrderNumberDuplicates(inputs).forEach((error, rowIndex) => errors.push({ rowIndex, error }));
    if (errors.length > 0) return setResult(toResult(errors));

    showAlert({
      title: '주문 엑셀 등록',
      message: `${inputs.length}건을 등록합니다.`,
      showCancel: true,
      onConfirm: () =>
        mutate(
          { formId: target.formId, rows: inputs },
          {
            onSuccess: ({ count }) => {
              queryClient.invalidateQueries({ queryKey: [ORDER_LIST_QUERY_KEY] });
              showAlert({ message: `${count}건의 주문을 등록했습니다.`, type: 'success' });
            },
            onError: (error) => {
              if (error instanceof OrderBulkRowErrorsError) return setResult(toResult(error.errors));
              showAlert({ message: getErrorMessage(error, '주문 엑셀 등록에 실패했습니다.'), type: 'error' });
            },
          },
        ),
    });
  };

  return { upload, result, isUploading };
};
