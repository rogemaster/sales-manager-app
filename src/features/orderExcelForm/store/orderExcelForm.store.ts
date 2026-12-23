import { createFilterGroup } from '@/shared/utils/filterGroup';

const filters = createFilterGroup();

/** 검색 영역의 사용여부 라디오. 고르는 즉시 목록에 적용한다(검색 버튼 없음). */
export const isActiveFilterAtom = filters.atom<boolean>(true);

/**
 * 다운로드 폼 탭의 사용여부 라디오. 화면(/order/create "주문 엑셀 관리")이 소유하는 store라 등록 폼 탭과 같은 묶음에 둔다 —
 * 메뉴를 벗어나면 두 탭의 필터가 함께 초기화된다(filterScope의 orderExcelForm).
 */
export const downloadFormIsActiveFilterAtom = filters.atom<boolean>(true);

/** 송장등록 폼 탭의 사용여부 라디오. 같은 화면의 탭이라 위와 같은 묶음에 둔다. */
export const invoiceFormIsActiveFilterAtom = filters.atom<boolean>(true);

export const resetFilterAtom = filters.resetAtom;
