import { z } from 'zod';
import { maxLengthMessage, TEXT_LIMITS } from '@/shared/utils/textLimit';
import { INVALID_IS_ACTIVE_MESSAGE } from '@/shared/utils/bulkRequest';
import { ORDER_DOWNLOAD_FIELDS, OrderDownloadFieldKey } from '../constant/orderDownloadField.constant';
import { DOWNLOAD_FORM_NAME_MAX_LENGTH } from '../constant/orderDownloadForm.constant';
import { findDownloadColumnsProblem } from './downloadFormRule';

const NAME_EMPTY_MESSAGE = '폼 이름을 입력해주세요.';
const COLUMNS_INVALID_MESSAGE = '다운로드 항목 목록이 올바르지 않습니다.';

const columnSchema = z.object(
  {
    field: z.string({ required_error: COLUMNS_INVALID_MESSAGE, invalid_type_error: COLUMNS_INVALID_MESSAGE }),
    header: z
      .string({ invalid_type_error: COLUMNS_INVALID_MESSAGE })
      .trim()
      .max(TEXT_LIMITS.shortText, maxLengthMessage(TEXT_LIMITS.shortText))
      .default(''),
  },
  { invalid_type_error: COLUMNS_INVALID_MESSAGE },
);

/**
 * 다운로드 폼 만들기·수정 본문. 모달과 route가 이 스키마 하나를 쓴다.
 * 이름 중복(DB가 필요한 규칙)은 route가 findDownloadFormNameProblem으로 따로 본다.
 * 빈 제목은 ''로 저장한다 — 다운로드 때 항목 label로 채워, 기본 제목 문구를 바꾸면 기존 폼에도 반영된다.
 */
export const orderDownloadFormWriteSchema = z
  .object({
    name: z
      .string({ required_error: NAME_EMPTY_MESSAGE, invalid_type_error: NAME_EMPTY_MESSAGE })
      .trim()
      .min(1, NAME_EMPTY_MESSAGE)
      .max(DOWNLOAD_FORM_NAME_MAX_LENGTH, maxLengthMessage(DOWNLOAD_FORM_NAME_MAX_LENGTH)),
    columns: z
      .array(columnSchema, { required_error: COLUMNS_INVALID_MESSAGE, invalid_type_error: COLUMNS_INVALID_MESSAGE })
      .max(ORDER_DOWNLOAD_FIELDS.length, COLUMNS_INVALID_MESSAGE),
  })
  .superRefine((value, ctx) => {
    const problem = findDownloadColumnsProblem(value.columns);
    if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['columns'], message: problem });
  })
  .transform((value) => ({
    name: value.name,
    columns: value.columns.map(({ field, header }) => ({ field: field as OrderDownloadFieldKey, header })),
  }));

/** POST /api/order-download-forms/list 요청 — 검색 영역의 사용여부 라디오. */
export const orderDownloadFormListRequestSchema = z.object({
  isActive: z.boolean({ required_error: INVALID_IS_ACTIVE_MESSAGE, invalid_type_error: INVALID_IS_ACTIVE_MESSAGE }),
});
