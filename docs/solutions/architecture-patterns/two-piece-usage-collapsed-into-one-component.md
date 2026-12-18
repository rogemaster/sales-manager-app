---
title: 쓰려면 두 조각(스크립트 + 호출)이 필요한 기능은 한 컴포넌트로 묶는다 — 주소검색 버튼
date: 2026-12-18
category: architecture-patterns
module: components/common, hooks, features/order
problem_type: architecture_pattern
component: ui
severity: low
applies_when:
  - 외부 스크립트(<Script>)를 페이지에 넣고, 그 스크립트를 부르는 hook을 따로 써야 동작하는 기능
  - 그런 기능을 쓰는 화면이 둘 이상으로 늘 때
symptoms:
  - 한 화면만 <Script>를 빠뜨려 버튼이 눌러도 아무 반응이 없다(타입 검사·빌드는 통과)
  - 스크립트 주소가 화면마다 복사돼 있다
tags:
  - shared-component
  - external-script
  - silent-failure
---

# 쓰려면 두 조각이 필요한 기능은 한 컴포넌트로 묶는다

## Context

다음 우편번호 검색은 두 조각이 있어야 동작했다 — 레이아웃의 `<Script src=…postcode.v2.js>`(라이브러리를 받아 `window.daum`을 만든다)와 `useDaumPostcode`(버튼 클릭 때 검색 창을 열고 결과를 받는다). 주문 상세에 이어 2026-12-18 주문 직접 등록 화면이 생기며 사용처가 둘이 됐다.

hook은 `window.daum`이 없으면 아무것도 하지 않고 끝났다. 그래서 새 화면이 hook만 쓰고 `<Script>`를 빠뜨리면 **버튼이 조용히 죽는다** — 코드도 타입도 빌드도 정상이고, 눌러 봐야 안다.

## 검토한 방법

| 방법 | 쓰는 쪽이 할 일 | 남는 위험 |
|------|----------------|----------|
| (a) `<Script>`만 공용 컴포넌트로 | 스크립트 컴포넌트 + hook 둘 다 | 주소는 한 곳이 되지만 둘 중 하나를 빠뜨리는 실수는 그대로 |
| (b) hook이 스크립트를 직접 불러옴 | hook 하나 | 첫 클릭 때 로드 지연, 로더 코드·테스트가 생김 |
| **(c) 버튼 컴포넌트가 스크립트 + 버튼 + 열기를 모두 맡음** | 버튼 하나 | 없음(채택) |

(b)와 (c)도 "공용 것을 안 쓰고 `window.daum`을 직접 부르는" 코드는 막지 못한다. 하지만 그건 빠뜨림이 아니라 **diff에 보이는 별도 구현**이라 리뷰에서 걸린다. 없애려는 것은 "필요한 두 조각 중 하나를 빠뜨리는, 보이지 않는 실수"다.

## Guidance

- `src/components/common/PostcodeSearchButton.tsx`가 `<Script>`, [주소검색] 버튼, 검색 창 열기를 한꺼번에 갖는다. 스크립트 주소는 이 파일에만 있다. 화면은 `<PostcodeSearchButton onComplete={…} size="sm" />`만 놓는다.
- 같은 src의 `next/script`는 한 번만 받으므로 버튼이 여러 개(주문자·수취인)여도 중복 로드되지 않는다. 버튼이 렌더될 때 미리 받아 첫 클릭 지연이 없다.
- 스크립트가 아직 없거나 못 받았으면 조용히 넘어가지 않고 알림을 띄운다. 직접 입력이 허용된 화면(주문 직접 등록)에서는 사용자가 그대로 손으로 적으면 된다.
- `useDaumPostcode`는 이 버튼 안에서만 쓴다.

## 판단 기준

공통화 여부는 "한 벌만 바뀌면(또는 빠지면) 무엇이 조용히 틀리는가"로 정한다(CLAUDE.md). 여기서는 답이 "그 화면의 버튼이 아무 반응 없이 죽는다"였다. 묶는 단위는 **쓰는 쪽이 실제로 놓는 것**(버튼)으로 잡는다 — 조각 하나(스크립트)만 공용화하면 조립 책임이 여전히 화면에 남는다.
