'use client';

import { FormEvent, useState } from 'react';
import { useAtomValue } from 'jotai';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TablePagination } from '@/components/common/TablePagination';
import { ProductStatusBadge } from '@/components/common/ProductStatusBadge';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { toKstYmd } from '@/shared/utils/date';
import { workspaceOwnerIdAtom } from '@/features/auth/store/auth.store';
import { getProducts } from '@/features/products/api/getProducts';
import { PRODUCT_LIST_QUERY_KEY } from '@/features/products/constant/queryKey.constant';
import { PRODUCT_SEARCH_TYPE } from '@/features/products/constant/status.constants';
import { Product, ProductSearchType } from '@/features/products/types/product.types';

const PAGE_SIZE = 10;
// 등록일로 거르지 않는다 — 상품목록 요청이 날짜를 필수로 받아 충분히 이른 날부터 오늘까지로 보낸다.
const SEARCH_START_DATE = '2000-01-01';

type Props = {
  open: boolean;
  onClose: () => void;
  onSelect: (product: Product) => void;
};

/** 주문 직접 등록의 상품 선택. 판매상태로 거르지 않는다 — 전화 주문은 판매중지 상품일 수도 있다(상태는 표에 표시). */
export const ProductPickerDialog = ({ open, onClose, onSelect }: Props) => {
  const workspaceOwnerId = useAtomValue(workspaceOwnerIdAtom);
  const [searchType, setSearchType] = useState<ProductSearchType>('productName');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState<{ type: ProductSearchType; value: string }>({ type: 'productName', value: '' });
  const [page, setPage] = useState(1);

  const { data, isFetching } = useQuery({
    queryKey: [PRODUCT_LIST_QUERY_KEY, 'picker', search, page, workspaceOwnerId],
    queryFn: () =>
      getProducts(
        workspaceOwnerId,
        {
          dateType: 'register',
          startDate: SEARCH_START_DATE,
          endDate: toKstYmd(new Date()),
          saleType: ALL_FILTER_OPTION.id,
          categoryId: '',
          searchType: search.type,
          searchValue: search.value,
        },
        page,
        PAGE_SIZE,
      ),
    enabled: open && !!workspaceOwnerId,
  });

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setSearch({ type: searchType, value: input.trim() });
    setPage(1);
  };

  const products = data?.products ?? [];

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>상품 선택</DialogTitle>
          <DialogDescription>주문한 상품을 고르면 상품코드·상품명·배송 정보가 채워집니다.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSearch} className="flex gap-2">
          <Select value={searchType} onValueChange={(value) => setSearchType(value as ProductSearchType)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRODUCT_SEARCH_TYPE.map(({ id, name }) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input value={input} onChange={(event) => setInput(event.target.value)} placeholder="검색어" />
          <Button type="submit" variant="outline">
            검색
          </Button>
        </form>
        <div className="overflow-hidden rounded-xl border border-border/60">
          <Table>
            <TableHeader>
              <TableRow className="h-12 border-b border-border/40 bg-muted/60 hover:bg-muted/30">
                <TableHead className="text-center font-bold">상품코드</TableHead>
                <TableHead className="text-center font-bold">상품명</TableHead>
                <TableHead className="text-center font-bold">판매가</TableHead>
                <TableHead className="text-center font-bold">상태</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    {isFetching ? '불러오는 중…' : '상품이 없습니다.'}
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.productId} className="h-12 border-b border-border/70 last:border-0">
                    <TableCell className="text-center">{product.productId}</TableCell>
                    <TableCell className="max-w-[18rem] truncate text-left" title={product.name}>
                      {product.name}
                    </TableCell>
                    <TableCell className="text-center">{product.price.toLocaleString()}</TableCell>
                    <TableCell className="text-center">
                      <ProductStatusBadge status={product.state} />
                    </TableCell>
                    <TableCell className="text-center">
                      <Button type="button" size="sm" onClick={() => onSelect(product)}>
                        선택
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {data && data.totalPages > 1 && (
          <TablePagination currentPage={page} totalPages={data.totalPages} onChangePage={setPage} />
        )}
      </DialogContent>
    </Dialog>
  );
};
