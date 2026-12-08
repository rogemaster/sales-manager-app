import { z } from 'zod';

// 앞자리 4자리는 안심번호(050X)뿐이다. 몰 주문 파일의 연락처가 안심번호인 경우가 흔하다(2026-12-08 주문 엑셀 등록).
// 앞자리를 아무 4자리로 열면 휴대폰 번호에 숫자를 하나 더 친 0101-2345-6789가 통과한다.
export const PHONE_REGEX = /^(0[0-9]{1,2}|050[0-9])-?([0-9]{3,4})-?([0-9]{4})$/;

export const formatPhone = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 12);
  // 12자리는 안심번호(0503-1234-5678)뿐이다. 그 밖의 12자리는 11자리까지만 쓴다(휴대폰 번호에 숫자를 하나 더 친 경우).
  if (digits.length === 12 && digits.startsWith('050'))
    return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`;
  if (digits.length <= 3) return digits;
  if (digits.length > 11) return formatPhone(digits.slice(0, 11));
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
};

export const phoneSchemaRequired = (
  emptyMessage = '연락처를 입력해주세요.',
  formatMessage = '올바른 연락처 형식이 아닙니다. (예: 010-1234-5678)',
) => z.string().min(1, emptyMessage).regex(PHONE_REGEX, formatMessage);
