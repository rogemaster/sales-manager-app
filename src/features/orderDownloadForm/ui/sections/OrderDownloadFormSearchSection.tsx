'use client';

import { useAtom } from 'jotai';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { downloadFormIsActiveFilterAtom } from '@/features/orderExcelForm/store/orderExcelForm.store';

/** 검색 영역 — 사용여부 라디오(사용함/사용안함). 고르는 즉시 목록에 적용한다. */
export const OrderDownloadFormSearchSection = () => {
  const [isActive, setIsActive] = useAtom(downloadFormIsActiveFilterAtom);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-[3px] rounded-full bg-primary" />
          <CardTitle className="text-sm">검색 및 필터</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="space-y-1">
          <div className="px-6 py-1">
            <div className="flex h-12 items-center gap-4">
              <Label className="w-20 text-right">사용여부</Label>
              <RadioGroup
                value={String(isActive)}
                onValueChange={(value) => setIsActive(value === 'true')}
                className="flex items-center gap-6"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="true" id="order-download-form-active" />
                  <Label htmlFor="order-download-form-active">사용함</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="false" id="order-download-form-inactive" />
                  <Label htmlFor="order-download-form-inactive">사용안함</Label>
                </div>
              </RadioGroup>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
