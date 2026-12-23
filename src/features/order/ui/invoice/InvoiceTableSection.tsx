'use client';

import { useEffect } from 'react';
import { useAtom } from 'jotai';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TablePagination } from '@/components/common/TablePagination';
import { cn } from '@/lib/utils';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { currentPageAtom, selectedInvoiceOrdersAtom } from '@/features/order/store/invoice.store';
import { InvoiceTargetOrder } from '@/features/order/types/order.types';
import { OrderStatusBadge } from '@/features/order/ui/components/OrderStatusBadge';
import { InvoiceDraft, InvoiceDrafts, isDraftDirty } from '@/features/order/util/invoiceDraft';

const TABLE_HEAD = ['주문번호', '쇼핑몰 주문번호', '쇼핑몰', '상품명', '수령인', '상태', '택배사', '송장번호'];

type Props = {
  orders: InvoiceTargetOrder[];
  isLoading: boolean;
  total?: number;
  totalPages: number;
  drafts: InvoiceDrafts;
  /** 저장·전송·엑셀 읽기 중 — 택배사·송장번호 입력을 막는다 */
  isInputLocked: boolean;
  onChangeDraft: (order: InvoiceTargetOrder, patch: Partial<InvoiceDraft>) => void;
  /** 그 행의 입력만 버린다 */
  onResetDraft: (orderNumber: string) => void;
  confirmDiscard: (action: () => void) => void;
};

/** 행에 보이는 값 — 입력한 적 있으면 입력값, 아니면 서버 값. */
const shownValues = (order: InvoiceTargetOrder, draft: InvoiceDraft | undefined): InvoiceDraft =>
  draft ?? { deliveryCompany: order.deliveryCompany ?? '', invoiceNumber: order.invoiceNumber ?? '' };

export const InvoiceTableSection = ({
  orders,
  isLoading,
  total,
  totalPages,
  drafts,
  isInputLocked,
  onChangeDraft,
  onResetDraft,
  confirmDiscard,
}: Props) => {
  const [currentPage, setCurrentPage] = useAtom(currentPageAtom);
  const [selectedOrders, setSelectedOrders] = useAtom(selectedInvoiceOrdersAtom);

  // 목록이 바뀌면(저장·전송·검색 후) 더 이상 보이지 않는 주문만 선택에서 뺀다 — 저장 후 바로 전송할 수 있게 체크는 남긴다.
  useEffect(() => {
    setSelectedOrders((prev) => prev.filter((orderNumber) => orders.some((o) => o.orderNumber === orderNumber)));
  }, [orders, setSelectedOrders]);

  const handleSelectOrder = (orderNumber: string, checked: boolean) =>
    setSelectedOrders((prev) => (checked ? [...prev, orderNumber] : prev.filter((value) => value !== orderNumber)));

  const handleSelectAll = (checked: boolean) => setSelectedOrders(checked ? orders.map((o) => o.orderNumber) : []);

  const handleChangePage = (page: number) => confirmDiscard(() => setCurrentPage(page));

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-[3px] rounded-full bg-primary" />
            <CardTitle className="text-sm">송장 입력</CardTitle>
          </div>
          <CardDescription>총 {total ?? '-'}개의 주문</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">불러오는 중...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="h-16 border-b border-border/40 bg-muted/60 hover:bg-muted/30">
                <TableHead className="w-12">
                  <Checkbox
                    checked={orders.length > 0 && selectedOrders.length === orders.length}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                {TABLE_HEAD.map((title) => (
                  <TableHead key={title} className="text-center font-bold uppercase tracking-widest">
                    {title}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={TABLE_HEAD.length + 1} className="h-32 text-center text-muted-foreground">
                    송장을 입력할 주문이 없습니다.
                  </TableCell>
                </TableRow>
              )}
              {orders.map((order) => {
                const draft = drafts[order.orderNumber];
                const values = shownValues(order, draft);
                const dirty = isDraftDirty(order, draft);
                return (
                  <TableRow
                    key={order.orderNumber}
                    className={cn(
                      'group h-14 border-b border-border/70 transition-colors last:border-0 hover:bg-muted/30',
                      dirty && 'bg-amber-50 hover:bg-amber-50',
                    )}
                  >
                    <TableCell>
                      <Checkbox
                        checked={selectedOrders.includes(order.orderNumber)}
                        onCheckedChange={(checked: boolean) => handleSelectOrder(order.orderNumber, checked)}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground text-center">
                      {order.orderNumber}
                      {dirty && (
                        <span className="ml-1 text-amber-500" title="저장하지 않은 변경">
                          ●
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">{order.shopOrderNumber || '-'}</TableCell>
                    <TableCell className="text-center">{order.mallName}</TableCell>
                    <TableCell>{order.orderProductName}</TableCell>
                    <TableCell className="text-center">{order.payeeName}</TableCell>
                    <TableCell className="text-center">
                      <OrderStatusBadge status={order.orderStatus} />
                    </TableCell>
                    <TableCell className="w-40">
                      <Select
                        value={values.deliveryCompany}
                        disabled={isInputLocked}
                        onValueChange={(deliveryCompany) => onChangeDraft(order, { deliveryCompany })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="택배사 선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {DELIVERY_COMPANY.map((company) => (
                            <SelectItem key={company.id} value={company.id}>
                              {company.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="w-52">
                      <div className="flex items-center gap-1">
                        <Input
                          value={values.invoiceNumber}
                          placeholder="송장번호"
                          disabled={isInputLocked}
                          onChange={(e) => onChangeDraft(order, { invoiceNumber: e.target.value })}
                        />
                        {dirty && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="이 행 입력 되돌리기"
                            disabled={isInputLocked}
                            onClick={() => onResetDraft(order.orderNumber)}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      {order.mallSyncAction === 'INVOICE' && (
                        // 지난 송장전송 실패 사유 — 다시 보낼지 판단 근거. 전문은 title.
                        <p className="mt-1 truncate text-xs text-destructive" title={order.mallSyncError ?? ''}>
                          송장전송 실패{order.mallSyncError ? `: ${order.mallSyncError}` : ''}
                        </p>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        <div className="py-4">
          <TablePagination currentPage={currentPage} totalPages={totalPages} onChangePage={handleChangePage} />
        </div>
      </CardContent>
    </Card>
  );
};
