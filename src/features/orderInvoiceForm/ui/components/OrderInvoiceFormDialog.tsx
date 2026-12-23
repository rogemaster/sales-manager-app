'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAlert } from '@/hooks/useAlert';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { OrderInvoiceFormWriteBody } from '../../types/orderInvoiceForm.types';
import { findInvoiceColumnsProblem, findInvoiceFormNameLengthProblem } from '../../util/invoiceFormRule';
import { useCreateOrderInvoiceForm, useUpdateOrderInvoiceForm } from '../../api/useOrderInvoiceFormMutations';

export type OrderInvoiceFormDialogState =
  | { mode: 'create'; initial: OrderInvoiceFormWriteBody }
  | { mode: 'edit'; formId: string; initial: OrderInvoiceFormWriteBody };

type Props = { state: OrderInvoiceFormDialogState; onClose: () => void };

// 작업을 실수로 잃지 않게 바깥 클릭·ESC로 닫지 않는다(다른 두 폼 모달과 같다). 닫기는 [취소]뿐이다.
const preventDefault = (event: Event) => event.preventDefault();

/** 송장등록 폼 만들기·수정·복제 공용 모달. 열 규칙은 route와 같은 함수로 미리 막고, 이름 중복은 서버가 판정한다. */
export const OrderInvoiceFormDialog = ({ state, onClose }: Props) => {
  const { showAlert } = useAlert();
  const [form, setForm] = useState<OrderInvoiceFormWriteBody>(state.initial);
  const patch = (next: Partial<OrderInvoiceFormWriteBody>) => setForm((prev) => ({ ...prev, ...next }));

  const { mutate: createForm, isPending: isCreating } = useCreateOrderInvoiceForm();
  const { mutate: updateForm, isPending: isUpdating } = useUpdateOrderInvoiceForm();
  const isSaving = isCreating || isUpdating;

  const columnsProblem = findInvoiceColumnsProblem(form);
  // 아직 적지 않은 칸을 오류로 보이지 않는다.
  const visibleProblem = form.orderNumberColumn && form.invoiceNumberColumn ? columnsProblem : null;
  // 이름 길이는 저장 버튼을 막지 않고 저장할 때 알린다(복제 이름이 상한을 넘을 수 있다).
  const canSave = form.name.trim() !== '' && form.deliveryCompany !== '' && columnsProblem === null && !isSaving;

  const handleCancel = () => {
    if (JSON.stringify(form) === JSON.stringify(state.initial)) return onClose();
    showAlert({
      title: '작업 취소',
      message: '작업 내용이 사라집니다. 닫으시겠습니까?',
      showCancel: true,
      onConfirm: onClose,
    });
  };

  const handleSave = () => {
    const lengthProblem = findInvoiceFormNameLengthProblem(form.name);
    if (lengthProblem) {
      showAlert({ message: lengthProblem, type: 'warning' });
      return;
    }
    const callbacks = {
      onSuccess: () => {
        showAlert({ message: '송장등록 폼을 저장했습니다.', type: 'success' });
        onClose();
      },
      onError: (error: Error) =>
        showAlert({ message: getErrorMessage(error, '송장등록 폼 저장에 실패했습니다.'), type: 'error' }),
    };
    if (state.mode === 'edit') updateForm({ id: state.formId, body: form }, callbacks);
    else createForm(form, callbacks);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && handleCancel()}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={preventDefault}
        onInteractOutside={preventDefault}
        className="sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{state.mode === 'edit' ? '송장등록 폼 수정' : '송장등록 폼 만들기'}</DialogTitle>
          <DialogDescription>
            택배사 엑셀에서 주문번호와 송장번호가 있는 열을 입력하세요. 2행부터 읽습니다. 1행은 제목 줄이어야 합니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="order-invoice-form-name">폼 이름</Label>
            <Input id="order-invoice-form-name" value={form.name} onChange={(e) => patch({ name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="order-invoice-form-company">택배사</Label>
            <Select value={form.deliveryCompany} onValueChange={(deliveryCompany) => patch({ deliveryCompany })}>
              <SelectTrigger id="order-invoice-form-company" className="w-full">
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="order-invoice-form-order-column">주문번호 열</Label>
              <Input
                id="order-invoice-form-order-column"
                value={form.orderNumberColumn}
                placeholder="예: B"
                maxLength={3}
                onChange={(e) => patch({ orderNumberColumn: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="order-invoice-form-invoice-column">송장번호 열</Label>
              <Input
                id="order-invoice-form-invoice-column"
                value={form.invoiceNumberColumn}
                placeholder="예: F"
                maxLength={3}
                onChange={(e) => patch({ invoiceNumberColumn: e.target.value.toUpperCase() })}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <p className="text-sm text-destructive">{visibleProblem}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
              취소
            </Button>
            <Button type="button" onClick={handleSave} disabled={!canSave}>
              저장
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
