'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OrderExcelUploadResult } from '../hooks/useOrderExcelUpload';

/** 업로드 오류 목록 — 오류가 있을 때만 보인다. 전부 보여준다(첫 오류만 보이면 고치고 올리기를 오류 수만큼 반복한다). */
export const OrderExcelUploadResultSection = ({ result }: { result: OrderExcelUploadResult | null }) => {
  if (!result || result.errors.length === 0) return null;
  const errorRowCount = new Set(result.errors.map(({ row }) => row)).size;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-[3px] rounded-full bg-primary" />
            <CardTitle className="text-sm">
              업로드 결과: {result.formName} · {result.total}건 중 오류 {errorRowCount}건
            </CardTitle>
          </div>
          <CardDescription>아무것도 등록하지 않았습니다. 파일을 고쳐 다시 올려주세요.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-border/60">
          {result.errors.map(({ row, message }, index) => (
            <li key={`${row}-${index}`} className="flex gap-6 px-6 py-2">
              <span className="w-16 shrink-0">{row}행</span>
              <span>{message}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
