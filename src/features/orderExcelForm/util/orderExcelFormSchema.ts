import { z } from 'zod';
import { maxLengthMessage } from '@/shared/utils/textLimit';
import { ORDER_EXCEL_FORM_NAME_MAX_LENGTH } from '../constant/orderExcelForm.constant';
import { isOrderExcelFieldKey, OrderExcelFieldKey } from '../constant/orderExcelField.constant';
import { findUnmappedRequiredFields } from './formMapping';
import { normalizeHeader } from './formHeaders';

const NAME_EMPTY_MESSAGE = '폼 이름(쇼핑몰명)을 입력해주세요.';
const HEADERS_INVALID_MESSAGE = '엑셀 제목 목록이 올바르지 않습니다.';

/** 폼 파일 제목 수 상한. 몰 주문 파일은 보통 30~60칸이다. */
export const ORDER_EXCEL_FORM_MAX_HEADERS = 200;

/**
 * 엑셀폼 만들기·수정 본문. 매칭 모달과 route가 이 스키마 하나를 쓴다.
 * 이름 규칙 중 DB가 필요한 것(중복·계정 등록 몰 이름)은 route가 findFormNameProblem으로 따로 본다.
 */
export const orderExcelFormWriteSchema = z
  .object({
    name: z
      .string({ required_error: NAME_EMPTY_MESSAGE, invalid_type_error: NAME_EMPTY_MESSAGE })
      .trim()
      .min(1, NAME_EMPTY_MESSAGE)
      .max(ORDER_EXCEL_FORM_NAME_MAX_LENGTH, maxLengthMessage(ORDER_EXCEL_FORM_NAME_MAX_LENGTH)),
    headers: z
      .array(z.string({ invalid_type_error: HEADERS_INVALID_MESSAGE }), {
        required_error: HEADERS_INVALID_MESSAGE,
        invalid_type_error: HEADERS_INVALID_MESSAGE,
      })
      .min(1, HEADERS_INVALID_MESSAGE)
      .max(ORDER_EXCEL_FORM_MAX_HEADERS, HEADERS_INVALID_MESSAGE)
      .transform((headers) => headers.map(normalizeHeader)),
    mappings: z.record(z.string()),
  })
  .superRefine((value, ctx) => {
    const issue = (message: string, path: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

    if (value.headers.some((header) => header === '') || new Set(value.headers).size !== value.headers.length) {
      issue('엑셀 제목에 빈 칸이나 같은 제목이 있습니다.', 'headers');
      return;
    }

    const headers = new Set(value.headers);
    const used = new Set<string>();
    for (const [header, field] of Object.entries(value.mappings)) {
      if (!headers.has(header)) return issue(`엑셀 제목에 없는 매칭입니다: ${header}`, 'mappings');
      if (!isOrderExcelFieldKey(field)) return issue(`알 수 없는 주문 필드입니다: ${field}`, 'mappings');
      if (used.has(field)) return issue('같은 주문 필드를 두 제목에 매칭할 수 없습니다.', 'mappings');
      used.add(field);
    }

    const unmapped = findUnmappedRequiredFields(value.mappings as Record<string, OrderExcelFieldKey>);
    if (unmapped.length > 0) issue(`필수 필드 ${unmapped.length}개 미매칭: ${unmapped.join(', ')}`, 'mappings');
  })
  .transform((value) => ({ ...value, mappings: value.mappings as Record<string, OrderExcelFieldKey> }));
