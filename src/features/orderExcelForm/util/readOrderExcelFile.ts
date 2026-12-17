'use client';

import * as XLSX from 'xlsx';
import { ExcelTemplateInfo, UploadErrorCode } from '@/types/excel.type';
import { excelUploadErrorCodeToMessage } from '@/components/excel/message';
import { readSheetRows } from '@/components/excel/utils/sheetRows';
import { decodeCsvBytes } from '@/components/excel/utils/csvText';
import { normalizeHeader } from './formHeaders';

const ALLOWED_EXTS = new Set(['xlsx', 'xls', 'csv']);
const ALLOWED_TYPES = new Set([
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // processExcelUpload와 같은 기준

type Failure = { ok: false; error: string };
const fail = (code: UploadErrorCode): Failure => ({ ok: false, error: excelUploadErrorCodeToMessage(code) });

const openFirstSheet = async (file: File): Promise<{ ok: true; sheet: XLSX.WorkSheet } | Failure> => {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!((ext && ALLOWED_EXTS.has(ext)) || (file.type && ALLOWED_TYPES.has(file.type))))
    return fail('INVALID_FILE_TYPE');
  if (file.size > MAX_FILE_SIZE) return fail('FILE_TOO_LARGE');

  const workbook =
    ext === 'csv'
      ? // CSV는 글자 그대로 읽는다. 값 변환을 켜면 SheetJS가 '2026-12-08 14:30'을 브라우저 시간대의 날짜 일련번호로
        // 바꾸는데, 1899년 한국 표준시(+8:27:52) 차이가 섞여 결제일이 1분·9시간씩 밀린다. 바이트로 넘기면 BOM 없는
        // UTF-8·CP949 한글 제목이 깨지므로 먼저 글자로 풀어 넘긴다(decodeCsvBytes).
        XLSX.read(decodeCsvBytes(await file.arrayBuffer()), { type: 'string', raw: true })
      : XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return sheet ? { ok: true, sheet } : fail('PROCESSING_ERROR');
};

/** 시트 첫 행을 보이는 글자 그대로 읽는다(정규화 전). */
const readFirstRow = (sheet: XLSX.WorkSheet): unknown[] =>
  (XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' }) as unknown[][])[0] ?? [];

/** 엑셀폼 만들기 — 폼 파일의 첫 행만 읽는다(제목 추출은 extractFormHeaders). */
export const readExcelFirstRow = async (file: File): Promise<{ ok: true; firstRow: unknown[] } | Failure> => {
  try {
    const opened = await openFirstSheet(file);
    return opened.ok ? { ok: true, firstRow: readFirstRow(opened.sheet) } : opened;
  } catch (error) {
    console.error(error);
    return fail('PROCESSING_ERROR');
  }
};

/**
 * 주문 업로드 — 첫 행 제목(정규화)과 데이터 행(시트 행 번호 포함)을 읽는다.
 * rawHeaders(숫자·결제일로 매칭된 제목)는 셀의 원래 값으로 읽는다. 결제일이 엑셀 날짜 서식이면 보이는 글자는
 * '9/17/26' 같은 표시 형식이라 검증에 걸리므로 일련번호(number)로 받아 parseExcelPaymentDate가 해석한다.
 */
export const readOrderExcelFile = async (
  file: File,
  rawHeaders: string[],
): Promise<{ ok: true; headers: string[]; rows: Record<string, unknown>[] } | Failure> => {
  try {
    const opened = await openFirstSheet(file);
    if (!opened.ok) return opened;

    const firstRow = readFirstRow(opened.sheet).map((cell) => String(cell ?? ''));
    const raw = new Set(rawHeaders);
    // readSheetRows는 시트의 실제 제목 글자(공백 포함)를 키로 쓰므로, 정규화 기준으로 고른 뒤 원래 글자를 넘긴다.
    const rawTemplate: ExcelTemplateInfo[] = firstRow
      .filter((header) => raw.has(normalizeHeader(header)))
      .map((header) => ({ key: header, name: header, req: false, numeric: true }));

    return {
      ok: true,
      headers: firstRow.map(normalizeHeader).filter((header) => header !== ''),
      rows: readSheetRows(opened.sheet, rawTemplate),
    };
  } catch (error) {
    console.error(error);
    return fail('PROCESSING_ERROR');
  }
};
