'use client';

import { ChangeEventHandler, useState } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { Search } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  committedFiltersAtom,
  currentPageAtom,
  getInvoiceSearchFilterAtom,
  searchTypeAtom,
} from '@/features/order/store/invoice.store';
import { ORDER_SEARCH_TYPE } from '@/features/order/constant/status.constants';

type Props = {
  /** 저장 안 한 입력이 있으면 확인을 받은 뒤 action을 실행한다(OrderInvoiceLayout). */
  confirmDiscard: (action: () => void) => void;
};

export const InvoiceSearchInput = ({ confirmDiscard }: Props) => {
  const [searchType, setSearchType] = useAtom(searchTypeAtom);
  const draftFilters = useAtomValue(getInvoiceSearchFilterAtom);
  const setCommittedFilters = useSetAtom(committedFiltersAtom);
  const setCurrentPage = useSetAtom(currentPageAtom);

  // 상세에 다녀와 목록이 확정 검색어로 걸러져 있을 때 칸이 비어 보이지 않게 확정값으로 시작한다.
  const committedSearchValue = useAtomValue(committedFiltersAtom).searchValue;
  const [inputValue, setInputValue] = useState(committedSearchValue);

  const handleSearchInput: ChangeEventHandler<HTMLInputElement> = (e) => {
    setInputValue(e.target.value);
  };

  const handleSearch = () =>
    confirmDiscard(() => {
      setCommittedFilters({ ...draftFilters, searchValue: inputValue });
      setCurrentPage(1);
    });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="flex items-center gap-4">
      <Label className="w-20 text-right">검색어</Label>
      <Select value={searchType} onValueChange={setSearchType}>
        <SelectTrigger className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ORDER_SEARCH_TYPE.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="relative flex-1 max-w-md">
        <Input
          placeholder="검색어를 입력하세요..."
          value={inputValue}
          onChange={handleSearchInput}
          onKeyDown={handleKeyDown}
        />
      </div>
      <Button onClick={handleSearch}>
        <Search className="h-4 w-4 mr-2" />
        검색
      </Button>
    </div>
  );
};
