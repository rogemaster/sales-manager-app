---
title: "검색 결과 전체" 다운로드는 목록 화면과 같은 조건 함수 하나로 고른다 — 주문 엑셀 다운로드
date: 2026-12-22
category: architecture-patterns
module: features/order/server, app/api/orders/list, app/api/orders/export
problem_type: architecture_pattern
component: query
severity: medium
applies_when:
  - 목록 화면에 "지금 검색 결과를 통째로" 내보내거나 일괄 처리하는 기능을 붙일 때
  - 목록 route가 공용 조건 함수 뒤에 자기만의 조건을 몇 줄 덧붙이고 있을 때
symptoms:
  - 화면에는 10건인데 다운로드 파일에는 다른 택배사·상태의 주문까지 섞여 나온다
  - 확인 창의 "검색 결과 N건"과 파일의 행 수가 다르다
tags:
  - query
  - single-source
  - order
  - excel
---

# "검색 결과 전체" 다운로드는 목록 화면과 같은 조건 함수 하나로 고른다

## Context

주문 엑셀 다운로드(2026-12-22)의 대상 규칙은 사용자 결정 ③이다 — **선택한 주문이 있으면 그것만, 없으면 확정된 검색 조건 전체.** 확인 창은 화면 목록이 받은 `total`로 "검색 결과 N건 전체를 다운로드합니다"라고 적는다.

착수 시점의 주문목록 route는 공용 `buildOrderFilterConditions`(기간·쇼핑몰·검색어 등, 송장등록 목록도 쓰는 것) 뒤에 **택배사·주문상태 조건 두 줄을 route 안에서 직접** 붙이고 있었다. 다운로드 route가 공용 함수만 부르면 그 두 줄이 빠진다. 증상은 오류가 아니라 "택배사로 걸러 놓고 받았는데 다른 택배사 주문이 섞여 있다" — 확인 창 건수와 파일 행 수가 어긋날 뿐 아무것도 실패하지 않는다.

## Guidance

### 1. 목록 route의 조건 전체를 함수로 올리고, 두 route가 그것만 부른다

`buildOrderListConditions(ownerId, filters)`(`features/order/server/orderListConditions.ts`)가 공용 조건 + 택배사 + 주문상태를 만든다. `/api/orders/list`와 `/api/orders/export`가 같은 함수, 같은 필터 스키마(`orderListRequestSchema.shape.filters`)를 쓴다. 정렬도 목록과 같다(수집일 내림차순, 주문번호).

송장등록 목록이 쓰는 `buildOrderFilterConditions`는 건드리지 않았다 — 그 화면은 택배사·상태 필터가 없고 의미가 다르다. 공용화 범위는 "같은 결과를 보여줘야 하는 쌍"까지다.

### 2. 화면은 확정된 검색 조건을 그대로 보낸다

다운로드는 입력 중인 draft가 아니라 `committedFiltersAtom`(검색 버튼으로 확정된 값)을 보낸다. 목록 쿼리가 쓰는 값과 같아야 확인 창 건수와 파일이 맞는다. 목록을 불러오는 중이면(`total`이 아직 없으면) "불러오는 중"으로 막는다 — 0건으로 읽어 "다운로드할 주문이 없습니다"를 띄우면 거짓 안내다.

### 3. 상한은 서버가 한 번 더 센다

화면은 `total`로 1,000건(`ORDER_EXPORT_MAX_ROWS`) 초과를 미리 막지만, export route도 같은 조건으로 `count`를 먼저 세고 넘으면 400이다. 화면 `total`과 다운로드 시점 사이에 주문이 수집될 수 있기 때문이다.

## 판단 기준

"이 기능이 보여주는 집합이 다른 화면의 집합과 **같아야 한다**고 사용자가 믿는가?" 그렇다면 조건을 만드는 코드는 한 벌이어야 한다. route 안에 조건 몇 줄이 따로 붙어 있으면 공용화가 덜 된 것이다 — 두 번째 소비자가 생기는 순간 그 몇 줄을 함수 안으로 옮긴다.

## 관련

- `page-scoped-selection-state-reset.md` — 선택은 페이지가 바뀌면 비워진다(선택 다운로드 건수가 맞는 이유)
- `export-file-columns-by-position-and-text-format.md` — 같은 기능의 파일 형식 결정
- 설계: `docs/superpowers/specs/2026-12-22-order-excel-download-design.md`(로컬)
