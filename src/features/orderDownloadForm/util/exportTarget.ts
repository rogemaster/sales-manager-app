import { toKstDateTime } from '@/shared/utils/date';
import { ORDER_EXPORT_TOO_MANY_MESSAGE } from '@/features/order/util/orderExportRequest';
import { ORDER_EXPORT_MAX_ROWS } from '../constant/orderDownloadForm.constant';

export interface ExportTarget {
  /** none: 받을 주문이 없다 / loading: 목록 건수를 아직 모른다 / tooMany: 상한 초과 / confirm: 확인 창을 띄운다 */
  kind: 'none' | 'loading' | 'tooMany' | 'confirm';
  /** true면 선택한 주문번호를, false면 확정된 검색 조건을 보낸다 */
  useSelection: boolean;
  message: string;
}

/**
 * 주문목록의 엑셀 다운로드 대상(2026-12-22 사용자 ③): 선택한 주문이 있으면 그것만, 없으면 검색 결과 전체.
 * 확인 창에 범위와 건수를 적어, 선택을 잊고 눌러 의도와 다른 파일을 받는 실수를 막는다.
 */
export const describeExportTarget = (
  selectedCount: number,
  total: number | undefined,
  formName: string,
): ExportTarget => {
  const useSelection = selectedCount > 0;
  // 검색 확정·페이지 이동 직후(새 조회 중)나 조회 실패로 건수를 모르면 "없다"고 하지 않는다 — 결과가 있어도 없다는 거짓 안내가 된다.
  if (!useSelection && total === undefined)
    return { kind: 'loading', useSelection, message: '주문 목록을 불러오는 중입니다. 잠시 후 다시 시도해주세요.' };
  const count = useSelection ? selectedCount : (total ?? 0);
  if (count === 0) return { kind: 'none', useSelection, message: '다운로드할 주문이 없습니다.' };
  if (count > ORDER_EXPORT_MAX_ROWS) return { kind: 'tooMany', useSelection, message: ORDER_EXPORT_TOO_MANY_MESSAGE };

  const n = count.toLocaleString('ko-KR');
  const message = useSelection
    ? `선택한 ${n}건을 '${formName}'(으)로 다운로드합니다.`
    : `검색 결과 ${n}건 전체를 '${formName}'(으)로 다운로드합니다.`;
  return { kind: 'confirm', useSelection, message };
};

/** 파일명 `주문_<폼이름>_<YYYYMMDD_HHmm>.xlsx`(KST). 폼 이름의 파일명 금지 문자는 _로 바꾼다. */
export const toExportFileName = (formName: string, now: Date): string => {
  const safeName = formName.replace(/[\\/:*?"<>|]/g, '_');
  const stamp = toKstDateTime(now).slice(0, 16).replace(/-/g, '').replace(':', '').replace(' ', '_');
  return `주문_${safeName}_${stamp}.xlsx`;
};
