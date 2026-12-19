import dayjs from 'dayjs';
import { atom } from 'jotai';
import { InvoiceSearchType } from '../types/order.types';
import { MallCode } from '@/shared/types/mallCode';
import { createFilterGroup } from '@/shared/utils/filterGroup';

// 송장등록 화면(/order/invoice) 소유 store — 주문목록 store(search.store.ts)와 공유하지 않는다(ui-conventions.md).
const DEFAULT_DATE_TYPE = 'orderCollectionDate';
const DEFAULT_START_DATE = dayjs().subtract(7, 'day').format('YYYY-MM-DD');
const DEFAULT_END_DATE = dayjs().format('YYYY-MM-DD');
const DEFAULT_ORDER_STATUS = 'ALL';
const DEFAULT_SEARCH_TYPE = 'orderName';

// 메뉴를 벗어나면 이 묶음 전체를 초기화한다(SearchFilterScopeReset, 범위: filterScope.constant.ts의 orderInvoice).
const filters = createFilterGroup();
export const resetFilterAtom = filters.resetAtom;

export const currentPageAtom = filters.atom<number>(1);

export const dateTypeAtom = filters.atom<string>(DEFAULT_DATE_TYPE);
export const startDateAtom = filters.atom<string>(DEFAULT_START_DATE);
export const endDateAtom = filters.atom<string>(DEFAULT_END_DATE);
export const mallCodeAtom = filters.atom<MallCode | 'ALL'>('ALL');
export const mallIdAtom = filters.atom<string>('ALL');
export const orderStatusAtom = filters.atom<string>(DEFAULT_ORDER_STATUS);
export const searchTypeAtom = filters.atom<string>(DEFAULT_SEARCH_TYPE);

/** 전송할 주문(체크). 필터 묶음 밖 — 메뉴 범위 초기화 대상이 아니다. */
export const selectedInvoiceOrdersAtom = atom<string[]>([]);

// UI 조작 중인 draft 필터 (검색 버튼 클릭 전까지 API 호출에 사용되지 않음)
export const getInvoiceSearchFilterAtom = atom<InvoiceSearchType>((get) => ({
  dateType: get(dateTypeAtom),
  startDate: get(startDateAtom),
  endDate: get(endDateAtom),
  mallCode: get(mallCodeAtom),
  mallId: get(mallIdAtom),
  orderStatus: get(orderStatusAtom),
  searchType: get(searchTypeAtom),
  searchValue: '', // 검색어는 입력칸이 들고 있다가 검색 버튼에서 committed에 넣는다
}));

// 검색 버튼 클릭 시 확정된 필터 (API 쿼리에 실제로 사용)
export const committedFiltersAtom = filters.atom<InvoiceSearchType>({
  dateType: DEFAULT_DATE_TYPE,
  startDate: DEFAULT_START_DATE,
  endDate: DEFAULT_END_DATE,
  mallCode: 'ALL',
  mallId: 'ALL',
  orderStatus: DEFAULT_ORDER_STATUS,
  searchType: DEFAULT_SEARCH_TYPE,
  searchValue: '',
});
