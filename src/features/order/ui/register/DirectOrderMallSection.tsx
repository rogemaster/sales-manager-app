'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetOrderExcelForms } from '@/features/orderExcelForm/api/useGetOrderExcelForms';
import {
  DEFAULT_EXCEL_FORM_ID,
  DEFAULT_EXCEL_FORM_NAME,
} from '@/features/orderExcelForm/constant/orderExcelForm.constant';
import { DirectOrderFormValues } from '../../util/directOrderForm';
import { DirectOrderField } from './DirectOrderField';

/** 쇼핑몰(엑셀폼 몰) · 쇼핑몰주문번호 · 결제일. 쇼핑몰은 기본양식 + 사용 중인 엑셀폼만 고른다(2026-12-18 사용자). */
export const DirectOrderMallSection = () => {
  const { control, register } = useFormContext<DirectOrderFormValues>();
  const { data } = useGetOrderExcelForms(true);
  const forms = [{ id: DEFAULT_EXCEL_FORM_ID, name: DEFAULT_EXCEL_FORM_NAME }, ...(data?.forms ?? [])];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-[3px] rounded-full bg-primary" />
          <CardTitle className="text-sm">쇼핑몰</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-4 pt-6">
        <DirectOrderField name="formId" label="쇼핑몰" required>
          <Controller
            control={control}
            name="formId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="formId" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {forms.map(({ id, name }) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </DirectOrderField>
        <DirectOrderField name="shopOrderNumber" required={false}>
          <Input id="shopOrderNumber" placeholder="비우면 자동 생성" {...register('shopOrderNumber')} />
        </DirectOrderField>
        <DirectOrderField name="paymentDate">
          <Input id="paymentDate" type="datetime-local" {...register('paymentDate')} />
        </DirectOrderField>
      </CardContent>
    </Card>
  );
};
