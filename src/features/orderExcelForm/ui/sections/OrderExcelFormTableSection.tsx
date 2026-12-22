'use client';

import { ChangeEvent, useRef } from 'react';
import { useAtomValue } from 'jotai';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAlert } from '@/hooks/useAlert';
import { usePermission } from '@/features/auth/hook/usePermission';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { excelDownload } from '@/components/excel/utils/excelDownload';
import { getOrderExcelField } from '../../constant/orderExcelField.constant';
import { DEFAULT_EXCEL_FORM_ID, DEFAULT_EXCEL_FORM_NAME } from '../../constant/orderExcelForm.constant';
import { OrderExcelFormWriteBody, OrderExcelMappings } from '../../types/orderExcelForm.types';
import { useGetOrderExcelForms } from '../../api/useGetOrderExcelForms';
import { useUpdateOrderExcelFormStatus } from '../../api/useOrderExcelFormMutations';
import { isActiveFilterAtom } from '../../store/orderExcelForm.store';
import { extractFormHeaders } from '../../util/formHeaders';
import { defaultFormHeaders, defaultFormMappings } from '../../util/formMapping';
import { readExcelFirstRow } from '../../util/readOrderExcelFile';
import { toSheetName } from '../../util/formDownload';
import { OrderExcelUploadTarget } from '../hooks/useOrderExcelUpload';
import { OrderExcelFormDialogState } from '../components/OrderExcelFormDialog';

// 열 너비를 고정한다(table-fixed). 자동 너비면 폼이 있을 때(스위치·수정 버튼)와 없을 때(기본양식 한 줄)에 열 너비가 달라져
// 제목 줄이 좌우로 흔들린다. 폼이름은 남는 폭을 쓰고, 나머지는 버튼(sm)·날짜가 들어갈 폭이다.
const TABLE_HEAD = [
  { title: '폼이름', width: '' },
  { title: '사용여부', width: 'w-28' },
  { title: '생성일', width: 'w-32' },
  { title: '복제', width: 'w-24' },
  { title: '수정', width: 'w-24' },
  { title: '업로드', width: 'w-24' },
  { title: '다운로드', width: 'w-32' },
];

/** 목록에 보이는 한 행. 기본 양식은 DB 행이 아니라 이 화면이 맨 위에 붙인다. */
interface FormRow {
  id: string;
  name: string;
  headers: string[];
  mappings: OrderExcelMappings;
  isActive: boolean;
  createdAt: string;
  isDefault: boolean;
}

const DEFAULT_ROW: FormRow = {
  id: DEFAULT_EXCEL_FORM_ID,
  name: DEFAULT_EXCEL_FORM_NAME,
  headers: defaultFormHeaders(),
  mappings: defaultFormMappings(),
  isActive: true,
  createdAt: '-',
  isDefault: true,
};

/** 다운로드 양식의 숫자 서식 칸 — 숫자 필드로 매칭된 제목. */
const numericHeadersOf = (mappings: OrderExcelMappings): string[] =>
  Object.entries(mappings)
    .filter(([, key]) => getOrderExcelField(key)?.kind === 'number')
    .map(([header]) => header);

type Props = {
  onOpenDialog: (state: OrderExcelFormDialogState) => void;
  onUpload: (target: OrderExcelUploadTarget, file: File) => void;
  isUploading: boolean;
};

export const OrderExcelFormTableSection = ({ onOpenDialog, onUpload, isUploading }: Props) => {
  const { showAlert } = useAlert();
  const isActive = useAtomValue(isActiveFilterAtom);
  const { data, isError, isFetching, refetch } = useGetOrderExcelForms(isActive);
  // 로그인 정보(워크스페이스·등급)가 들어오기 전에는 쿼리가 꺼져 있고, 등급은 기본값 operator라 버튼이 숨는다.
  // 그 사이에 기본양식 한 줄과 버튼 없는 표를 그리면 목록·버튼이 따로 도착하며 표 크기가 두세 번 바뀐다 — 데이터가 올 때까지
  // 다른 목록처럼 '불러오는 중'을 보이고 한 번에 그린다. 쿼리는 등급과 같은 시점에 채워지는 ownerId로 켜진다.
  const isReady = data !== undefined;
  const { mutate: changeStatus } = useUpdateOrderExcelFormStatus();
  const canCreate = usePermission('orderExcelForm.create');
  const canUpdate = usePermission('orderExcelForm.update');
  const canChangeStatus = usePermission('orderExcelForm.changeStatus');

  const newFormFileRef = useRef<HTMLInputElement>(null);
  const uploadFileRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<OrderExcelUploadTarget | null>(null);

  const forms: FormRow[] = (data?.forms ?? []).map((form) => ({ ...form, isDefault: false }));
  // 기본 양식은 사용여부 필터와 무관하게 항상 맨 위에 보인다.
  const rows = [DEFAULT_ROW, ...forms];

  const handleNewFormFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const read = await readExcelFirstRow(file);
    if (!read.ok) return showAlert({ message: read.error, type: 'error' });
    const extracted = extractFormHeaders(read.firstRow);
    if (!extracted.ok) return showAlert({ message: extracted.error, type: 'error' });
    onOpenDialog({ mode: 'create', initial: { name: '', headers: extracted.headers, mappings: {} } });
  };

  const handleCopy = (row: FormRow) => {
    const initial: OrderExcelFormWriteBody = {
      name: `${row.name} (복사)`,
      headers: row.headers,
      mappings: row.mappings,
    };
    onOpenDialog({ mode: 'create', initial });
  };

  const handleUploadClick = (row: FormRow) => {
    uploadTargetRef.current = { formId: row.id, name: row.name, mappings: row.mappings };
    uploadFileRef.current?.click();
  };

  const handleUploadFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const target = uploadTargetRef.current;
    if (file && target) onUpload(target, file);
  };

  const handleStatusChange = (row: FormRow, next: boolean) =>
    changeStatus(
      { id: row.id, isActive: next },
      {
        onError: (error) =>
          showAlert({ message: getErrorMessage(error, '사용여부 변경에 실패했습니다.'), type: 'error' }),
      },
    );

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-[3px] rounded-full bg-primary" />
            <CardTitle className="text-sm">엑셀폼 관리</CardTitle>
          </div>
          {/* 버튼 높이(h-8)를 미리 잡아 버튼이 나타날 때 헤더 높이가 바뀌지 않게 한다. */}
          <div className="flex min-h-8 items-center gap-4">
            <CardDescription>총 {isReady ? forms.length : '-'}개의 엑셀폼</CardDescription>
            {isReady && canCreate && (
              <>
                <Button size="sm" onClick={() => newFormFileRef.current?.click()} disabled={isUploading}>
                  <Plus className="mr-2 h-4 w-4" />새 엑셀폼 만들기
                </Button>
                <input ref={newFormFileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleNewFormFile} />
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <input ref={uploadFileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleUploadFile} />
        {!isReady ? (
          // 조회가 실패하면 '불러오는 중'에 머물지 않고 알린다 — 데이터가 없다는 것만으로는 실패와 로딩을 가를 수 없다.
          isError ? (
            <div className="flex h-40 flex-col items-center justify-center gap-3">
              <p className="text-sm text-destructive">엑셀폼 목록을 불러오지 못했습니다.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                다시 시도
              </Button>
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">불러오는 중...</div>
          )
        ) : (
          <Table className="table-fixed">
            <TableHeader>
              <TableRow className="h-16 border-b border-border/40 bg-muted/60 hover:bg-muted/30">
                {TABLE_HEAD.map(({ title, width }, index) => (
                  <TableHead
                    key={title}
                    // 첫 열이 체크박스인 다른 목록과 달리 바로 글자로 시작하므로, 양끝 열에 카드 헤더와 같은 여백을 준다.
                    className={cn(
                      'text-center font-bold uppercase tracking-widest',
                      width,
                      index === 0 && 'pl-6',
                      index === TABLE_HEAD.length - 1 && 'pr-6',
                    )}
                  >
                    {title}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="group h-14 border-b border-border/70 transition-colors last:border-0 hover:bg-muted/30"
                >
                  <TableCell className="truncate pl-6 text-left" title={row.name}>
                    {row.name}
                  </TableCell>
                  <TableCell className="text-center">
                    {row.isDefault ? (
                      '-'
                    ) : (
                      <Switch
                        checked={row.isActive}
                        disabled={!canChangeStatus}
                        onCheckedChange={(next) => handleStatusChange(row, next)}
                        aria-label={`${row.name} 사용여부`}
                      />
                    )}
                  </TableCell>
                  <TableCell className="text-center">{row.createdAt}</TableCell>
                  <TableCell className="text-center">
                    {canCreate && (
                      <Button variant="outline" size="sm" onClick={() => handleCopy(row)} disabled={isUploading}>
                        복제
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {!row.isDefault && canUpdate && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isUploading}
                        onClick={() =>
                          onOpenDialog({
                            mode: 'edit',
                            formId: row.id,
                            initial: { name: row.name, headers: row.headers, mappings: row.mappings },
                          })
                        }
                      >
                        수정
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button size="sm" onClick={() => handleUploadClick(row)} disabled={!row.isActive || isUploading}>
                      업로드
                    </Button>
                  </TableCell>
                  <TableCell className="pr-6 text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!row.isActive}
                      onClick={() =>
                        excelDownload(
                          row.headers,
                          toSheetName(row.name),
                          numericHeadersOf(row.mappings),
                        ).downloadTemplate()
                      }
                    >
                      다운로드
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
