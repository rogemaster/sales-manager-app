# 도메인 설계 규칙

## 이 서비스가 하는 일 — 아래 규칙들이 서 있는 전제

이 프로젝트는 **여러 외부 쇼핑몰에서 각각 관리해야 하는 모든 관리 포인트(상품·주문·클레임 등)를 한 곳에서 일괄로 처리하는** 서비스다. 판매자가 몰마다 따로 들어가 하던 일을 여기서 한 번에 한다.

상품 등록·수정은 그중 한 영역일 뿐이다. **"상품 연동 서비스"로 좁혀 이해하면 안 된다** — 신규 도메인을 설계할 때 상품 쪽 구조만 보고 판단하면 방향이 어긋난다.

영역마다 데이터가 흐르는 방향이 다르다.

| 영역 | 방향 | 현재 구현 |
|------|------|----------|
| 상품 | **내보내기** — 우리가 만든 데이터를 각 몰로 전송 | `/shopping/register` 전송, `/shopping/linked-products` 수정·재전송 |
| 주문 | **가져오기** — 각 몰의 데이터를 수집해 통합 | `/order/collect` 계정별 수집(네이버는 시뮬레이터, 그 외 몰은 연동상품 기반 무작위), `/order/list` — 발주확인·송장전송은 수집 계정으로 몰에 보낸다(네이버는 시뮬레이터, 그 외 몰은 무작위 판정, 계정 없는 주문은 우리 상태만), `/order/create` 엑셀폼으로 엑셀 등록, `/order/register` 화면 직접 등록(1건), `/order/list` 엑셀 다운로드(기본양식·사용자 다운로드 폼 — `excel.md`), `/order/invoice` 송장등록(화면 입력·택배사 엑셀 업로드 — `excel.md`) |
| 클레임 | **가져오기** — 주문에 딸려 조회 | `GET /api/orders/:orderId/claim` |

**주문의 입구는 API 수집과 엑셀 등록, 그리고 화면 직접 등록이다.** 주문을 API로 가져오려면 외부몰이 API를 제공해야 하는데, API가 없는 몰도 있다. 사용자는 그런 몰의 주문을 엑셀로 등록해 **모든 몰의 주문을 한 곳에서 관리**한다. 그래서 주문 엑셀 대량등록은 "가져오기 방향과 안 맞는 기능"이 아니라 통합관리 목적에 더 부합하는 기능이다(2026-09-30 사용자 정의). 주문 테이블은 수집 작업·쇼핑몰계정을 필수 참조로 두지 않는다 — 엑셀 주문에는 둘 다 없을 수 있다.

**직접 등록 = 엑셀 주문과 같은 종류(2026-12-18 사용자).** 전화·카톡 주문을 화면에서 1건씩 넣는 입구다. 쇼핑몰은 엑셀폼 몰만 고르고(수집 경로가 있는 고정 몰과 섞지 않는다), 검증(`validateOrderRowFields`)과 저장 값(`buildManualOrderInsert`)을 엑셀과 함께 쓴다. 다른 점은 쇼핑몰주문번호가 선택이라는 것 하나이고, 비면 서버가 주문번호로 채운다. 근거: [`one-entity-many-entrances-share-validator-and-insert.md`](../../docs/solutions/architecture-patterns/one-entity-many-entrances-share-validator-and-insert.md)

**쇼핑몰 취소완료는 기존 주문에도 반영한다(2027-01-01 사용자).** 발주확인·송장전송이 거절됐을 때(몰 상태를 다시 조회해 취소인지 확인)와 주문수집 때, `applyMallCancellations`(`features/order/server/orderMallCancel.ts`) 하나로 바꾼다. 추후 클레임 수집·동기화도 이 함수를 쓴다.

- 발송 전 주문만 바꾼다(`MALL_CANCELABLE_STATUSES`). 송장등록 주문도 바꾸고 송장번호는 남긴다 — **사용자가** 송장등록 주문의 상태를 바꾸는 것은 여전히 잠겨 있다(`LOCKED_ORDER_STATUSES`). 두 규칙을 합치지 않는다.
- 거절 코드 `INVALID_STATUS`만 보고 취소로 판단하지 않는다 — 이미 배송중인 주문에도 같은 코드가 온다.
- 네이버만 해당한다(다른 몰은 취소 정보를 받을 곳이 없다). 쇼핑몰의 취소**요청**은 아직 반영하지 않는다.

**엑셀폼 = 사용자 정의 쇼핑몰(2026-12-08 사용자).** 엑셀은 우리가 API로 지원하지 않는 몰의 주문을 사용자가 **한 번 손봐서** 올리는 입구다. 몰마다 다른 칸 이름은 엑셀폼(제목 → 주문 필드 매칭)이 흡수하고, 칸 안의 값은 우리 형식으로 적는다.

- 폼 이름이 쇼핑몰명이고, 쇼핑몰 코드(`XL_…`)는 생성 때 서버가 부여하며 바뀌지 않는다. 기본 양식은 전 워크스페이스 공통 `XL_DEFAULT`(`기본양식`). 주문의 `mallCode`는 `MallCode = ShoppingMalls | ExcelMallCode`다.
- **몰 표시명은 서버가 `mallName`으로 채운다**(`resolveMallName`) — 화면이 `getShoppingMallName(order.mallCode)`로 찾으면 엑셀폼 몰 이름이 빈다. 폼 이름을 고치면 기존 주문의 몰 이름도 바뀐다. 표시는 `<폼이름> (엑셀)`.
- 폼 이름 금지: `기본양식`, 워크스페이스 내 중복, **쇼핑몰계정이 등록된 고정 몰의 이름**(수집 경로가 있는 몰은 엑셀 경로와 섞지 않는다). 생성·이름 변경 때만 검사한다 — 폼을 먼저 만들고 나중에 같은 몰 계정을 등록하는 것은 막지 않는다.
- 폼은 삭제하지 않는다(사용안함으로만 끈다). 지우면 그 폼으로 올린 주문의 몰 이름이 사라진다.
- 엑셀 주문의 쇼핑몰ID(`mallId`)는 업로드한 사용자의 이메일, 상태는 신규주문, 계정은 없음(몰 호출 없이 우리 상태만).

방향이 달라도 다루는 문제는 같다 — **몰마다 형식이 다르고, 겹치기도 하고 갈리기도 한다.** 그래서 공통 원칙도 같다.

### 공통 정보는 모으고, 몰 고유값만 분리한다

**공통되는 정보는 최대한 오리진 데이터에 모으고, 몰 고유값만 따로 뺀다.**

상품 영역에서는 이것이 오리진 상품(`Product`) / 쇼핑몰정보설정(`ShoppingSetting`)의 분리로 구체화돼 있다. 전송 시점에 둘이 결합해 하나의 상품 데이터가 되고, 각 몰이 요구하는 key에 value를 채워 보낸다.

주문·클레임처럼 가져오는 영역도 같은 사고를 따른다 — 몰별 응답 형식의 차이는 우리 도메인 타입 하나로 수렴시키고, 몰 고유 정보만 별도로 보관한다. **새 영역을 설계할 때 이 원칙을 먼저 적용하고, 그다음 그 영역 고유의 문제를 다룬다.**

### 이름이 다른 것은 고유값이 아니다

**의미가 같은데 몰마다 부르는 이름만 다른 값은 필드를 늘리지 않는다.** 프론트는 의미 단위로 하나만 갖고, 몰별 key 매핑과 payload 조립은 백엔드가 흡수한다.

- 예: 카카오의 `giftBrandId`는 다른 몰의 브랜드와 같은 값이다. 프론트는 `Product.brand` 하나만 가지면 되고, 카카오 전송 시 그 값을 `giftBrandId` 키에 담는 일은 백엔드가 한다.
- **주의:** 아래 "필드를 어느 엔티티에 둘 것인가" 기준(상품마다 다른가 / 설정 단위로 고정인가)만으로는 이 경우를 못 거른다. 브랜드는 상품마다 다른 값이라 그 기준을 그대로 적용하면 `brand`와 `giftBrandId`를 **둘 다** `Product`에 넣는 결론이 나온다. **먼저 "이미 있는 필드와 같은 의미인가"를 묻고, 그다음에 배치를 판단한다.**

### 검증 책임은 외부 쇼핑몰에 있다 (내보내기 방향)

전송값의 최종 판정은 각 외부몰이 한다. 프론트가 몰별 규칙을 미리 재현해 전송을 막지 않는다. 실패하면 연동 상품 목록에서 사유를 보고 → 수정 → 재전송하는 흐름으로 처리한다.

**단, 입력 단계의 필수 여부는 몰들 중 가장 엄격한 쪽을 따른다.** A몰에서 필수이고 B몰에서 선택인 값이면 이 프로젝트에서는 **필수**다. 사용자가 어느 몰로 보내든 전송이 막히지 않게 하기 위해서다.

- 이 둘은 층이 다르다 — **필수 규칙은 입력 폼(Zod 스키마)의 문제**이고, **검증 책임은 전송 결과의 문제**다. 프론트가 필수로 받아둔다고 해서 전송 성공이 보장되지는 않으며, 그 판정은 여전히 외부몰 몫이다.
- **감수하는 비용:** B몰에만 파는 사용자도 A몰 때문에 그 값을 채워야 한다. 몰이 늘어 새 필수 필드가 생기면 기존 상품들이 그 값을 갖고 있지 않은 상태가 되므로, 몰 추가 라운드에서 기존 데이터 처리 방침을 함께 정해야 한다.

관련: [`docs/solutions/architecture-patterns/product-vs-shoppingsetting-compliance-field-boundary.md`](../../docs/solutions/architecture-patterns/product-vs-shoppingsetting-compliance-field-boundary.md) — 필드를 어느 엔티티에 둘지의 하위 판단 기준

### 값을 요구하는 주체가 사용자면 위 규칙이 적용되지 않는다 — `skuCode`

위 "가장 엄격한 몰을 따른다"는 **외부몰이 요구하는 값**에 대한 규칙이다. 어느 몰도 요구하지 않고 **사용자가 자기 업무를 위해 관리하는 값**은 여기에 해당하지 않는다.

`OptionCombination.skuCode`가 그런 필드다.

- **선택값이다.** SKU를 관리하는 사용자와 관리하지 않는 사용자가 함께 존재하므로 필수로 둘 수 없다.
- **중복 검증을 하지 않는다.** 중복 판정은 프로그램이 아니라 사용자가 직접 한다.
- **연동 대상 판정과 무관하다.** 값이 비어 있어도 외부몰 연동에서 제외되지 않는다 — 연동 가능 여부는 사용자가 정하고 결과는 외부몰 응답이 판정한다.

**Why:** 코드만 보면 "필수도 아니고 유니크 검증도 없다"가 **빠뜨린 것**으로 읽힌다. 2026-08-21 실제로 그렇게 읽고 필수·유니크·중복 검증 추가를 제안했다가 전부 기각됐다. 빠진 게 아니라 그렇게 설계된 것이다.

**판별 질문:** 이 값을 요구하는 주체가 외부몰인가, 사용자 자신인가. 후자면 필수 여부와 검증 강도는 **사용자의 업무 방식**을 따르지, 몰 규칙을 따르지 않는다.

**같은 판별로 선택값이 되는 것 — 옵션 수량.** `OptionCombination.quantity`도 어느 몰이 요구하는 값이 아니라 사용자가 재고를 관리하는 방식에 딸린 값이다. 2026-09-04 상품 폼의 필수 필드를 정비하면서 "옵션 필드에 검증이 하나도 없는 것은 누락 아닌가"를 물었고 **선택값이 맞다**고 확인받았다. 옵션 조합의 `quantity`·`optionPrice`·`skuCode` 어느 것도 필수가 아니며, 이 역시 빠뜨린 게 아니라 그렇게 설계된 것이다.

**예외 — `Product.customerCode`(고객사 상품코드)는 중복을 막는다.** 이것도 사용자가 관리하는 선택값이지만, 사용자가 **명시적으로 차단을 요구했다**(2026-09-13: *"고객사 상품코드(customerCode) 가 중복되는 경우에는 중복을 막아야 하는데"*). 위 판별 질문의 결론 "사용자의 업무 방식을 따른다"가 여기서는 "막는다"로 나온 것이지 규칙이 뒤집힌 게 아니다. 상품 자체의 중복 등록은 여전히 막지 않는다.

- 범위는 워크스페이스(`ownerId`), 비교는 앞뒤 공백·대소문자 무시, 빈 값은 비교하지 않는다. 저장은 공백만 지운 원래 표기다.
- **정규화 전에 입력 모양을 거부한다**(`findCustomerCodeInputProblem`). 정규화는 문자열·숫자가 아닌 값을 "코드 없음"으로 바꾸므로, 이 검사가 없으면 엑셀 `TRUE` 셀은 코드 없이 저장되고 PATCH의 `customerCode: true`는 기존 코드를 지운다. 길이 상한은 `CUSTOMER_CODE_MAX_LENGTH`(100) 하나를 쓰기 스키마·확인 API·엑셀 미리보기가 공유한다.
- 규칙은 앱(`src/features/products/util/customerCode.ts`, 확인 API, 쓰기 route 세 곳)과 DB 부분 유니크 식 인덱스 `products_owner_customer_code_unique` 양쪽에 있다. 둘의 비교 기준이 어긋나지 않게 함께 고친다.
- 연동상품 `productSnapshot.customerCode`는 검사하지 않는다 — 스냅샷은 오리지널과 별개이고 같은 상품을 여러 번 전송할 수 있다.

설계 근거: `docs/superpowers/specs/2026-09-16-product-customer-code-unique-design.md`

관련: `docs/superpowers/specs/2026-08-22-product-option-id-field-reduction.md`

## 프로젝트 규모 전제 — 포트폴리오 규모, 무료 인프라

이 프로젝트의 목표는 **포트폴리오 규모**이며 실제 운영은 고려하지 않는다(2026-09-13 사용자 확정). 인프라는 전부 무료 요금제다 — Vercel Hobby, Cloudflare R2, Neon.

- **긴 작업·대량 처리는 백그라운드 작업이나 큐로 풀지 않는다.** 대신 **처리 한도를 제품 정책으로 둔다.** 예: 엑셀 대량등록 1회 최대 50건(`PRODUCT_BULK_MAX_ROWS`).
- "실제 운영이라면 이렇게 해야 한다"는 이유만으로 유료 인프라·외부 큐를 설계 전제로 삼지 않는다. 필요해 보이면 포기한 것과 전환 조건을 `docs/solutions/architecture-patterns/`에 기록한다.
- 한도를 둔 처리는 나중에 실행 위치를 바꿀 수 있게 경계를 둔다(예: 행 목록 → 행별 결과를 돌려주는 순수 함수).

**Why:** 엑셀 이미지 R2 가져오기 설계에서 "저장하는 동안 다른 작업을 못 한다"를 제대로 풀려면 백그라운드 작업이 필요했다. 원인은 요금제가 아니라 서버리스 구조였고(유료 요금제에도 계속 도는 작업자는 없다), 규모 가정을 명시하고 그 안에서 설계하는 쪽으로 결론 났다.

### 규모 판단으로 하지 않기로 한 것 — 빠뜨린 게 아니다

코드만 보면 누락으로 읽히지만 알고 감수한 것들이다. 다시 제안하지 않는다(2026-09-27 사용자 결정).

- **쇼핑몰계정 `password`·`apiKey` 평문 저장.** 둘 다 도메인상 필요한 값이다 — `password`는 지금 읽는 곳이 없어도 받는다(운영 중인 솔루션을 벤치마킹했고, 외부몰이 계정정보를 확인하기도 한다). 제거를 제안하지 않는다. 암호화(AES-GCM + 기존 행 이전)는 규모 판단으로 하지 않았다. 회원 비밀번호는 scrypt 해시(`src/db/password.ts`)라 별개다 — 확인만 하면 되는 값은 해시, 외부몰에 원래 값을 보내야 하는 값은 암호화 대상이다. **2026-12-17 재논의 후에도 유지(사용자 결정).** 사용자가 "password는 개인정보 아닌가"로 다시 열어 AES-256-GCM 봉인을 구현까지 했으나, 운영으로 발전하지 않는 개인 프로젝트라 과하다고 보고 배포 전에 되돌렸다 — 막는 위험(DB 유출)이 레이트리밋과 같은 종류이고, 남는 부담은 로컬·Vercel 3환경의 키 동기화와 키 분실 시 전 계정 재입력이다. 운영으로 바뀌면 설계·계획 문서(로컬 `docs/superpowers/specs/2026-12-17-shopping-account-secret-encryption-design.md`, 같은 이름의 plans)를 그대로 쓸 수 있다.
- **연동 전송의 쓰기 순서(외부 전송 → 연동 행 INSERT).** INSERT만 실패하면 외부몰에만 상품이 남는다. 대안은 `pending` 선기록인데 상태값이 늘어 필터·표시·홈 통계·재전송까지 번지고, 전송 성공 직후 INSERT만 실패하는 경우는 이 규모에서 드물다.
- **쇼핑몰계정 삭제 시 딸린 정보설정을 막거나 정리하지 않는다.** 삭제된 계정의 설정은 목록·전송 선택지에 그대로 보이지만 주소록·전송이 "쇼핑몰 계정을 찾을 수 없습니다"로 실패하고, `mallAccountId`가 불변이라 다른 계정으로 되살릴 수 없다. 삭제 차단·경고·함께 삭제를 검토하고 유지로 결정했다. 설정이 계정의 `mallId` 사본을 갖는 것도 계정 삭제 뒤 표시값을 잃지 않기 위해서다(`syncSettingMallId.ts`).
- **레이트리밋 없음(2026-10-22 사용자 결정).** 로그인·가입(`check-email` 포함)·R2 업로드(`products/image`, `image/import`)에 횟수 제한이 없다. 이 규모에서는 과한 스펙이다 — 막으려는 공격(로그인 무차별 대입·가입 남용)이 들어올 운영 환경이 아닌데, 구현하려면 저장소 테이블·공용 함수·route 4~5곳 연결이 들고 마감 국면에 범위만 넓힌다. 남는 현실적 위험은 공개 가입 계정이 R2 무료 한도를 넘기는 것 하나이고, 이는 코드가 아니라 Cloudflare 계정의 결제수단·사용량 알림으로 대응한다.
- **CI(GitHub Actions) 없음(2026-10-26 사용자 결정).** 작업량은 작지만 얻는 게 없다 — 1인 개발이라 검사 누락을 막을 협업 지점이 없고, 타입·린트는 Vercel 배포 빌드(`next build` 기본 동작)가 이미 막는다. 자동화되지 않은 것은 테스트 하나이며, 병합 전 `npm run test` 실행으로 대신한다.
- **주문수집 백그라운드 처리 없음(2026-12-10 사용자 결정).** 수집은 요청 하나가 선택한 계정을 직렬로 끝까지 처리하고(`runCollection`, `maxDuration` 60초), 화면은 응답을 받아야 결과를 안다. 앱 안 이동은 수집도 "수집중" 표시도 유지된다(`QueryClient`가 레이아웃에 있다). 새로고침·탭 닫기는 브라우저 요청만 끊고 서버는 대개 끝까지 돈다 — 사라지는 것은 "수집중" 표시(mutation 캐시)와 결과 알림이다. 데이터는 틀리지 않는다: 저장된 주문은 남고, 그 사이 다시 수집해도 쇼핑몰주문번호 유니크 인덱스가 건너뛰며, 중간에 끊긴 수집은 재수집으로 채워진다. 계정당 1초 안팎이라 이 틈도 짧다. 반면 고치려면 수집 상태를 DB에 두는 마이그레이션, `after()`로 응답 분리, 화면 주기 조회, 멈춘 수집 정리, 알림 경로 변경이 든다 — 드문 표시 문제에 비해 범위가 넓다. 병렬 수집도 같은 이유로 하지 않는다.
  - **다시 검토할 조건:** 계정 수나 수집 건수가 늘어 한 번의 수집이 60초에 가까워질 때. 최악의 경우는 이미 상한을 넘는다(네이버 계정 하나 = 최대 10페이지 × 응답 대기 10초) — 지금은 계정당 5건 이하라 드러나지 않을 뿐이다.
  - **그때의 방안:** `order_collections`에 `COLLECTING`과 시작 시각을 기록 → 바로 응답하고 `after()`에서 수집 → 화면이 주기 조회로 계정별 완료를 반영 → 시작 후 일정 시간이 지난 `COLLECTING`은 중단으로 처리. 무료 요금제에서 되지만 60초 상한은 남으므로 동시 실행 수 상한(예: 3)을 함께 검토한다. 큐·워커 서비스는 규모 전제상 쓰지 않는다.

## 유저 계층 구조

### 핵심 원칙

가입으로 생성된 계정만 `super_admin`이며, 사용자 관리에서 등록된 계정은 슈퍼계정에 종속된다.

### 타입 구조

- `AccountUser.ownerId: string` (세션·JWT 타입도 `string`)
  - 슈퍼계정(`super_admin`)은 가입 시 `ownerId`에 **자기 자신의 `id`를 동일하게 저장** (`ownerId === id`). 과거 `null`이던 계정도 실 DB에서 마이그레이션됐다
  - 종속 유저는 `ownerId`에 슈퍼계정의 `id`를 저장
  - nullable로 남은 곳은 DB 컬럼 `users.owner_id`와 그 행을 그대로 읽는 `SessionUserRow.ownerId`뿐이다. 서버는 `resolveApiSession`(`src/shared/utils/apiAuth.ts`)에서 `ownerId ?? id`로 한 번 채워 넘긴다
- `SubUserGrade = Exclude<UserGrade, 'super_admin'>` — 사용자 등록 폼에서는 `super_admin` 옵션 없음
- `CreateUserBody.grade: SubUserGrade` — 타입 레벨에서 `super_admin` 부여 불가

### 동작 규칙

- 사용자 관리는 로그인 계정의 워크스페이스(`ownerId`)에 속한 유저만 다룬다 (슈퍼계정 자신도 `ownerId === id`라 포함된다)
- **등급 정책의 정본은 `src/shared/utils/permission.ts`의 `PERMISSIONS` 표다.** UI(`usePermission`)와 API(`requirePermission`)가 이 표 하나를 읽는다. 등급 문자열을 화면이나 route에서 직접 비교하지 않는다. 표에 없는 동작은 로그인한 모든 등급에 허용된다. 단, 새 사용자 상태를 정하는 `resolveNewUserStatus`의 `=== 'super_admin'` 비교는 권한 판정이 아니라 상태 규칙이라 예외다.
  - 원칙: **설정**(쇼핑몰계정·정보설정) 쓰기는 super_admin·admin, **일상 업무**(상품·연동상품)는 전 등급, 조회는 전 등급
  - 사용자관리: 등록 super_admin·admin / 승인·삭제 super_admin / 목록 조회 전 등급
- **사용자 승인 흐름:** admin이 등록한 사용자는 `pending`, super_admin이 등록하면 `active`다. 상태는 서버가 등록자 등급으로 정한다(`resolveNewUserStatus`) — 클라이언트가 보낸 `status`는 받지 않는다. super_admin이 목록에서 승인하면 `active`가 되고, `pending` 계정은 로그인할 수 없다. 거절은 별도 상태 없이 삭제로 한다.
  - **Why:** 2026-05-30 스펙이 승인 흐름을 정했지만 승인 주체·화면·API가 빠져 있었고, 2026-07-15 API 가드가 사용자관리를 super_admin 전용으로 막아 UI(admin 등록 버튼)와 반대로 어긋났다. 2026-09-23에 정책표를 한 곳으로 모으며 완성했다. 설계: `docs/superpowers/specs/2026-09-23-grade-permission-policy-design.md`
- `super_admin`은 가입(회원가입) 플로우에서만 생성됨
- `workspaceOwnerIdAtom`은 `ownerIdAtom`을 그대로 읽는다(클라이언트 fallback 없음). 로그아웃 상태에서는 `''`라 React Query `enabled: !!workspaceOwnerId` 게이팅에 그대로 쓴다. 과거 `null` 데이터 대비 fallback은 서버의 `resolveApiSession`에만 있다.

### 확장 적용 방침

매입처, 매출처 등 향후 추가되는 등록 엔티티도 동일한 `ownerId` 종속 패턴을 따른다. 새 도메인 설계 시 `ownerId` 필드로 슈퍼계정 종속 처리하고, 목록 조회 API는 반드시 로그인 계정의 `id`로 필터링한다.

## API·타입은 엔드포인트가 속한 도메인에 둔다

`api/` 함수, `useGetX` 훅, 응답 타입은 **그 API가 다루는 리소스의 도메인**에 배치한다. 그것을 소비하는 화면의 도메인이 아니다.

판정 기준은 **엔드포인트 경로**다. `/api/shopping/settings/active` 는 `shoppingSetting` 도메인이므로, 그 화면이 `mallRegistration`이든 `mallLinkedProduct`든 관계없이 `shoppingSetting/api/`에 둔다.

- **Why:** `getActiveShoppingSettings`의 api·훅·타입을 처음 소비한 `mallRegistration`에 뒀더니, 두 번째 소비처인 `mallLinkedProduct` 필터가 형제 도메인 `mallRegistration`을 import하는 역방향 의존이 생겼다(2026-08-06 정리).
- **징후:** "이 훅을 두 번째 화면에서도 쓰게 됐다"면 배치를 의심할 시점이다. 첫 소비처가 정본 위치라는 보장은 없다.
- 두 도메인에서 같은 리소스를 요청하는데 응답 형태만 다르면, 타입을 복제하지 말고 리소스 도메인의 타입 파일에 **둘 다** 둔다 (예: `shoppingSetting.types.ts`의 `AvailableMallAccount`와 `ActiveShoppingSettingOption`은 나란히 있어야 관계가 드러난다).

### 요청/응답 타입은 구조가 같아도 함부로 합치지 않는다 — 단, 같은 호출 경로면 반드시 하나여야 한다

- **합쳐야 하는 경우:** 같은 API 호출 경로를 지나는 타입. `MallRegistrationRequestItem`과 `MallLinkedProductRequestItem`은 필드가 같은 채로 한쪽은 호출부, 한쪽은 api 함수 시그니처에 쓰이고 있었다. 구조가 같아 타입 체커가 통과시킬 뿐, 한쪽만 바뀌면 조용히 깨진다. 이런 건 즉시 하나로 합친다.
- **합치면 안 되는 경우:** 구조만 같고 의미가 다르며 독립적으로 변할 수 있는 것. `CreateMallLinkedProductsResult`와 `ResendMallLinkedProductsResult`가 그 예로, 분리 유지가 맞다 — 이런 판단은 **타입 주석에 근거를 남긴다.**

## 오리지널 데이터와 쇼핑몰 연동 데이터

`/products/create`로 만든 **오리지널 상품**(`Product`), `/shopping/settings`로 만든 **오리지널 쇼핑몰정보설정**(`ShoppingSetting`), 그리고 `/shopping/register` 전송으로 만들어지는 **쇼핑몰 연동 데이터**(`MallLinkedProduct`)는 서로 별개의 데이터다.

- 연동 데이터는 생성 시점의 상품·설정 값을 **스냅샷으로 복사해 보유**한다 (`productSnapshot`, `settingSnapshot`).
- **오리지널을 수정해도 연동 데이터는 바뀌지 않는다.** 연동 데이터의 수정은 각 연동 건을 직접 고쳐서 해당 몰로 전송하는 방식이다.
- **오리지널을 삭제해도 연동 데이터는 삭제되지 않는다.** 수정이 전파되지 않는 것과 같은 이유다 — `sourceProductId`·`sourceShoppingSettingId`는 값을 동기화하는 참조가 아니라 **출처 표시(추적용)**일 뿐이다. 오리지널이 사라져 추적 링크가 끊기는 것은 버그가 아니라 **설계상 정상 동작**이며, 연동 데이터는 스냅샷을 갖고 있어 그대로 조회·수정·재전송할 수 있다.
  - 따라서 연동 데이터가 있다고 해서 삭제를 **차단하지 않는다.** 대신 삭제 확인 창에 연동 건수와 "연동 상품은 유지된다"는 안내를 띄워 사용자가 결과를 알고 진행하게 한다 (`ShoppingSettingActionSection`의 `handleDelete`, 건수는 `POST /api/shopping/settings/linked-count`).
  - 현재 이 규칙이 실제로 적용되는 대상은 **쇼핑몰 정보설정 삭제뿐**이다. 상품 삭제 기능은 존재하지 않는다.
- **연동 데이터 1건 = 외부 쇼핑몰 상품 1개** (외부몰이 부여한 `externalProductId` 1개).
- 같은 상품을 같은 몰로 **여러 번 전송할 수 있고**, 그때마다 별도 연동 데이터가 생성된다. 외부몰이 중복이라 판단하면 실패 응답을 준다.
- 스냅샷은 반드시 **깊은 복사**(`structuredClone`)로 만든다. 얕은 복사는 중첩 객체가 오리지널과 공유되어 위 원칙이 깨진다.
- `MallLinkedProduct`는 **불변 식별 정보**(`sourceProductId`, `mallCode`, `mallAccountId`, `mallId`)와 **가변 필드**(`sourceShoppingSettingId`, 스냅샷)를 분리해 둔다. 수정 기능이 이 가변 필드만 건드리고 나머지 원본 추적 정보는 못 건드리게 하기 위해서다. `sourceShoppingSettingId`가 불변이 아닌 이유는 아래 "연동 데이터에서 수정할 수 없는 것" 절 참고.
- 시각 필드는 셋으로 나뉜다 — `createdAt`(최초 생성) / `lastSentAt`(최종 전송, 화면의 '최종연동일시') / `updatedAt`(마지막 수정). 하나로 합치면 "수정만 하고 전송은 나중에" 하는 순간 의미가 갈라져 깨진다.

설계 근거: `docs/superpowers/specs/2026-08-01-mall-linked-product-list-design.md`

### 연동 데이터의 저장과 재전송

연동 데이터를 고치는 것과 그것을 외부몰로 보내는 것은 **별개 액션**이다.

- **저장** — 스냅샷(`productSnapshot`·`settingSnapshot`)만 교체하고 `updatedAt`·`updatedByEmail`을 갱신한다. `status`·`lastSentAt`·`externalProductId`는 건드리지 않는다.
- **재전송** — 현재 스냅샷을 외부몰로 보내고 `status`·`lastSentAt`을 갱신한다. 스냅샷과 `updatedAt`은 건드리지 않는다.

`externalProductId`의 유무가 **"외부몰에 이 상품이 존재하는가"의 단일 판정 기준**이다.

- 값이 있으면 그 전송은 신규 등록이 아니라 **기존 외부몰 상품의 수정**이다. 코드를 유지하고, 중복 판정을 하지 않는다.
- 값이 없으면 신규 등록이므로 중복 판정(같은 상품 × 같은 몰에 성공 이력이 있으면 중복)을 적용한다.
- **재전송이 실패해도 이 값은 지우지 않는다.** 외부몰 상품은 이전 값으로 살아있기 때문이다. 이때 `status`는 `failed`가 되는데, `status`는 "외부몰에 상품이 있는가"가 아니라 **"마지막 전송이 성공했는가"**를 뜻하기 때문이다.

설계 근거: `docs/superpowers/specs/2026-08-03-mall-linked-product-edit-resend-design.md`

**전송 이력(2026-09-22).** 전송·재전송 1회마다 `mall_linked_product_histories`에 1행이 쌓인다(`action` register/update, `source` simulator/random). 연동 건의 `status`·`errorMessage`는 덮어써지므로 회차별 결과는 여기에만 남는다. 이력 INSERT만 실패하면 연동 건은 외부몰 결과를 따른다 — 외부몰에 이미 반영된 결과를 부수 기록 실패로 "실패"라 적으면 사실과 어긋난다.

**네이버는 시뮬레이터로 실제 전송한다.** 어댑터(`toNaverProductRequest`)는 값을 고치지 않는다 — 상품명 길이·빈 필수값을 그대로 보내 외부몰이 거절하게 둔다. 네이버 외 몰은 랜덤 판정(`judgeRandomSend`)이다.

### 연동 데이터에서 수정할 수 없는 것 — 쇼핑몰과 쇼핑몰계정

이미 연동된 데이터의 **쇼핑몰(`mallCode`)과 쇼핑몰계정(`mallAccountId`·`mallId`)은 수정 대상이 아니다.** 연동 1건 = **특정 계정으로** 등록된 외부몰 상품 1개이므로, 계정이 바뀌면 그건 같은 상품의 수정이 아니라 **다른 상품**이다. 수정 화면에서 고칠 수 있는 것은 상품 값과 설정 값뿐이다.

**쇼핑몰계정 자신의 `mallCode`도 생성 후 바꿀 수 없다**(`UpdateShoppingAccountBody`에 없고, 수정 폼 Select는 비활성). 설정·연동 건이 계정의 몰을 복사해 갖고 있어, 계정 몰만 바뀌면 주소록(계정의 몰)과 전송(설정·연동 건의 몰)이 서로 다른 몰을 향한다. 몰을 바꾸려면 새 계정을 등록한다(2026-09-27 사용자 결정).

이 규칙은 문서만으로 지켜지지 않는다. 집행 지점이 두 곳이다 — 하나는 스키마(불변 필드가 top-level 컬럼이고 스냅샷에는 사본을 두지 않는다), 하나는 수정 route(`UPDATE`의 `SET`에 불변 3컬럼이 없어 무엇을 보내도 바뀌지 않는다).

| 위치 | 역할 |
|------|------|
| `mall_linked_products` 컬럼 | `mall_code`·`mall_account_id`·`mall_id`가 top-level 컬럼이다. 스냅샷(`setting_snapshot`)에는 이 셋과 `id`·`ownerId`를 저장하지 않는다(`splitSettingSnapshot`) |
| 수정 route (`PATCH /api/shopping/linked-products/[id]`, `/bulk`) | `UPDATE`의 `SET`을 순수 함수 `buildSnapshotUpdate`·`buildBulkUpdate`(`features/mallLinkedProduct/util/linkedProductWrite.ts`)가 만들고, 그 반환 타입에 불변 3컬럼이 없다. 무엇을 보내도 바뀌지 않는다 — **최종 방어선**(`linkedProductWrite.test.ts`가 지킨다) |

**왜 수정에만 이 장치가 필요한가 — 생성과 책임 분담이 다르다.** 생성(`sendNewLinkedProducts`)은 클라이언트가 `{ productId, mallCode, shoppingSettingId }`만 보내고 **서버가 원본에서 읽어 스냅샷을 복사**하므로 어긋날 여지가 없다. 반면 수정은 **클라이언트가 완성된 스냅샷을 보내고 서버가 불변 필드를 지켜내는** 방식이라, 지켜내는 범위가 곧 이 규칙의 실효 범위다.

방어는 불변 필드를 **UPDATE에 넣지 않는 것**으로 끝난다. 클라이언트 `buildSnapshots`에 있는 "원본으로 되돌리기"는 `ShoppingSetting` 타입을 채우는 표시용이지 방어가 아니다 — 여기를 고쳐 규칙을 지키려 하지 않는다.

**`sourceShoppingSettingId`는 불변이 아니다.** 일괄수정에서 같은 계정의 다른 설정으로 바뀐다. 불변은 쇼핑몰·쇼핑몰계정(`mallCode`·`mallAccountId`·`mallId`) 셋뿐이다.

**목록 필터는 전부 컬럼을 읽는다.** 쇼핑몰·계정은 top-level 컬럼이고, 상품명·판매상태는 `product_snapshot`에서 뽑은 생성 컬럼(`product_name`·`product_state`)이다. 새 필터를 붙일 때 스냅샷 안의 값이 필요하면 생성 컬럼을 추가한다 — 사본 컬럼을 앱에서 채우지 않는다.

재전송(`resendLinkedProducts`)도 클라이언트 payload가 아니라 연동 건 자신의 컬럼(`mallCode`·`mallAccountId`)만 읽어 외부몰을 호출한다 — 재전송이 다른 계정을 향할 경로가 없다.

**주의 — 설정 폼 섹션 3개는 세 화면이 공유한다.** `ShoppingSettingBasicInfoSection`·`ShoppingSettingAddressSection`·`ShoppingSettingMallInfoSection`을 설정 등록/수정 화면(`ShoppingSettingForm` 경유)과 연동상품 수정 화면(래퍼 없이 직접 나열)이 함께 쓴다. 설정 화면 사정으로 이 섹션에 쇼핑몰계정 Select를 붙이면 **연동상품 수정 화면에도 그대로 딸려 들어간다.** 컴포넌트를 공유하면 의도하지 않은 화면까지 따라오는 전례는 [`ui-conventions.md`](ui-conventions.md)의 "검색 필터는 화면이 소유한다" 절 참고.

설계 근거: `docs/superpowers/specs/2026-09-22-mall-linked-product-db-migration-design.md`

## 몰(mallCode)별 고유 필드 컴포넌트 분리 기준

`ShoppingSettingMallInfoSection.tsx`는 현재 네이버·카카오 2개 몰의 필드 컴포넌트(`NaverMallSettingsFields`, `KakaoMallSettingsFields`)를 파일 내부에 함께 정의한다(공식 Open API 문서 근거가 확인된 몰만 우선 구현했고, 나머지 몰은 근거 확보 시 추가 예정). 몰 고유 필드 컴포넌트가 3개 이상으로 늘어나면 Excel 전략 패턴(`src/components/excel/strategies/`, `.claude/rules/excel.md` 참고)과 동일하게 `ui/components/form/mallFields/` 디렉토리로 분리하고, `ShoppingSettingMallInfoSection`은 `mallCode`에 맞는 컴포넌트를 선택하는 역할만 담당하도록 얇게 유지한다.

### 새 몰에 고유 속성 추가 시 체크리스트

`ShoppingSetting`의 `mallCode` discriminated union은 세 번째 arm(`Exclude<ShoppingMalls, 'NSST' | 'KAKAOS'>; mallSettings?: never`)이 나머지 몰 전체를 흡수하는 캐치올이라, 새 몰의 `Exclude`에 추가하는 걸 빠뜨려도 **컴파일 에러가 나지 않는다.** 새 몰(예: `COUP`)에 고유 속성을 추가할 때는 아래 7곳을 함께 수정해야 한다:

1. `shoppingSetting.types.ts` — `CoupangSettingAttributes` 인터페이스 추가
2. `shoppingSetting.types.ts` — `ShoppingSetting`에 새 union arm 추가 + 캐치올 `Exclude<...>`에 새 mallCode 추가
3. `shoppingSetting.types.ts` — `ShoppingSettingFormValues.mallSettings`의 `Partial<...>` 인터섹션에 새 속성 추가
4. `mallSettingKeys.constant.ts` — `COUPANG_SETTING_FIELD_TYPES`(필드별 string/boolean)와 거기서 파생하는 `COUPANG_SETTING_KEYS` 추가
5. `buildMallSettingsPayload.ts` — 오버로드 시그니처 + `if (mallCode === 'COUP')` 분기 추가
6. `ShoppingSettingMallInfoSection.tsx`(또는 분리된 `mallFields/`) — 조건 분기 + Fields 컴포넌트 추가
7. `sanitizeMallSettings.ts`(서버 쓰기 경로) — 첫 줄의 몰 코드 허용 조건과 `fieldTypes` 선택 분기에 새 몰 추가. **빠뜨리면 그 몰의 고유 설정이 저장 시 조용히 `null`로 버려진다**(화면·타입 어디서도 오류가 나지 않는다)

캐치올 arm 때문에 타입 체커가 강제하지 않으므로, 이 체크리스트를 수동으로 따라야 한다.

### 몰 3개 이상 시 `MallAttributesMap` 파생 구조 전환 검토

몰이 3개 이상으로 늘어나면, 위 체크리스트의 하드코딩 방식(union arm과 `Exclude`에 몰 코드를 따로 나열) 대신 단일 소스(`MallAttributesMap`)에서 파생하는 구조로 전환을 검토한다.

```ts
export interface MallAttributesMap {
  NSST: NaverSettingAttributes;
  KAKAOS: KakaoSettingAttributes;
  // COUP: CoupangSettingAttributes;  ← 몰 추가 시 한 줄만
}

type MallSpecificSetting = {
  [K in keyof MallAttributesMap]: ShoppingSettingBase & { mallCode: K; mallSettings?: MallAttributesMap[K] };
}[keyof MallAttributesMap];

type GenericMallSetting = ShoppingSettingBase & {
  mallCode: Exclude<ShoppingMalls, keyof MallAttributesMap>;
  mallSettings?: never;
};

export type ShoppingSetting = MallSpecificSetting | GenericMallSetting;
```

`mallSettingKeys.constant.ts`의 `*_SETTING_FIELD_TYPES`, `mallFields/`의 Fields 컴포넌트 레지스트리도 같은 방식(`{ [K in keyof MallAttributesMap]: ... }`)으로 맞춘다 — 이 형태는 몰 하나를 통째로 빠뜨리면 **컴파일 에러가 나므로**, 현재의 "사람이 체크리스트를 기억해야 하는" 위험을 줄여준다.

**도입 시점을 미루는 이유:** 타입 복잡도 자체는 크리티컬한 반대 근거가 아니다(파생 로직은 `shoppingSetting.types.ts` 한 곳에 국한되고, 소비하는 쪽은 지금과 동일한 평범한 discriminated union으로 보인다). 진짜 이유는 YAGNI — 몰 2개(n=2)만으로 일반화된 모양을 확정하면 3번째 몰의 실제 속성 구조가 다를 경우(필드 타입이 다르거나 중첩 구조가 필요한 경우 등) 추측에 기반한 설계라 다시 손봐야 할 수 있다. 3번째 몰의 실제 데이터를 본 뒤 전환하는 게 더 안전하다.

## Documented Solutions

`docs/solutions/` — 과거 버그·베스트 프랙티스 문서 모음. 카테고리별(`logic-errors/`, `ui-bugs/` 등) 디렉토리로 정리되며 YAML frontmatter(`module`, `tags`, `problem_type`)로 검색 가능. 관련 기능 구현 또는 디버깅 시 참고.

### 작업 완료 후 solutions 기록 제안 규칙

작업이 완료된 후, 해당 내용이 `docs/solutions/`에 기록할 만한지 판단하여 사용자에게 먼저 제안한다. 사용자가 확인 후 기록 여부를 결정한다.

- **타이밍:** 작업 완료(git pull 또는 사용자의 마무리 신호) 직후 Claude가 먼저 제안한다. 사용자가 먼저 물어볼 때까지 기다리지 않는다.
- **판단 기준:** "이 내용이 코드만으로는 알기 어려운 맥락을 담고 있는가?" — 버그 수정·기능 추가·설계 결정 등에서 해당하면 제안, 단순 작업이면 생략.
- **제안 형식:** 문서화 가치 있는 항목을 목록으로 제시하고 기록 여부를 묻는다.
