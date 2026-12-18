---
title: 같은 데이터에 입구가 늘면 검증과 저장 값은 한 벌로 두고, 입구별 차이는 검증 전에 입력을 바꿔 흡수한다 — 주문 직접 등록
date: 2026-12-18
category: architecture-patterns
module: features/order, features/orderExcelForm, app/api/orders
problem_type: architecture_pattern
component: validation
severity: medium
applies_when:
  - 이미 있는 저장 경로(엑셀 bulk)와 같은 종류의 행을 만드는 새 입구(화면 1건 등록)를 추가할 때
  - 새 입구만 규칙 하나가 다를 때(예: 엑셀은 필수인 번호가 직접 등록에서는 선택)
  - 화면에는 필드별 오류가, 기존 입구에는 문자열 오류 목록이 필요할 때
symptoms:
  - 화면은 통과시킨 값을 서버가 거절하거나, 반대로 서버만 통과시키는 값이 생긴다
  - 같은 종류의 주문이 입구에 따라 다른 기본값(상태·쇼핑몰ID·계정)을 갖는다
  - 검증 함수에 "직접 등록이면" 같은 플래그가 늘어 엑셀 규칙이 같이 흔들린다
tags:
  - validation
  - single-source
  - order
  - excel
---

# 같은 데이터에 입구가 늘면 검증과 저장 값은 한 벌로 두고, 입구별 차이는 검증 전에 입력을 바꿔 흡수한다

## Context

주문의 입구는 API 수집, 엑셀폼 등록(`POST /api/orders/bulk`)에 이어 2026-12-18 **화면 직접 등록**(`POST /api/orders`, `/order/register`)이 생겼다. 직접 등록은 전화·카톡 주문용이고, 엑셀 주문과 **같은 종류의 주문**을 만든다 — 엑셀폼 몰, 신규주문, 계정 없음, 쇼핑몰ID = 등록자 이메일.

다른 점은 하나다. 엑셀은 쇼핑몰주문번호가 필수인데, 전화 주문에는 몰이 준 번호가 없어 **직접 등록에서는 선택**이고 비면 서버가 채운다(사용자 결정).

## Guidance

### 1. 검증은 한 함수, 출력 모양만 입구에 맞춘다

`validateOrderRowFields`(필드 key·라벨·사유)를 정본으로 두고, 엑셀 경로의 `validateOrderExcelRow`는 그것을 `'<라벨>: <사유>'` 문자열로 바꾸는 얇은 래퍼로 만들었다. 화면은 key로 입력칸 옆에 오류를 붙이고, 엑셀은 기존 오류 목록 형식을 그대로 받는다. 회귀 테스트가 "래퍼 출력 = 필드 오류를 문자열로 바꾼 것"을 고정한다.

화면과 route가 **같은 함수**를 부르므로 둘 사이 판정이 갈라질 수 없다. 화면 폼은 Zod 같은 별도 규칙을 두지 않는다 — 필수 표시(`*`)도 같은 정본(`ORDER_EXCEL_FIELDS`)에서 읽는다.

### 2. 입구별 차이는 플래그가 아니라 입력 변환으로

"직접 등록이면 번호 비어도 됨"을 검증 함수에 플래그로 넣지 않았다. 대신 검증 **전에** 빈 번호를 채운다.

- route: `fillShopOrderNumber(order, orderNumber)` — 막 생성한 주문번호로 채운다. 주문번호는 겹치지 않으니 중복 판정(워크스페이스 + 몰 + 번호)에도 안 걸린다.
- 화면: 같은 함수에 임시 값(`'PENDING'`)을 넣어 검증만 한다.

검증 함수는 여전히 "번호 필수"만 알고, 엑셀 경로는 손대지 않는다. 플래그 방식이었다면 엑셀 규칙과 직접 등록 규칙이 한 함수 안에서 분기로 섞인다.

같은 원리로, 화면 Select는 배송타입 **코드**를 쓰지만 검증 함수는 엑셀 규칙대로 **표시명**만 받는다. 화면이 보낼 때 표시명으로 바꾼다(`toDirectOrderInput`) — 검증 함수가 코드도 받게 넓히면 엑셀에서 코드를 적은 행까지 통과한다.

### 3. 저장 값 조립도 한 함수

`buildManualOrderInsert(values, { orderNumber, ownerId, mallCode, email, now })`를 엑셀 bulk route와 직접 등록 route가 같이 쓴다. 상태·쇼핑몰ID·계정 같은 "계정 없는 주문"의 기본값이 한 곳에 있어, 한 입구만 바뀌어 같은 종류의 주문이 다른 값을 갖는 일이 없다.

## 판단 기준

새 입구를 붙일 때 묻는다: **"두 입구 중 한쪽 규칙만 바뀌면 무엇이 조용히 틀리는가."** 답이 "같은 종류의 데이터가 입구에 따라 다르게 저장된다"면 한 벌로 둔다. 입구가 실제로 다른 규칙을 가지면, 그 차이를 공용 함수 안의 분기로 넣지 말고 공용 함수에 들어가기 전의 입력 변환으로 표현한다.

## 관련

- `user-defined-mall-as-excel-form.md` — 엑셀폼 = 사용자 정의 몰
- `display-label-to-domain-code-boundary.md` — 표시명 ↔ 코드 경계
- 설계: `docs/superpowers/specs/2026-12-18-order-direct-register-design.md`(로컬)
