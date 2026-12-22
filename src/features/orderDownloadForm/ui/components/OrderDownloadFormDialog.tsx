'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAlert } from '@/hooks/useAlert';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { TEXT_LIMITS } from '@/shared/utils/textLimit';
import {
  getOrderDownloadField,
  ORDER_DOWNLOAD_FIELDS,
  OrderDownloadFieldKey,
} from '../../constant/orderDownloadField.constant';
import { DOWNLOAD_FORM_NAME_MAX_LENGTH } from '../../constant/orderDownloadForm.constant';
import { OrderDownloadColumn, OrderDownloadFormWriteBody } from '../../types/orderDownloadForm.types';
import { findDownloadColumnsProblem, findDownloadFormNameLengthProblem } from '../../util/downloadFormRule';
import { useCreateOrderDownloadForm, useUpdateOrderDownloadForm } from '../../api/useOrderDownloadFormMutations';

export type OrderDownloadFormDialogState =
  | { mode: 'create'; initial: OrderDownloadFormWriteBody }
  | { mode: 'edit'; formId: string; initial: OrderDownloadFormWriteBody };

type Props = { state: OrderDownloadFormDialogState; onClose: () => void };

// 작업을 실수로 잃지 않게 바깥 클릭·ESC로 닫지 않는다(등록 폼 모달과 같다). 닫기는 [취소]뿐이다.
const preventDefault = (event: Event) => event.preventDefault();

const move = <T,>(list: readonly T[], from: number, to: number): T[] => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/**
 * 다운로드 폼 만들기·수정·복제 공용 모달. 고른 항목이 열 순서대로 위에 모이고 ↑↓로 순서를 바꾼다(드래그 라이브러리를
 * 들이지 않는다). 제목을 비우면 항목 이름을 쓴다(사용자). 열 규칙은 route와 같은 findDownloadColumnsProblem으로 미리 막고,
 * 이름 중복은 서버가 판정한다 — 이 화면은 사용여부 한쪽 목록만 갖고 있어 다른 쪽 이름을 모른다.
 */
export const OrderDownloadFormDialog = ({ state, onClose }: Props) => {
  const { showAlert } = useAlert();
  const [name, setName] = useState(state.initial.name);
  // 정본에서 사라진 항목은 처음부터 뺀다 — 남겨 두면 저장이 '알 수 없는 항목'으로 막혀 폼을 고칠 수 없다.
  const [columns, setColumns] = useState<OrderDownloadColumn[]>(() =>
    state.initial.columns.filter(({ field }) => getOrderDownloadField(field)),
  );

  const { mutate: createForm, isPending: isCreating } = useCreateOrderDownloadForm();
  const { mutate: updateForm, isPending: isUpdating } = useUpdateOrderDownloadForm();
  const isSaving = isCreating || isUpdating;

  const problem = findDownloadColumnsProblem(columns);
  // 길이는 저장 버튼을 막지 않고 저장할 때 알린다 — 복제 이름이 상한을 넘을 수 있고, 사용자가 알림을 보고 직접 고친다(사용자).
  const canSave = name.trim() !== '' && problem === null && !isSaving;

  const selected = new Set(columns.map(({ field }) => field));
  const unselected = ORDER_DOWNLOAD_FIELDS.filter(({ key }) => !selected.has(key));

  const addField = (field: OrderDownloadFieldKey) => setColumns((prev) => [...prev, { field, header: '' }]);
  const removeAt = (index: number) => setColumns((prev) => prev.filter((_, i) => i !== index));
  const moveAt = (from: number, to: number) => setColumns((prev) => move(prev, from, to));
  const setHeaderAt = (index: number, header: string) =>
    setColumns((prev) => prev.map((column, i) => (i === index ? { ...column, header } : column)));

  const handleCancel = () => {
    const changed = name !== state.initial.name || JSON.stringify(columns) !== JSON.stringify(state.initial.columns);
    if (!changed) return onClose();
    showAlert({
      title: '작업 취소',
      message: '작업 내용이 사라집니다. 닫으시겠습니까?',
      showCancel: true,
      onConfirm: onClose,
    });
  };

  const handleSave = () => {
    const lengthProblem = findDownloadFormNameLengthProblem(name);
    if (lengthProblem) {
      showAlert({ message: lengthProblem, type: 'warning' });
      return;
    }
    const body: OrderDownloadFormWriteBody = {
      name: name.trim(),
      columns: columns.map(({ field, header }) => ({ field, header: header.trim() })),
    };
    const callbacks = {
      onSuccess: () => {
        showAlert({ message: '다운로드 폼을 저장했습니다.', type: 'success' });
        onClose();
      },
      onError: (error: Error) =>
        showAlert({ message: getErrorMessage(error, '다운로드 폼 저장에 실패했습니다.'), type: 'error' }),
    };
    if (state.mode === 'edit') updateForm({ id: state.formId, body }, callbacks);
    else createForm(body, callbacks);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && handleCancel()}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={preventDefault}
        onInteractOutside={preventDefault}
        className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>{state.mode === 'edit' ? '다운로드 폼 수정' : '다운로드 폼 만들기'}</DialogTitle>
          <DialogDescription>
            내려받을 항목을 고르고 순서를 정하세요. 엑셀 제목을 비워 두면 항목 이름을 씁니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="order-download-form-name">폼 이름</Label>
          <Input
            id="order-download-form-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={DOWNLOAD_FORM_NAME_MAX_LENGTH}
          />
        </div>

        {/* 항목 목록만 스크롤한다(등록 폼 모달과 같은 이유 — ScrollArea는 flex 자식 안에서 저장 영역을 덮는다). */}
        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border/60">
          <div className="divide-y divide-border/60">
            {columns.map(({ field, header }, index) => {
              const label = getOrderDownloadField(field)?.label ?? field;
              return (
                <div key={field} className="flex items-center gap-3 px-4 py-2">
                  <Checkbox checked onCheckedChange={() => removeAt(index)} aria-label={`${label} 빼기`} />
                  <span className="w-8 text-center text-muted-foreground">{index + 1}</span>
                  <span className="w-32 truncate" title={label}>
                    {label}
                  </span>
                  <Input
                    value={header}
                    placeholder={label}
                    onChange={(e) => setHeaderAt(index, e.target.value)}
                    maxLength={TEXT_LIMITS.shortText}
                    className="flex-1"
                    aria-label={`${label} 엑셀 제목`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={index === 0}
                    onClick={() => moveAt(index, index - 1)}
                    aria-label={`${label} 위로`}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={index === columns.length - 1}
                    onClick={() => moveAt(index, index + 1)}
                    aria-label={`${label} 아래로`}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            {unselected.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-3 px-4 py-2 text-muted-foreground">
                <Checkbox checked={false} onCheckedChange={() => addField(key)} aria-label={`${label} 넣기`} />
                <span className="w-8" />
                <span className="truncate">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="shrink-0 items-center sm:justify-between">
          <p className="text-sm text-destructive">{problem}</p>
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
