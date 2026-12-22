'use client';

import { ChangeEvent, memo, useCallback, useRef, useState } from 'react';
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
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { ORDER_EXCEL_FIELDS, OrderExcelFieldKey } from '../../constant/orderExcelField.constant';
import { OrderExcelFormWriteBody, OrderExcelMappings } from '../../types/orderExcelForm.types';
import { extractFormHeaders, toColumnLetter } from '../../util/formHeaders';
import { findHeaderUsingField, findUnmappedRequiredFields, mergeMappingsForNewHeaders } from '../../util/formMapping';
import { readExcelFirstRow } from '../../util/readOrderExcelFile';
import { findFormNameLengthProblem } from '../../util/formNameRule';
import { ORDER_EXCEL_FORM_NAME_MAX_LENGTH } from '../../constant/orderExcelForm.constant';
import { useCreateOrderExcelForm, useUpdateOrderExcelForm } from '../../api/useOrderExcelFormMutations';

const UNMAPPED = '__none__';

export type OrderExcelFormDialogState =
  | { mode: 'create'; initial: OrderExcelFormWriteBody }
  | { mode: 'edit'; formId: string; initial: OrderExcelFormWriteBody };

type Props = { state: OrderExcelFormDialogState; onClose: () => void };

const FIELD_OPTIONS = ORDER_EXCEL_FIELDS.map(({ key, label, required }) => ({
  key,
  text: required ? `${label} *` : label,
}));

type MappingRowProps = {
  header: string;
  index: number;
  field: OrderExcelFieldKey | undefined;
  onSelect: (header: string, value: string) => void;
};

/**
 * 제목 한 줄. memo로 감싸 폼 이름을 칠 때 제목 줄(30~60개 Select)이 다시 그려지지 않게 한다 — 다시 그리면 글자마다
 * 전체 Select를 새로 그려 입력이 늦게 따라온다(한글 조합 중에 특히 두드러진다).
 */
const MappingRow = memo(({ header, index, field, onSelect }: MappingRowProps) => (
  <div className="flex items-center gap-3 px-4 py-2">
    <span className="w-10 text-center text-muted-foreground">{toColumnLetter(index)}</span>
    <span className="flex-1 truncate" title={header}>
      {header}
    </span>
    <Select value={field ?? UNMAPPED} onValueChange={(value) => onSelect(header, value)}>
      <SelectTrigger className="w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={UNMAPPED}>선택 안 함</SelectItem>
        {FIELD_OPTIONS.map(({ key, text }) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
));
MappingRow.displayName = 'MappingRow';

// 매칭 작업을 실수로 잃지 않게 바깥 클릭·ESC로 닫지 않는다. 닫기는 [취소]뿐이다.
const preventDefault = (event: Event) => event.preventDefault();

/** 엑셀폼 만들기·수정·복제 공용 모달. 자동 매칭 없이 제목마다 주문 필드를 직접 고른다(사용자). */
export const OrderExcelFormDialog = ({ state, onClose }: Props) => {
  const { showAlert } = useAlert();
  const [name, setName] = useState(state.initial.name);
  const [headers, setHeaders] = useState(state.initial.headers);
  const [mappings, setMappings] = useState<OrderExcelMappings>(state.initial.mappings);
  const fileRef = useRef<HTMLInputElement>(null);

  const { mutate: createForm, isPending: isCreating } = useCreateOrderExcelForm();
  const { mutate: updateForm, isPending: isUpdating } = useUpdateOrderExcelForm();
  const isSaving = isCreating || isUpdating;

  const unmapped = findUnmappedRequiredFields(mappings);
  const canSave = name.trim() !== '' && unmapped.length === 0 && !isSaving;

  // handleSelect를 렌더마다 새로 만들면 MappingRow의 memo가 무의미해진다. 최신 매칭·제목은 ref로 읽어 함수를 고정한다.
  const latest = useRef({ mappings, headers });
  latest.current = { mappings, headers };

  const handleSelect = useCallback(
    (header: string, value: string) => {
      const { mappings, headers } = latest.current;
      if (value === UNMAPPED) {
        setMappings((prev) => {
          const next = { ...prev };
          delete next[header];
          return next;
        });
        return;
      }
      const field = value as OrderExcelFieldKey;
      const other = findHeaderUsingField(mappings, field, header);
      if (other !== null) {
        // 같은 필드를 두 제목에 고를 수 없다 — 알리고 원래 값을 유지한다(사용자).
        showAlert({
          message: `${toColumnLetter(headers.indexOf(other))}열(${other})에서 이미 선택된 필드입니다.`,
          type: 'warning',
        });
        return;
      }
      setMappings((prev) => ({ ...prev, [header]: field }));
    },
    [showAlert],
  );

  const handleReupload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const read = await readExcelFirstRow(file);
    if (!read.ok) return showAlert({ message: read.error, type: 'error' });
    const extracted = extractFormHeaders(read.firstRow);
    if (!extracted.ok) return showAlert({ message: extracted.error, type: 'error' });
    setHeaders(extracted.headers);
    setMappings((prev) => mergeMappingsForNewHeaders(prev, extracted.headers));
  };

  const handleCancel = () => {
    if (Object.keys(mappings).length === 0) return onClose();
    showAlert({
      title: '작업 취소',
      message: '작업 내용이 사라집니다. 닫으시겠습니까?',
      showCancel: true,
      onConfirm: onClose,
    });
  };

  const handleSave = () => {
    // 길이는 저장 버튼을 막지 않고 저장할 때 알린다 — 복제 이름이 상한을 넘을 수 있고, 사용자가 보고 직접 고친다(사용자).
    const lengthProblem = findFormNameLengthProblem(name, ORDER_EXCEL_FORM_NAME_MAX_LENGTH);
    if (lengthProblem) {
      showAlert({ message: lengthProblem, type: 'warning' });
      return;
    }
    const body: OrderExcelFormWriteBody = { name: name.trim(), headers, mappings };
    const callbacks = {
      onSuccess: () => {
        showAlert({ message: '엑셀폼을 저장했습니다.', type: 'success' });
        onClose();
      },
      onError: (error: Error) =>
        showAlert({ message: getErrorMessage(error, '엑셀폼 저장에 실패했습니다.'), type: 'error' }),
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
          <DialogTitle>{state.mode === 'edit' ? '엑셀폼 수정' : '엑셀폼 만들기'}</DialogTitle>
          <DialogDescription>
            엑셀 제목마다 서비스 주문 필드를 선택하세요. 선택하지 않은 제목은 업로드할 때 무시합니다.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="order-excel-form-name">폼 이름(쇼핑몰명)</Label>
          <Input
            id="order-excel-form-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={ORDER_EXCEL_FORM_NAME_MAX_LENGTH}
          />
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">쇼핑몰주문번호는 상품 줄마다 다른 번호여야 합니다.</p>
          {state.mode === 'edit' && (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                폼 파일 다시 올리기
              </Button>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleReupload} />
            </>
          )}
        </div>

        {/* 제목 목록만 스크롤한다. Radix ScrollArea는 높이가 정해지지 않은 flex 자식 안에서 내용만큼 늘어나 아래 저장 영역을
            덮으므로, 남은 높이(min-h-0 flex-1)를 받는 일반 스크롤 영역을 쓴다. */}
        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border/60">
          <div className="divide-y divide-border/60">
            {headers.map((header, index) => (
              <MappingRow key={header} header={header} index={index} field={mappings[header]} onSelect={handleSelect} />
            ))}
          </div>
        </div>

        <DialogFooter className="shrink-0 items-center sm:justify-between">
          <p className="text-sm text-destructive">
            {unmapped.length > 0 && `필수 필드 ${unmapped.length}개 미매칭: ${unmapped.join(', ')}`}
          </p>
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
