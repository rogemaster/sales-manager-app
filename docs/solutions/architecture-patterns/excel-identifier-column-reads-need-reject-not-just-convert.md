---
title: 엑셀에서 식별번호를 읽을 때는 되살릴 수 있는 값만 변환하고, 이미 잃은 값은 오류로 막는다 — 송장 엑셀
date: 2026-12-23
category: architecture-patterns
module: features/order/util
problem_type: architecture_pattern
component: data_parsing
severity: high
applies_when:
  - 송장번호·주문번호처럼 긴 숫자로 된 식별번호를 엑셀·CSV로 받을 때
  - 다른 프로그램이 만든 파일을 양식 없이 열 위치로 읽을 때
  - SheetJS 셀 객체의 v·w를 직접 다룰 때
symptoms:
  - 12자리 송장번호가 5.12346E+11로 저장된다
  - 수식이 깨진 #N/A 칸이 송장번호 42로 저장된다
  - 확장자가 .xls인 파일에서 앞자리 0이 사라진다
  - 서식만 넓게 걸린 파일을 올리면 브라우저가 멈춘다
tags:
  - excel
  - csv
  - sheetjs
  - data-integrity
  - order
---

# 엑셀에서 식별번호를 읽을 때는 되살릴 수 있는 값만 변환하고, 이미 잃은 값은 오류로 막는다

## Context

송장 엑셀(2026-12-23)은 택배사 프로그램이 만든 파일을 그대로 받는다. 우리 양식이 아니므로 셀 서식을 기대할 수 없다. 송장번호는 서버가 맞고 틀림을 판정할 수 없는 값이라(중복도 허용된다), **읽을 때 틀리면 그대로 저장되고 쇼핑몰까지 전송된다.**

공용 `readSheetRows`의 규칙("글자 칸은 보이는 글자로")을 쓰면 일반 서식의 긴 숫자가 지수 표기로 들어온다. 그렇다고 원래 값(`v`)만 쓰면 다른 값이 틀린다.

## Guidance

### 1. 셀마다 "원래 번호를 알 수 있는가"로 나눈다

| 셀 | SheetJS가 주는 값 | 처리 |
|----|-------------------|------|
| 글자 `0123` | `v: '0123'` | 그대로(공백만 제거) |
| 일반 서식 숫자 512345678901 | `v`는 온전, `w: '5.12346E+11'` | `v`를 글자로 |
| `000000000000` 서식 숫자 | `v`에는 앞자리 0이 없고 `w`에는 있음 | `w`가 숫자로만 되어 있으면 `w` |
| 16자리 이상 숫자 | `v`의 끝자리가 이미 0(엑셀은 15자리까지 보존) | **오류** |
| CSV의 `5.12E+11` | 글자 자체가 지수 표기 | **오류** |
| 오류 셀 `#N/A` | `v: 42`(내부 코드), `w: '#N/A'` | `w`를 돌려주고 **오류** |
| CSV의 `="0123"` | 글자 `="0123"` | 따옴표 안만 |

오류 셀이 특히 위험하다. "숫자 셀이 아니면 `String(v)`"로 쓰면 `#N/A`가 전부 `42`, `#REF!`가 `23`이 되고 번호처럼 보여 검증을 통과한다.

### 2. 읽기와 막기를 나눈다

읽는 쪽(`readInvoiceSheetRows`)은 되살릴 수 없는 값을 **알아볼 수 있는 글자**(`#N/A`, `1.23457E+15`)로 돌려주고, 검증(`findInvoiceExcelErrors`)이 행 번호와 함께 막는다. 읽는 쪽이 빈 값으로 바꾸면 사용자는 "비어 있다"는 틀린 안내를 받는다.

### 3. 확장자를 믿지 않는다

`.xls`인데 내용은 HTML 표인 파일이 있다. SheetJS는 HTML의 글자를 숫자로 바꾸므로 앞자리 0이 사라진다. `XLSX.read(..., { raw: true })`가 이 변환만 끈다. 진짜 xlsx·xls의 숫자 셀은 그대로 숫자다. 주문 엑셀에는 영향이 없게 옵션(`openFirstSheet`의 `keepText`)으로 두었다.

### 4. 시트 범위(`!ref`)가 아니라 실제 셀을 돈다

열 전체에 서식만 걸린 파일은 `!ref`가 백만 행까지 늘어난다. `Object.keys(sheet)`의 셀 주소에서 값이 있는 행만 모으면 파일 크기에 비례해 끝난다. 시트가 B열이나 3행에서 시작해도 열 문자와 행 번호가 엑셀에 보이는 그대로라는 이점도 있다.

## 판단 기준

- 이 값이 틀렸을 때 **뒤에서 알아챌 곳이 있는가?** 없으면(송장번호, 외부 식별번호) 읽는 단계에서 막아야 한다.
- 변환 규칙을 추가할 때마다 "원래 값을 확실히 아는가"를 묻는다. 추측이면 변환하지 말고 오류로 돌려준다.
- 테스트는 셀 객체를 손으로 만들지 말고 **xlsx·xls로 쓰고 다시 읽어서** 한다. `w`는 파일을 읽을 때 생기므로 손으로 만든 셀로는 지수 표기를 재현할 수 없다.

## Examples

- `src/features/order/util/invoiceExcelSheet.ts` — `cellText`, `readInvoiceSheetRows`
- `src/features/order/util/invoiceExcelRow.ts` — `findInvoiceExcelErrors`
- `src/components/excel/utils/openFirstSheet.ts` — `keepText`

## 관련

- [`excel-cell-type-leaks-through-raw-parse.md`](excel-cell-type-leaks-through-raw-parse.md) — 양식이 있는 업로드의 기본 규칙(글자 칸은 보이는 글자, 숫자 칸만 원래 값)
- [`export-file-columns-by-position-and-text-format.md`](export-file-columns-by-position-and-text-format.md) — 열 위치로 주고받는 파일
- `docs/solutions/logic-errors/excel-csv-cell-value-pitfalls-date-bom-exponent.md`(로컬) — 주문 엑셀의 날짜·지수 표기
