import { describe, expect, it } from 'vitest';
import { buildOrderBulkAlert } from './orderBulkAlert';

describe('buildOrderBulkAlert', () => {
  const failure = (id: string) => ({ id, message: '발주확인 실패: 사유' });

  it('취소 반영이 없으면 기존 알림과 같다', () => {
    expect(buildOrderBulkAlert('변경', { successCount: 2, failures: [] })).toEqual({
      type: 'success',
      message: '2건이 변경되었습니다.',
    });
  });

  it('취소 반영이 있으면 경고로 따로 알린다', () => {
    expect(buildOrderBulkAlert('변경', { successCount: 3, cancelledCount: 1, failures: [] })).toEqual({
      type: 'warning',
      message: '3건이 변경되었습니다. 1건은 쇼핑몰에서 이미 취소되어 취소완료로 변경했습니다.',
    });
  });

  it('성공이 없으면 취소 문구로 시작하고, 실패 사유는 뒤에 붙인다', () => {
    expect(
      buildOrderBulkAlert('전송', { successCount: 0, cancelledCount: 2, failures: [failure('a'), failure('b')] }),
    ).toEqual({
      type: 'warning',
      message: '2건은 쇼핑몰에서 이미 취소되어 취소완료로 변경했습니다. 발주확인 실패: 사유 (외 1건 오류)',
    });
  });
});
