'use client';

import { ChangeEvent, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAlert } from '@/hooks/useAlert';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { useGetOrderInvoiceForms } from '@/features/orderInvoiceForm/api/useGetOrderInvoiceForms';
import {
  DEFAULT_INVOICE_FORM_COLUMNS,
  DEFAULT_INVOICE_FORM_ID,
  DEFAULT_INVOICE_FORM_NAME,
  ORDER_INVOICE_FORM_SETTINGS_HREF,
} from '@/features/orderInvoiceForm/constant/orderInvoiceForm.constant';
import { downloadInvoiceTemplate } from '@/features/orderInvoiceForm/util/invoiceTemplate';
import { INVOICE_EXCEL_FIRST_ROW } from '@/features/order/util/invoiceExcelSheet';
import { InvoiceExcelUploadTarget } from '../hooks/useInvoiceExcelUpload';

type Props = {
  onSelectFile: (target: InvoiceExcelUploadTarget, file: File) => void;
  onClose: () => void;
};

/** 송장 엑셀 업로드 — 폼(기본양식이면 택배사도)을 고르고 파일을 선택한다. 읽기·검증·저장은 useInvoiceExcelUpload가 한다. */
export const InvoiceExcelUploadDialog = ({ onSelectFile, onClose }: Props) => {
  const { showAlert } = useAlert();
  const { data, isError } = useGetOrderInvoiceForms(true);
  const [formId, setFormId] = useState<string>(DEFAULT_INVOICE_FORM_ID);
  // 기본양식에서 직접 고른 택배사만 담는다. 폼의 택배사를 섞으면 폼이 사라졌을 때 그 값이 기본양식에 남는다.
  const [defaultCompany, setDefaultCompany] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const forms = data?.forms ?? [];
  // 고른 폼이 그 사이 사용안함이 되어 선택지에서 빠지면 기본양식으로 돌아간다.
  const form = forms.find(({ id }) => id === formId);
  const target: InvoiceExcelUploadTarget = form
    ? {
        formName: form.name,
        deliveryCompany: form.deliveryCompany,
        orderNumberColumn: form.orderNumberColumn,
        invoiceNumberColumn: form.invoiceNumberColumn,
      }
    : { formName: DEFAULT_INVOICE_FORM_NAME, deliveryCompany: defaultCompany, ...DEFAULT_INVOICE_FORM_COLUMNS };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // 고친 같은 파일을 다시 고를 수 있게
    if (!file) return;
    onClose();
    onSelectFile(target, file);
  };

  const handleTemplate = async () => {
    try {
      await downloadInvoiceTemplate(target.formName, target);
    } catch (error) {
      showAlert({ message: getErrorMessage(error, '송장등록 양식을 내려받지 못했습니다.'), type: 'error' });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>송장 엑셀 업로드</DialogTitle>
          <DialogDescription>
            파일의 모든 주문을 아래 택배사로 등록합니다. 쇼핑몰 전송은 등록한 뒤 송장전송으로 따로 합니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="invoice-excel-form">송장등록 폼</Label>
              <Button asChild variant="link" size="sm" className="h-auto p-0">
                <Link href={ORDER_INVOICE_FORM_SETTINGS_HREF}>폼 설정</Link>
              </Button>
            </div>
            <Select value={form ? formId : DEFAULT_INVOICE_FORM_ID} onValueChange={setFormId}>
              <SelectTrigger id="invoice-excel-form" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT_INVOICE_FORM_ID}>{DEFAULT_INVOICE_FORM_NAME}</SelectItem>
                {forms.map(({ id, name }) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isError && <p className="text-sm text-destructive">송장등록 폼을 불러오지 못했습니다.</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoice-excel-company">택배사</Label>
            {/* 폼을 고르면 폼에 지정된 택배사로 고정한다(사용자). 기본양식만 여기서 고른다. */}
            <Select value={target.deliveryCompany} onValueChange={setDefaultCompany} disabled={form !== undefined}>
              <SelectTrigger id="invoice-excel-company" className="w-full">
                <SelectValue placeholder="택배사 선택" />
              </SelectTrigger>
              <SelectContent>
                {DELIVERY_COMPANY.map(({ id, name }) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-sm text-muted-foreground">
            주문번호 {target.orderNumberColumn}열 · 송장번호 {target.invoiceNumberColumn}열 · {INVOICE_EXCEL_FIRST_ROW}
            행부터 읽음
          </p>
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <Button type="button" variant="outline" onClick={handleTemplate}>
            양식 다운로드
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              취소
            </Button>
            <Button type="button" onClick={() => fileRef.current?.click()} disabled={target.deliveryCompany === ''}>
              파일 선택
            </Button>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleFile} />
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
