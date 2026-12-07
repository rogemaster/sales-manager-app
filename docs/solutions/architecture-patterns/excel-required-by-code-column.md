---
title: 값에 따라 필수 칸이 달라지는 엑셀 양식은 도메인이 표를 만들어 공용 검증에 넘긴다
date: 2026-12-08
category: architecture-patterns
module: components/excel, features/products
problem_type: architecture_pattern
component: validation
severity: medium
applies_when:
  - 한 컬럼(종류 코드)의 값에 따라 다른 컬럼들의 의미와 필수 여부가 갈리는 엑셀 양식을 만들 때
  - 공용 엑셀 계층(src/components/excel/)에 도메인별 검증 규칙이 필요해 보일 때
  - 종류마다 항목 수가 다른 가변 구조를 고정 컬럼 양식에 담아야 할 때
  - 주문 엑셀 등 새 도메인의 대량등록 양식을 설계할 때
symptoms:
  - 공용 validate.ts에서 도메인 상수를 import하고 싶어진다
  - 종류별로 컬럼을 따로 만들면 양식 폭이 종류 수 × 항목 수로 늘어난다
  - 필수 항목이 빈 행이 미리보기를 지나 서버에서야 400으로 막힌다
tags:
  - excel
  - validation
  - layering
  - variable-schema
---

# 값에 따라 필수 칸이 달라지는 엑셀 양식은 도메인이 표를 만들어 공용 검증에 넘긴다

## 문제

상품정보제공고시는 종류가 40개이고, 종류마다 항목 수(최대 14개)와 필수 항목이 다르다. 의류의 2번째 항목은 "색상(필수)"인데, 휴대형 통신기기의 2번째 항목은 선택이다. 사용자는 한 파일에 여러 종류의 상품을 섞어 올린다(2026-12-07 사용자 확인).

종류별로 컬럼을 따로 두면 양식이 수백 칸이 된다. 그래서 `상품정보고시코드` 한 칸과 `정보고시 1~14` 칸을 두고, 칸 N이 그 행의 종류의 N번째 항목이라고 정했다. 그러면 **같은 컬럼의 필수 여부가 행마다 다르다.** 기존 템플릿 속성(`req`·`requiredWhen`)은 컬럼 단위이거나 값 하나에 대한 조건이라 이를 표현하지 못한다.

공용 엑셀 계층은 상품 상수를 import하지 않는다(`strategies/` 제외). 공용 `validate.ts`가 고시 상수를 읽으면 이 경계가 깨진다.

## 결정 — 공용 계층은 "코드 → 항목명" 표만 안다

템플릿 속성 `requiredByCode: { header, labels }`를 추가했다(`src/types/excel.type.ts`).

- `header`: 코드가 적힌 컬럼 이름 (`상품정보고시코드`)
- `labels`: 이 칸이 **필수인 코드만** 키로 담은 표 (`{ 'PID-01': '색상', ... }`)

공용 `validate.ts`는 행의 코드가 `labels`의 키이고 칸이 비어 있으면 `EMPTY_REQUIRED_BY_CODE`를 낸다. 메시지에 항목명을 넣어 `[정보고시 2(색상)] 값이 비어 있습니다.`가 된다. 공용 계층은 "고시"를 모르고, 표가 무엇을 뜻하는지도 모른다.

표는 상품 쪽 `disclosureExcel.ts`의 `buildDisclosureTemplateColumns()`가 고시 상수에서 만들어 템플릿에 넣는다. 상수에서 파생하므로 필수 여부가 상수와 어긋날 수 없다.

### 표에 없는 경우는 전부 통과로 둔다

- **코드가 틀리거나 비어 있으면** 칸을 검사하지 않는다. 코드 컬럼 자신의 `req`·`allowed`가 한 번만 잡는다. 여기서도 잡으면 코드 오류 하나에 칸 오류가 14개 붙는다.
- **선택 항목이거나 그 종류에 없는 칸**은 표에 키가 없어 통과한다. 그 종류의 항목 수를 넘는 칸에 적힌 값은 오류 없이 버린다(사용자 결정: "코드만 받으면 돼, 뒤 칸 값은 별도의 오류처리 하지말고 무시").
- **컬럼 자체가 없어도** `MISSING_FIELD`가 아니다(`requiredWhen`과 같은 이유 — 조건에 안 걸린 행까지 미리보기가 막힌다).

## 칸 순서의 정본은 상수 배열 순서다

칸 N = 그 종류 `fields[N-1]`이다. 그래서 `informationDisclosure.constants.ts`의 배열 순서가 곧 엑셀 양식의 계약이다. 순서를 바꾸거나 중간에 항목을 넣으면 **이미 작성된 파일의 값이 다른 항목에 오류 없이 저장된다.** 상수 파일에 주석으로 남겼다 — 새 항목은 배열 끝에 붙인다.

## 사용자가 칸의 뜻을 알게 하는 방법

양식만 보면 `정보고시 3`이 무엇인지 알 수 없다. 다운로드 양식에 `상품정보고시 안내` 시트를 붙여 코드별 칸 N의 항목명과 `(필수)` 표시를 보여준다(`excelDownload`의 `extraSheets`). 업로드는 첫 시트만 읽으므로 입력 시트가 반드시 첫 번째여야 한다.

화면의 "양식 포함 항목" 목록과 미리보기에는 `정보고시 N`을 보이지 않는다(2026-12-08 사용자 결정). 칸의 뜻은 행마다 달라 목록 한 줄로 설명할 수 없고, 미리보기 폭을 늘리지 않기 위해서다. 문제는 오류 메시지로만 알린다.

## 서버도 같은 규칙을 갖는다

엑셀 검증은 첫 방어선일 뿐이다. 서버 쓰기 검증(`findInformationDisclosureViolation`, `src/features/products/util/disclosureRule.ts`)이 종류 key·id·name의 일치와 필수 항목의 공백 여부를 다시 본다. 이전에는 서버가 모양만 확인해 엑셀이 보낸 빈 고시(`key: ''`)도 통과했다 — [`deferred-input-path-keeps-server-validation-loose.md`](deferred-input-path-keeps-server-validation-loose.md)의 "남은 것"이 이번에 해소됐다.

- 서버는 id·name이 상수와 정확히 같은지 확인한다. 그래서 **종류의 id·name 문구를 바꾸면 이전 문구로 저장된 상품이 수정 화면에서 저장되지 않는다.** 같은 종류를 다시 골라도 값이 바뀌지 않아 화면에서 복구할 길이 없다. 바꿔야 하면 기존 데이터 처리와 함께 정한다(상수 파일 주석).

## 다른 양식에 적용할 때

주문 엑셀처럼 "종류 코드에 따라 뒤 칸의 뜻이 달라지는" 양식이면 같은 방식을 쓴다. 도메인 쪽에서 `requiredByCode` 표를 만들어 템플릿에 넣고, 칸 순서의 정본이 될 상수 배열을 하나로 정하고, 안내 시트를 붙인다. 공용 계층에는 손대지 않는다.

관련: [`display-label-to-domain-code-boundary.md`](display-label-to-domain-code-boundary.md). 원 스펙은 로컬 전용 `docs/superpowers/specs/2026-12-07-product-disclosure-excel-design.md`.
