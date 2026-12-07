import { ExcelTemplateInfo } from '@/types/excel.type';

/**
 * 양식 안내 목록에 붙는 필수 여부 표기. 업로드 검증(validate.ts)이 보는 속성과 같은 것을 읽어야
 * "(선택)"이라고 안내해 놓고 업로드에서 필수로 잡는 어긋남이 생기지 않는다.
 */
export const describeTemplateRequirement = ({ req, requiredWhen, requiredByCode }: ExcelTemplateInfo): string => {
  if (req) return '(필수)';
  if (requiredWhen) return `(${requiredWhen.header} '${requiredWhen.value}' 선택 시 필수)`;
  if (requiredByCode) return `(${requiredByCode.header} 값에 따라 필수)`;
  return '(선택)';
};
