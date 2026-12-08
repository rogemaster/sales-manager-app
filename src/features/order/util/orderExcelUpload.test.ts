import { describe, expect, it } from 'vitest';
import { resolveUploadForm } from './orderExcelUpload';

describe('resolveUploadForm', () => {
  it('maps DEFAULT to the default excel mall code', () =>
    expect(resolveUploadForm('DEFAULT', null)).toEqual({ ok: true, mallCode: 'XL_DEFAULT' }));

  it('404 when the form is missing or not owned', () =>
    expect(resolveUploadForm('oef_x', null)).toEqual({ ok: false, status: 404, error: '엑셀폼을 찾을 수 없습니다.' }));

  it('400 when the form is not active', () =>
    expect(resolveUploadForm('oef_x', { mallCode: 'XL_AB12', isActive: false })).toEqual({
      ok: false,
      status: 400,
      error: '사용안함 상태의 엑셀폼으로는 업로드할 수 없습니다.',
    }));

  it('uses the active form mall code', () =>
    expect(resolveUploadForm('oef_x', { mallCode: 'XL_AB12', isActive: true })).toEqual({
      ok: true,
      mallCode: 'XL_AB12',
    }));
});
