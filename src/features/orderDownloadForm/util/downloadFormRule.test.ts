import { describe, expect, it } from 'vitest';
import {
  DOWNLOAD_FORM_NAME_MAX_LENGTH,
  ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE,
} from '../constant/orderDownloadForm.constant';
import {
  findDownloadColumnsProblem,
  findDownloadFormNameLengthProblem,
  findDownloadFormNameProblem,
  toDownloadFormCopyName,
} from './downloadFormRule';

describe('findDownloadColumnsProblem', () => {
  it('비운 제목의 기본 이름과 직접 적은 제목이 같으면 거부', () => {
    expect(
      findDownloadColumnsProblem([
        { field: 'payeeName', header: '' },
        { field: 'orderName', header: '수취인명' },
      ]),
    ).toBe('엑셀 제목이 겹칩니다: 수취인명');
  });

  it('제목 비교는 앞뒤 공백 무시', () => {
    expect(
      findDownloadColumnsProblem([
        { field: 'payeeName', header: ' 받는분' },
        { field: 'orderName', header: '받는분 ' },
      ]),
    ).toBe('엑셀 제목이 겹칩니다: 받는분');
  });

  it('항목이 없으면 거부', () => {
    expect(findDownloadColumnsProblem([])).toBe('다운로드할 항목을 하나 이상 고르세요.');
  });

  it('알 수 없는 항목을 거부', () => {
    expect(findDownloadColumnsProblem([{ field: 'nope' as never, header: '' }])).toBe('알 수 없는 항목입니다: nope');
  });

  it('같은 항목을 두 번 넣으면 거부', () => {
    expect(
      findDownloadColumnsProblem([
        { field: 'orderNumber', header: 'A' },
        { field: 'orderNumber', header: 'B' },
      ]),
    ).toBe('같은 항목을 두 번 넣을 수 없습니다.');
  });

  it('정상 열은 null', () => {
    expect(
      findDownloadColumnsProblem([
        { field: 'orderNumber', header: '' },
        { field: 'payeeName', header: '받는분' },
      ]),
    ).toBeNull();
  });
});

describe('findDownloadFormNameProblem', () => {
  it('기본양식은 대소문자·공백과 무관하게 금지', () => {
    expect(findDownloadFormNameProblem(' 기본양식 ', [])).toBe(`'기본양식'은 사용할 수 없는 이름입니다.`);
  });

  it('다른 폼과 같은 이름 금지(대소문자 무시)', () => {
    expect(findDownloadFormNameProblem('Courier', ['courier'])).toBe(ORDER_DOWNLOAD_FORM_NAME_TAKEN_MESSAGE);
  });

  it('겹치지 않으면 null', () => {
    expect(findDownloadFormNameProblem('택배사용', ['회계용'])).toBeNull();
  });
});

describe('toDownloadFormCopyName', () => {
  it('이름 뒤에 (복사)를 붙인다', () => {
    expect(toDownloadFormCopyName('택배사용')).toBe('택배사용 (복사)');
  });

  it('상한을 넘어도 자르지 않는다 — 저장 때 알림을 보고 사용자가 직접 고친다', () => {
    expect(toDownloadFormCopyName('가'.repeat(80))).toBe(`${'가'.repeat(80)} (복사)`);
  });
});

describe('findDownloadFormNameLengthProblem', () => {
  it('80자는 통과', () => {
    expect(findDownloadFormNameLengthProblem('가'.repeat(DOWNLOAD_FORM_NAME_MAX_LENGTH))).toBeNull();
  });

  it('80자를 넘으면 현재 글자 수와 함께 알린다(앞뒤 공백 제외)', () => {
    expect(findDownloadFormNameLengthProblem(`  ${'가'.repeat(85)} `)).toBe(
      '폼 이름은 80자 이하로 입력해주세요. (현재 85자)',
    );
  });
});
