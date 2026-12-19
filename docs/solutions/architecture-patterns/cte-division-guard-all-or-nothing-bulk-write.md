---
title: 일괄 저장의 "전부 아니면 전무"를 neon-http에서 지키기 — CTE 한 문장 + 0 나누기 가드
date: 2026-12-19
category: architecture-patterns
module: features/order/server/orderInvoiceSave, app/api/orders/invoice, lib/pgErrorCode
problem_type: architecture_pattern
component: database
severity: medium
applies_when:
  - 여러 행을 한 번에 저장하는데 한 행이라도 못 쓰면 아무것도 저장하지 않아야 할 때(전부 아니면 전무)
  - 앱이 검증한 뒤 UPDATE 사이에 다른 사용자가 같은 행의 상태를 바꿀 수 있을 때
  - neon-http라 BEGIN … 확인 … ROLLBACK 같은 대화형 트랜잭션을 쓸 수 없을 때
symptoms:
  - 검증은 통과했는데 그 사이 상태가 바뀐 행만 조용히 빠지고 나머지는 저장된다
  - UPDATE 건수를 앱에서 확인했지만 이미 커밋돼 되돌릴 수 없다
tags:
  - drizzle
  - neon
  - cte
  - concurrency
  - bulk-write
---

# 일괄 저장의 "전부 아니면 전무" — CTE 한 문장 + 0 나누기 가드

## Context

송장등록 화면(`/order/invoice`)은 여러 주문의 택배사·송장번호를 한 번에 저장한다. 사용자가 정한 규칙은 **전부 아니면 전무**다. 거절할 행이 하나라도 있으면 아무것도 저장하지 않고, 거절한 행을 전부 돌려준다. 주문 엑셀 등록과 같은 규칙이고, 다음에 만들 송장 엑셀도 같은 저장을 쓴다.

앱 검증(`planInvoiceSave`)으로 대부분의 거절은 저장 전에 잡힌다. 남는 구멍은 **검증과 UPDATE 사이의 동시 변경**이다. 검증할 때는 발주확인이던 주문을, 그 사이 다른 사용자가 송장전송이나 취소로 바꿀 수 있다.

- UPDATE의 WHERE에 출발 상태 조건을 두면 그 행은 덮어쓰지 않는다. 대신 **그 행만 빠지고 나머지는 저장된다.** 전무가 아니다.
- 갱신된 행 수를 앱에서 세어 보고 되돌리려 해도, neon-http는 문장마다 자동 커밋이다. 이미 반영된 행을 되돌릴 방법이 없다.
- `db.batch`는 트랜잭션이지만, 앞 문장의 결과를 보고 실패시키는 조건 분기를 넣을 수 없다.

## Guidance

UPDATE·이력 INSERT·건수 확인을 **CTE 한 문장**에 넣는다. 건수가 맞지 않으면 바깥 SELECT에서 **일부러 오류를 낸다.** 문장 하나가 실패하면 CTE 안의 UPDATE·INSERT까지 모두 되돌려진다.

```sql
WITH input(order_number, …, from_status, …) AS (VALUES …),
updated AS (
  UPDATE orders AS o SET …
  FROM input AS i
  WHERE o.owner_id = $owner AND o.order_number = i.order_number
    AND o.order_status = i.from_status          -- 검증 시점 상태 그대로일 때만
  RETURNING o.order_number, i.changed_fields
),
hist AS (INSERT INTO order_edit_histories (…) SELECT … FROM updated RETURNING 1)
SELECT 1 / (CASE WHEN (SELECT count(*) FROM updated) = $n
                  AND (SELECT count(*) FROM hist) = $n THEN 1 ELSE 0 END) AS ok
```

- **0 나누기(SQLSTATE `22012`)가 "되돌림" 신호다.** 앱은 이 코드면 409(다른 사용자가 먼저 변경 — 다시 불러온 뒤 저장)로, 그 밖의 오류는 500으로 답한다. drizzle은 드라이버 오류를 `cause`로 감싸므로 코드는 사슬을 따라 찾는다(`src/lib/pgErrorCode.ts`의 `hasPgErrorCode`).
- **출발 상태는 "편집 가능한 상태 목록"이 아니라 "검증 때 읽은 그 상태"로 비교한다**(`o.order_status = i.from_status`). 그래야 검증 때 계산한 `setRegisteredAt`·`changedFields`가 실제로 저장되는 행과 어긋나지 않는다.
- **판정은 순수 함수, 실행은 이 문장 하나**로 나눈다. 판정(`planInvoiceSave`)은 테스트로 지키고, 실행부(`applyInvoiceSave`)는 판정 결과만 받는다. 다른 입구(엑셀)는 판정 함수 앞에 변환만 붙인다.
- 대상이 0개면 DB를 부르지 않는다(값이 전부 같은 행은 "변경 없음"으로 센다).

## Why

검토에서 확인한 Postgres 동작이 이 방식을 받쳐 준다.

- **CTE 안의 데이터 변경 문장은 바깥에서 참조하든 안 하든 정확히 한 번 실행된다.** 그리고 문장 전체가 하나의 단위라, 바깥 SELECT가 실패하면 함께 되돌려진다. neon-http의 자동 커밋은 "문장 하나"에 걸리므로 원자성이 유지된다.
- **가드 식에 스칼라 서브쿼리가 있어서 미리 계산되지 않는다.** 실행할 때만 0 나누기가 난다.
- **READ COMMITTED에서는 다른 트랜잭션이 먼저 커밋한 행을 갱신 직전에 최신 값으로 다시 확인한다.** 그래서 그 사이 상태가 바뀐 행은 WHERE에 걸려 갱신에서 빠지고, 건수가 어긋나 가드가 터진다.
- `count(*)`(bigint)와 비교하는 바인드 파라미터는 Postgres가 bigint로 추론한다.

반대로, "갱신 건수 확인 → 다른 문장으로 되돌리기"는 두 문장 사이에 실패하면 되돌리기 자체가 빠진다. 같은 일을 하는 다른 방법이 이 드라이버에는 없다.

**대가:** 오류를 제어 흐름으로 쓰므로 SQL만 봐서는 의도가 드러나지 않는다. 실행부 주석에 "0 나누기는 의도된 되돌림"을 반드시 적는다. raw SQL이라 테이블·컬럼 이름이 바뀌어도 타입 검사가 잡지 못한다(기존 `applyBulkStatusChange`와 같은 제약).

## 관련

- `neon-http-batch-and-cte-atomic-writes.md` — neon-http에서 원자성을 얻는 두 방법(db.batch / CTE). 이 문서는 그 CTE 쪽에 "건수 확인 후 전체 실패"를 더한 것이다.
- 송장등록 설계·계획(로컬): `docs/superpowers/specs/2026-12-19-order-invoice-register-screen-design.md`, `docs/superpowers/plans/2026-12-19-order-invoice-register-screen.md`
