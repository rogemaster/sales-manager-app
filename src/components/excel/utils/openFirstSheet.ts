import * as XLSX from 'xlsx';
import { UploadErrorCode } from '@/types/excel.type';
import { excelUploadErrorCodeToMessage } from '@/components/excel/message';
import { decodeCsvBytes } from './csvText';

const ALLOWED_EXTS = new Set(['xlsx', 'xls', 'csv']);
const ALLOWED_TYPES = new Set([
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // processExcelUpload와 같은 기준

export type ExcelReadFailure = { ok: false; error: string };
export const failExcelRead = (code: UploadErrorCode): ExcelReadFailure => ({
  ok: false,
  error: excelUploadErrorCodeToMessage(code),
});

/**
 * 업로드 파일의 첫 시트를 연다. 주문 엑셀 등록과 송장 엑셀이 같이 쓴다.
 * keepText: 확장자만 .xls이고 내용이 HTML 표인 파일의 값을 숫자로 바꾸지 않는다('0123' → 123 방지). 진짜 xlsx·xls의 셀 타입은 그대로다.
 */
export const openFirstSheet = async (
  file: File,
  { keepText = false }: { keepText?: boolean } = {},
): Promise<{ ok: true; sheet: XLSX.WorkSheet } | ExcelReadFailure> => {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!((ext && ALLOWED_EXTS.has(ext)) || (file.type && ALLOWED_TYPES.has(file.type))))
    return failExcelRead('INVALID_FILE_TYPE');
  if (file.size > MAX_FILE_SIZE) return failExcelRead('FILE_TOO_LARGE');

  const workbook =
    ext === 'csv'
      ? // CSV는 글자 그대로 읽는다. 값 변환을 켜면 SheetJS가 '2026-12-08 14:30'을 브라우저 시간대의 날짜 일련번호로
        // 바꾸는데, 1899년 한국 표준시(+8:27:52) 차이가 섞여 결제일이 1분·9시간씩 밀린다. 바이트로 넘기면 BOM 없는
        // UTF-8·CP949 한글 제목이 깨지므로 먼저 글자로 풀어 넘긴다(decodeCsvBytes).
        XLSX.read(decodeCsvBytes(await file.arrayBuffer()), { type: 'string', raw: true })
      : XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', raw: keepText });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return sheet ? { ok: true, sheet } : failExcelRead('PROCESSING_ERROR');
};
