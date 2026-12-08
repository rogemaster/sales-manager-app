---
title: 사용자가 만든 몰은 고정 몰 목록과 같은 코드 자리에 넣고, 이름은 서버가 채운다 — 주문 엑셀폼
date: 2026-12-09
category: architecture-patterns
module: features/orderExcelForm, features/order, app/api/orders
problem_type: architecture_pattern
component: data_model
severity: high
applies_when:
  - 코드에 고정된 목록(쇼핑몰 16개)에 사용자가 직접 항목을 추가할 수 있게 해야 할 때
  - 이미 고정 목록 코드를 저장하는 테이블(orders.mall_code)에 새 출처의 행이 들어올 때
  - 화면 여러 곳이 코드 → 이름 조회를 각자 하고 있을 때
  - 같은 대상(몰)이 두 입구(API 수집·엑셀)로 들어올 수 있을 때
symptoms:
  - 새로 추가한 항목의 이름이 목록·상세·필터에서 비어 보인다
  - 필터 요청 스키마가 고정 코드만 허용해 새 항목으로 거르면 400이 난다
  - 같은 이름의 몰이 필터에 두 개 보이고, 한쪽으로 걸러도 다른 쪽 주문이 나오지 않는다
tags:
  - domain-model
  - union-type
  - display-name
  - excel
  - order
---

# 사용자가 만든 몰은 고정 몰 목록과 같은 코드 자리에 넣고, 이름은 서버가 채운다

## Context

주문의 입구는 API 수집과 엑셀 등록 둘이다(`domain-design.md`). 엑셀은 우리가 API로 지원하지 않는 몰의 주문을 받는 입구라, 그 몰은 고정 목록(`SHOPPING_MALLS`, 16개)에 없다. 2026-12-08 사용자 정의로 **엑셀폼 1개 = 사용자 정의 쇼핑몰 1개**가 됐다 — 폼 이름이 쇼핑몰명이고, 몰 코드는 생성 때 서버가 부여한다.

문제는 주문 쪽이 고정 목록을 전제로 짜여 있었다는 것이다. 이름 표시(`getShoppingMallName(order.mallCode)`), 쇼핑몰 필터 선택지(`SHOPPING_MALL_OPTIONS`), 목록 요청 검증(`z.enum(SHOPPING_MALL_CODES)`)이 모두 고정 16개만 안다.

## Guidance

### 1. 코드는 같은 자리, 타입은 합집합

주문 테이블에 "엑셀 몰" 컬럼을 따로 두지 않고 `mall_code` 하나에 둘 다 담는다.

```ts
// src/shared/types/mallCode.ts
export type ExcelMallCode = `XL_${string}`;
export type MallCode = ShoppingMalls | ExcelMallCode;
export const isExcelMallCode = (code: string): code is ExcelMallCode => /^XL_[A-Z0-9]+$/.test(code);
```

- 접두어(`XL_`)로 출처가 코드만 보고 갈린다. 고정 코드와 겹칠 수 없다.
- 기본 양식은 전 워크스페이스 공통 코드 `XL_DEFAULT` 하나다. 이름이 고정이라 워크스페이스마다 만들 이유가 없다.
- 코드는 바뀌지 않고 이름은 바뀐다. 주문은 코드만 갖는다.

### 2. 이름은 서버가 한 곳에서 채운다

| 방식 | 결과 |
|------|------|
| **서버가 응답에 `mallName`을 채운다 (채택)** | 이름을 아는 곳이 `resolveMallName` 하나. 화면은 받은 값을 그린다 |
| 화면이 폼 목록을 받아 코드 → 이름 조회 | 이름을 표시하는 화면마다 조회가 생긴다. 한 곳만 빠뜨려도 그 화면만 이름이 빈다 — "여러 벌 중 한 벌만 바뀌면 조용히 틀린다" |
| 주문 행에 업로드 시점 이름 복사 | 조회는 가장 단순하지만 "폼 이름을 고치면 기존 주문의 몰 이름도 바뀐다"(사용자 결정)와 충돌 |

`loadMallNameResolver(ownerId)`가 그 워크스페이스의 폼 이름을 한 번 읽어 목록·상세·수정 응답에 `mallName`을 붙인다. 표시는 고정 몰은 고정 이름, `XL_DEFAULT`는 `기본양식`, 사용자 폼은 `<이름> (엑셀)`이다 — 같은 이름의 고정 몰과 구분된다.

### 3. 필터 선택지·요청 검증도 합집합으로

- 선택지는 서버(`GET /api/orders/mall-options`)가 "고정 16개 + 기본양식 + 이 워크스페이스의 폼"으로 돌려준다. 사용안함 폼도 남긴다 — 그 몰의 기존 주문을 거를 수 있어야 한다.
- 요청 스키마는 `고정 코드 | 'ALL' | isExcelMallCode`. 다른 워크스페이스의 `XL_` 코드를 보내도 `ownerId` 조건이 이미 걸러 결과가 비므로 존재 확인은 하지 않는다.
- 폼이 바뀌면(생성·수정·사용여부) 폼 목록, 몰 선택지, 주문 목록 쿼리를 함께 무효화한다 — 이름이 주문 화면에 번진다.

### 4. 두 입구가 같은 몰을 향하면 생성 시점에 막는다

폼 이름이 **이 워크스페이스에 쇼핑몰계정이 등록된 고정 몰의 이름**이면 폼을 만들 수 없다(사용자 결정). 계정이 있으면 수집 경로가 있으니 엑셀 경로와 섞지 않는다. 계정이 없으면 엑셀이 유일한 입구라 허용한다.

- 검사는 생성·이름 변경 때만 한다. 폼을 먼저 만들고 나중에 같은 몰 계정을 등록하는 것은 막지 않는다 — 계정 등록(설정 화면)을 엑셀폼과 엮으면 원인을 찾기 어려운 오류가 된다. 이미 올린 주문도 옮기지 않는다.
- 그 밖의 금지: `기본양식`, 워크스페이스 안 중복(앞뒤 공백·대소문자 무시). 중복은 DB 식 유니크 인덱스 `(owner_id, lower(name))`도 막고, 동시 저장으로 인덱스에 걸리면 400으로 돌려준다.

### 5. 지우지 않는다

폼은 삭제 기능이 없고 사용안함으로만 끈다. 폼이 곧 몰이라 지우면 그 폼으로 올린 주문의 몰 이름이 사라진다.

## Why This Matters

고정 목록에 항목을 "추가"하는 기능은 그 목록을 소비하는 모든 곳의 전제를 깬다. 이번에 손댄 곳은 표시 2곳(목록·상세), 필터 선택지, 요청 검증, 쿼리 무효화 묶음이다. 이름 해석을 서버 한 곳으로 모으지 않았다면, 다음에 주문을 보여주는 화면(홈 통계·클레임 등)을 만들 때마다 같은 조회를 기억해 넣어야 했다.

## When to Apply

- 사용자 정의 항목이 기존 고정 enum과 같은 의미 자리를 차지할 때 — 컬럼을 늘리지 말고 접두어로 구분되는 합집합 타입을 쓴다.
- 이름이 바뀔 수 있는 참조 대상을 여러 화면이 표시할 때 — 이름은 응답 시점에 서버가 붙인다.

## Examples

- `src/shared/types/mallCode.ts` — `MallCode`, `isExcelMallCode`
- `src/features/orderExcelForm/util/mallName.ts` — `resolveMallName`, `toOrderMallOptions`
- `src/features/orderExcelForm/server/mallNameResolver.ts` — 워크스페이스 폼 이름 로드
- `src/features/orderExcelForm/util/formNameRule.ts` — 폼 이름 금지 규칙
- `src/app/api/orders/list/route.ts`, `src/app/api/orders/[orderId]/route.ts` — `mallName` 부착

## Related

- `.claude/rules/domain-design.md` — "엑셀폼 = 사용자 정의 쇼핑몰"
- `.claude/rules/excel.md` — "주문 엑셀 등록 — 엑셀폼 매칭, 미리보기 없음"
- [`collected-order-dedup-partial-unique-index.md`](collected-order-dedup-partial-unique-index.md) — 쇼핑몰주문번호 중복 기준(워크스페이스 + 몰 + 번호)
- 설계: `docs/superpowers/specs/2026-12-08-order-excel-bulk-design.md`
