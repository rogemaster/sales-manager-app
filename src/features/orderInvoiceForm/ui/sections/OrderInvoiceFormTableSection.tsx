'use client';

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
import { invoiceFormIsActiveFilterAtom } from '@/features/orderExcelForm/store/orderExcelForm.store';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import {
  DEFAULT_INVOICE_FORM_COLUMNS,
  DEFAULT_INVOICE_FORM_ID,
  DEFAULT_INVOICE_FORM_NAME,
} from '../../constant/orderInvoiceForm.constant';
import { OrderInvoiceForm, OrderInvoiceFormWriteBody } from '../../types/orderInvoiceForm.types';
import { toInvoiceFormCopyName } from '../../util/invoiceFormRule';
import { downloadInvoiceTemplate } from '../../util/invoiceTemplate';
import { useGetOrderInvoiceForms } from '../../api/useGetOrderInvoiceForms';
import { useUpdateOrderInvoiceFormStatus } from '../../api/useOrderInvoiceFormMutations';
import { OrderInvoiceFormDialogState } from '../components/OrderInvoiceFormDialog';

// 열 너비 고정(table-fixed) — 등록 폼 탭과 같은 이유(기본양식 한 줄일 때와 폼이 있을 때 제목 줄이 흔들리지 않게).
const TABLE_HEAD = [
  { title: '폼이름', width: '' },
  { title: '택배사', width: 'w-36' },
  { title: '주문번호 열', width: 'w-32' },
  { title: '송장번호 열', width: 'w-32' },
  { title: '사용여부', width: 'w-28' },
  { title: '생성일', width: 'w-32' },
  { title: '복제', width: 'w-24' },
  { title: '수정', width: 'w-24' },
  { title: '다운로드', width: 'w-32' },
];

interface FormRow extends OrderInvoiceForm {
  isDefault: boolean;
}

const EMPTY_FORM: OrderInvoiceFormWriteBody = {
  name: '',
  deliveryCompany: '',
  orderNumberColumn: '',
  invoiceNumberColumn: '',
};

/** 기본양식은 DB 행이 아니라 이 화면이 맨 위에 붙인다 — 택배사는 업로드할 때 고르므로 비어 있다. */
const DEFAULT_ROW: FormRow = {
  id: DEFAULT_INVOICE_FORM_ID,
  name: DEFAULT_INVOICE_FORM_NAME,
  deliveryCompany: '',
  ...DEFAULT_INVOICE_FORM_COLUMNS,
  isActive: true,
  createdAt: '-',
  isDefault: true,
};

const deliveryCompanyName = (row: FormRow) =>
  row.isDefault
    ? '업로드 시 선택'
    : (DELIVERY_COMPANY.find(({ id }) => id === row.deliveryCompany)?.name ?? row.deliveryCompany);

const toWriteBody = (row: FormRow, name: string): OrderInvoiceFormWriteBody => ({
  name,
  deliveryCompany: row.deliveryCompany,
  orderNumberColumn: row.orderNumberColumn,
  invoiceNumberColumn: row.invoiceNumberColumn,
});

type Props = { onOpenDialog: (state: OrderInvoiceFormDialogState) => void };

export const OrderInvoiceFormTableSection = ({ onOpenDialog }: Props) => {
  const { showAlert } = useAlert();
  const isActive = useAtomValue(invoiceFormIsActiveFilterAtom);
  const { data, isError, isFetching, refetch } = useGetOrderInvoiceForms(isActive);
  // 로그인 정보가 들어오기 전에는 쿼리가 꺼져 있고 버튼이 숨는다 — 등록 폼 탭처럼 데이터가 올 때까지 '불러오는 중'.
  const isReady = data !== undefined;
  const { mutate: changeStatus } = useUpdateOrderInvoiceFormStatus();
  const canCreate = usePermission('orderInvoiceForm.create');
  const canUpdate = usePermission('orderInvoiceForm.update');
  const canChangeStatus = usePermission('orderInvoiceForm.changeStatus');

  const forms: FormRow[] = (data?.forms ?? []).map((form) => ({ ...form, isDefault: false }));
  // 기본양식은 사용여부 필터와 무관하게 항상 맨 위에 보인다.
  const rows = [DEFAULT_ROW, ...forms];

  const handleStatusChange = (row: FormRow, next: boolean) =>
    changeStatus(
      { id: row.id, isActive: next },
      {
        onError: (error) =>
          showAlert({ message: getErrorMessage(error, '사용여부 변경에 실패했습니다.'), type: 'error' }),
      },
    );

  const handleDownload = (row: FormRow) =>
    downloadInvoiceTemplate(row.name, row).catch((error) =>
      showAlert({ message: getErrorMessage(error, '송장등록 양식을 내려받지 못했습니다.'), type: 'error' }),
    );

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-[3px] rounded-full bg-primary" />
            <CardTitle className="text-sm">송장등록 폼 관리</CardTitle>
          </div>
          {/* 버튼 높이(h-8)를 미리 잡아 버튼이 나타날 때 헤더 높이가 바뀌지 않게 한다. */}
          <div className="flex min-h-8 items-center gap-4">
            <CardDescription>총 {isReady ? forms.length : '-'}개의 송장등록 폼</CardDescription>
            {isReady && canCreate && (
              <Button size="sm" onClick={() => onOpenDialog({ mode: 'create', initial: EMPTY_FORM })}>
                <Plus className="mr-2 h-4 w-4" />새 송장등록 폼 만들기
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {!isReady ? (
          // 조회가 실패하면 '불러오는 중'에 머물지 않고 알린다 — 데이터가 없다는 것만으로는 실패와 로딩을 가를 수 없다.
          isError ? (
            <div className="flex h-40 flex-col items-center justify-center gap-3">
              <p className="text-sm text-destructive">송장등록 폼 목록을 불러오지 못했습니다.</p>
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
                  <TableCell className="text-center">{deliveryCompanyName(row)}</TableCell>
                  <TableCell className="text-center">{row.orderNumberColumn}</TableCell>
                  <TableCell className="text-center">{row.invoiceNumberColumn}</TableCell>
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          onOpenDialog({
                            mode: 'create',
                            initial: toWriteBody(row, toInvoiceFormCopyName(row.name)),
                          })
                        }
                      >
                        복제
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {!row.isDefault && canUpdate && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          onOpenDialog({
                            mode: 'edit',
                            formId: row.id,
                            initial: toWriteBody(row, row.name),
                          })
                        }
                      >
                        수정
                      </Button>
                    )}
                  </TableCell>
                  <TableCell className="pr-6 text-center">
                    <Button variant="outline" size="sm" onClick={() => handleDownload(row)}>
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
