/**
 * 폼 이름 → 다운로드 양식의 시트·파일 이름. 폼 이름(최대 100자)에는 아무 글자나 올 수 있지만 엑셀 시트 이름은
 * `* ? : \ / [ ]`를 쓸 수 없고(exceljs가 예외를 던진다) 31자까지다.
 */
export const toSheetName = (name: string): string => name.replace(/[*?:/\\[\]]/g, '_').slice(0, 31);
