/**
 * CSV 파일 바이트를 글자로 푼다 — UTF-8을 먼저 시도하고, 풀리지 않으면 CP949로 푼다.
 *
 * 한국어 Windows 엑셀의 "CSV(쉼표로 분리)" 저장 기본값은 CP949다. SheetJS에 바이트를 그대로 넘기면 BOM 없는
 * 파일을 한 바이트씩 글자로 읽어 한글 제목이 깨지고, 화면에는 "제목이 없다"로만 보여 원인을 알 수 없다.
 * CP949 한글의 첫 바이트(0xB0~0xC8)는 UTF-8에서 올 수 없는 값이라 엄격한 UTF-8 풀기가 반드시 실패한다.
 * 브라우저의 'euc-kr'은 WHATWG 정의상 CP949(확장 완성형 포함)다. UTF-8 BOM은 TextDecoder가 떼어 낸다.
 */
export const decodeCsvBytes = (bytes: ArrayBuffer | Uint8Array): string => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('euc-kr').decode(bytes);
  }
};
