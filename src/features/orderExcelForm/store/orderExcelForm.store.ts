import { createFilterGroup } from '@/shared/utils/filterGroup';

const filters = createFilterGroup();

/** 검색 영역의 사용여부 라디오. 고르는 즉시 목록에 적용한다(검색 버튼 없음). */
export const isActiveFilterAtom = filters.atom<boolean>(true);

export const resetFilterAtom = filters.resetAtom;
