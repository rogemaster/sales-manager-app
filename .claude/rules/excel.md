## Excel 처리 구조 가이드

엑셀 양식 다운로드 → 업로드 → 미리보기 → 저장 흐름을 여러 화면에서 재사용하기 위한 기준이다. 구현 코드는 옮겨 적지 않는다 — 아래 `파일:심볼`을 열어 본다.

---

## 구성 요소

| 역할 | 위치 |
|------|------|
| 상태 | `src/components/excel/store/excelData.store.ts` — `excelDataAtom`(atomWithReset), `setExcelDataAtom`, `useExcelData`, `useResetExcelData` |
| 타입 | `src/types/excel.type.ts` — `ExcelTemplateInfo`, `ExcelRowWithErrors`, `ValidationError`, `UploadResult`, `ExcelSaveFn`/`ExcelSaveResult` |
| 업로드 | `ExcelUploader` → `ExcelUploaderContent`(파일 입력, `processExcelUpload` 호출, `setExcelDataAtom`) |
| 다운로드 | `ExcelDownloader` → `ExcelTemplateButton`(`excelDownload`), `ExcelTemplateInfo` |
| 미리보기·저장 | `ExcelDataPreview` — 요약·오류 알림·테이블 + React Query mutation으로 저장. 서브 컴포넌트는 `src/components/excel/components/` |
| 업로드 처리 | `utils/processExcelUpload.ts` — 파싱(`readSheetRows`) → 시트 행 번호 부여 → 행 수 제한 → 필드 검증(`validateExcelData`) |
| 업로드 후 서버 확인 | `utils/checkExcelUniqueCodeColumns.ts`(코드 중복), `utils/checkExcelImageColumns.ts`(이미지 주소) |
| 저장 | `utils/getExcelSaveStrategy.ts` — 전략(`strategies/`) + API 호출을 합성한 `ExcelSaveFn` 반환 |
| 메시지 | `message.ts` — 업로드 오류 코드·검증 오류 → 한글 메시지 |
| 기능 스코프 Provider | `src/components/providers/ExcelProvider.tsx` |

도메인별 상수는 `src/features/<domain>/constant/`에 둔다 — 템플릿 컬럼 정의(`bulkTemplate.constant.ts`의 `ExcelTemplate` — `{ templateTitle, template: ExcelTemplateInfo[] }`)와 미리보기 테이블 컬럼(`excel.constants.tsx`).

---

## 상태 규칙

- 파생 atom(`selectAtom`)은 **모듈 스코프에서 1회 생성**한다. 훅 안에서 만들면 매 렌더 새 atom이 되어 무한 렌더가 난다.
- 전역에는 최소 정제 데이터(`ExcelRowWithErrors[]`)만 둔다. 검증 오류는 같은 행 객체의 키로 담아 미리보기에서 인라인 표시한다.
- **초기화는 두 곳 모두 한다** — 화면 언마운트 시(`useEffect(() => reset, [reset])`, 예: `ProductBulkUploadLayout`)와 저장 성공 알림 확인 시(`onConfirm: resetExcelData`). 잔존 데이터가 다른 업로드와 섞이지 않게 하기 위해서다.
- 네트워크용 포맷 변환은 저장 직전 전략에서만 한다.

### 기능 스코프 Provider의 제약

`ExcelProvider`(jotai `<Provider>`)로 Excel 화면 트리를 감싼다. 현재 적용: `products/bulk/page.tsx`.

**이 패턴은 자기 완결적 기능 상태에만 쓴다.** `<Provider>`는 하위 트리에 새 store를 만들어 그 트리가 읽는 **모든 atom**을 초기값으로 되돌린다. auth 정보는 `(authenticated)/layout.tsx`가 전역 store에 주입하므로, 감싼 트리에서는 `workspaceOwnerIdAtom`이 `''`이 되어 `enabled: !!workspaceOwnerId` 쿼리가 에러도 요청도 없이 영구 비활성화된다. `products/bulk`가 괜찮은 것은 운이 섞여 있다 — 그 트리의 `ExcelDataPreview`도 `workspaceOwnerIdAtom`을 읽어 `''`을 받지만, 쿼리 게이팅에 쓰지 않고 상품 bulk route가 `ownerId`를 세션에서 꺼내 무시하기 때문이다. 화면 간 상태 격리 용도로는 쓸 수 없다 — [`scoped-jotai-provider-breaks-auth-atoms.md`](../../docs/solutions/architecture-patterns/scoped-jotai-provider-breaks-auth-atoms.md)

---

## 템플릿 컬럼 속성 (`ExcelTemplateInfo`)

| 속성 | 의미 |
|------|------|
| `req` | 필수 컬럼. 빠지거나 비면 `MISSING_FIELD`·`EMPTY_VALUE` |
| `allowed` | 적을 수 있는 **표시명** 목록. 목록 밖이면 `INVALID_VALUE`. 목록은 화면 Select가 쓰는 상수에서 파생한다(예: `PRODUCT_STATUS.map(({ name }) => name)`) |
| `numeric` | 다운로드 양식의 숫자 서식이자, 업로드 시 0 이상 정수 검증(`INVALID_NUMBER`). 현재 숫자 컬럼(공급가·판매가·배송비·총수량)이 전부 같은 규칙이라 표시 하나로 충분하다 — 다른 규칙이 필요한 숫자 컬럼이 생기면 그때 표현을 늘린다 |
| `remoteImage` | 외부 이미지 주소 컬럼. 업로드 시 `/api/products/image/check`로 확인만 하고 실패 행을 `INVALID_IMAGE`로 잡는다. **R2에 저장하지 않는다** — 사용자가 저장하지 않고 초기화하면 파일만 남는다. 실제 가져오기는 저장 전략이 한다. 빈 값은 확인하지 않고, 필드 오류가 있는 행도 확인한다 |
| `requiredWhen` | 다른 컬럼이 특정 표시명일 때만 필수(`{ header, value }`, 현재 `원산지(기타)` — 원산지가 '기타'일 때). `req: false`로 두고, 조건에 걸린 행이 비어 있으면 `EMPTY_REQUIRED_WHEN`이다. 컬럼이 없어도 `MISSING_FIELD`로 보지 않는다 — 조건에 안 걸린 행까지 미리보기가 막힌다 |
| `requiredByCode` | 다른 코드 컬럼의 값에 따라 필수 여부와 의미가 갈리는 컬럼(`{ header, labels }`, 현재 상품정보고시의 `정보고시 N`). 코드가 `labels`의 키이고 칸이 비면 `EMPTY_REQUIRED_BY_CODE`(메시지에 `labels`의 항목명). 코드가 틀리거나 비면 검사하지 않는다 — 코드 컬럼의 `req`·`allowed`가 한 번만 잡는다. 컬럼이 없어도 `MISSING_FIELD`가 아니다. 상품 도메인 표는 `disclosureExcel.ts`가 만들어 넘긴다(공용 계층은 상품 상수를 모른다) |
| `uniqueCode` | 워크스페이스 안에서 겹치면 안 되는 코드(현재 `고객상품코드`뿐). 파일 안 중복은 묶음의 **모든 행**을 `DUPLICATE_IN_FILE`로, 기존 코드와의 중복은 `/api/products/customer-code/check` 1회 호출로 `DUPLICATE_EXISTING`, 확인 실패는 `CODE_CHECK_FAILED`. 비교는 공백·대소문자 무시 |

- **`uniqueCode`는 100자 초과 코드를 먼저 `INVALID_CODE`로 잡고 확인 대상에서 뺀다.** 확인 API에 보내면 요청 전체가 400이 되어 모든 행이 `CODE_CHECK_FAILED`가 된다.
- **서버 확인 순서는 필드 검사 → 코드 중복 → 이미지다.** 코드 중복을 저장이 아니라 업로드에서 거르는 것은 이미지를 R2에 받기 전에 빼야 고아 파일이 생기지 않기 때문이다.
- **`maxRows`(업로더 prop)** 를 넘기면 초과 파일을 `TOO_MANY_ROWS`로 거부한다. 상품은 `PRODUCT_BULK_MAX_ROWS`(50)를 넘기고 bulk route도 같은 상수로 한 번 더 거부한다.

---

## 셀 값은 글자로 읽는다 — 숫자 컬럼만 예외

`readSheetRows`(`sheetRows.ts`)는 `numeric`이 아닌 칸을 **화면에 보이는 글자**(`raw: false`)로, 숫자 컬럼만 원래 값으로 읽는다.

- `sheet_to_json` 기본값(원래 값)은 셀 타입을 그대로 넘긴다. 다운로드 양식은 글자 컬럼에 텍스트 서식(`@`)을 걸지만, 직접 만든 파일·"일반" 서식 칸·**CSV**에서는 `TRUE`가 불리언이, `00123`이 숫자 123이 되어 **값이 조용히 바뀐다.**
- 숫자 컬럼까지 글자로 읽으면 쉼표 서식이 `"1,000"`이 되어 숫자 검증에 걸리므로 나눠 읽는다.
- **CSV는 `decodeCsvBytes`(`csvText.ts`)로 먼저 글자로 풀어 넘긴다.** 바이트를 SheetJS에 그대로 넘기면 BOM 없는 한글 제목이 깨진다 — 한국어 엑셀의 "CSV(쉼표로 분리)" 기본 저장은 CP949라 흔하고, 화면에는 "제목이 없다"로만 보인다(2026-12-17, 주문·상품 업로드 적용). 새 업로드 경로도 이 함수를 거친다.

## 행 번호 — 엑셀 시트 행으로 통일

미리보기 '행' 컬럼, 검증 오류의 `row`, 저장 결과 알림, bulk route 오류가 **전부 엑셀 시트 행 번호**다. 사용자가 파일에서 그 행을 바로 찾을 수 있어야 하기 때문이다.

- 파싱 직후 `attachSheetRowNumbers`가 `EXCEL_SHEET_ROW_KEY`로 번호를 붙이고, 이후 모든 층은 `getSheetRow(row)`로 읽는다. **index로 계산하지 않는다.**
- `sheet_to_json`은 빈 행을 건너뛰어 `index + 2`가 틀린다. SheetJS의 `__rowNum__`은 열거 불가 속성이라 `{ ...row }`에서 사라진다 — 반드시 **펼치기 전에** 복사한다.
- bulk route는 시트를 모른다. 오류를 `{ error, rowIndex }`(요청 배열 기준 0부터)로 돌려주고, `bulkCreateProducts`가 `formatBulkRowError`로 `[4행] 사유`를 만든다.

---

## 저장 — 전략 + API 합성

`getExcelSaveStrategy(type, ownerId)`가 타입별 `ExcelSaveFn`을 돌려준다. 전략 함수(`strategies/*ExcelSaveStrategy.ts`)는 `(rows: ExcelRowWithErrors[]) => DomainType[]`로 한글 키를 도메인 필드로 완전 변환한다. 새 도메인은 전략 함수 추가 + `case` 분기 추가로 끝낸다.

**상품(`PRODUCT`)** — `productExcelSaveStrategy` → `resolveExcelMainImages`(외부 이미지를 `/api/products/image/import`로 R2에 가져와 key로 교체, 실패 행은 빼고 `failures`로 모음) → `bulkCreateProducts`.

- **상품정보고시**는 `상품정보고시코드`(`PID-xx`) + `정보고시 1~N` 칸이다. 칸 N = 그 종류 `fields[N-1]`이고, 칸 순서의 정본은 `informationDisclosure.constants.ts`의 배열 순서다(순서를 바꾸면 기존 파일의 값이 다른 항목에 저장된다). 그 종류에 없는 뒤 칸은 오류 없이 무시한다. 변환은 `toInformationDisclosure`(`src/features/products/util/disclosureExcel.ts`). 미리보기에는 고시를 표시하지 않고 오류 메시지로만 알린다(2026-12-08 사용자 결정 — 미리보기 폭을 늘리지 않는다).
- 다운로드 양식에는 입력 시트 뒤에 `상품정보고시 안내` 시트가 붙는다(`excelDownload`의 `extraSheets`). 업로드는 **첫 시트만** 읽으므로 입력 시트가 반드시 첫 번째여야 한다. 다운로드 카드의 "양식 포함 항목" 목록에는 `정보고시 N`을 보이지 않는다(`PRODUCT_BULK_EXCEL_TEMPLATE_GUIDE`) — 칸 설명은 안내 시트가 한다.
- 이미지를 못 가져온 행을 빼고 저장하므로 **일부 성공이 정상 결과**다(`ExcelSaveResult = { savedCount, failures }`). 일부 실패는 `warning` 알림 후 초기화, 전부 실패는 오류로 올려 미리보기를 유지한다(다시 시도할 수 있게).
- 알림은 `formatExcelFailureSummary`로 **첫 오류(시트 행이 가장 작은 것) + `(외 N건 오류)`**만 보여준다. 서버가 보낸 오류 메시지를 api 함수·`onError`에서 고정 문구로 덮지 않는다.
- 저장 중에는 미리보기의 저장·초기화 버튼을 막고(중복 등록 방지), `ExcelSaveProgressDialog`(닫을 수 없는 모달)로 진행률을 보이며 `beforeunload` 경고를 켠다. `onProgress`는 이미지 단계에서만 알리므로 `done === total`을 상품 정보 저장 단계로 읽는다(`getExcelSaveProgressView`).

**주문은 이 저장 경로를 쓰지 않는다**(2026-12-08, `ExcelSaveType`은 `PRODUCT`뿐). 아래 "주문 엑셀 등록" 절 참고.

## 주문 엑셀 등록 — 엑셀폼 매칭, 미리보기 없음

`/order/create`(`features/orderExcelForm`). 상품 대량등록과 구조가 다르다 — 고정 템플릿 대신 **사용자가 만든 엑셀폼**(제목 → 주문 필드 매칭)으로 몰 파일을 그대로 올린다. 엑셀폼 1개 = 사용자 정의 쇼핑몰 1개(`domain-design.md`).

- **필드 정본은 `ORDER_EXCEL_FIELDS`**(`orderExcelField.constant.ts`) 하나다 — 매칭 드롭다운, 기본 양식 제목, 행 검증(`kind`)이 전부 이 표를 읽는다. DB에서 NOT NULL이면 필수.
- **제목은 글자로 찾는다**(`normalizeHeader` — 앞뒤 공백 무시, 열 순서 무관). 매칭한 제목이 파일에 없으면 업로드를 막는다. 폼 파일에 같은 제목이 둘이면 폼을 만들 수 없다.
- **값은 우리 서비스 형식이어야 한다** — 엑셀폼은 제목 차이만 흡수한다(배송타입 표시명, 결제일 `YYYY-MM-DD[ HH:mm]`, 연락처 `phone.ts`). 숫자·결제일로 매칭된 칸은 원래 값으로 읽는다 — 결제일 날짜 서식 셀은 글자로 읽으면 `9/17/26`이 된다(`readOrderExcelFile`).
- **행 검증은 `validateOrderExcelRow` 하나를 화면과 `POST /api/orders/bulk`가 같이 쓴다.** 한 행의 오류를 전부 모은다.
- **미리보기 없이 오류 목록만, 전부 아니면 전무.** 오류가 하나라도 있으면 아무것도 저장하지 않고 오류를 **전부**(시트 행 순) 보여준다 — 일부만 저장하면 고친 파일을 다시 올릴 때 중복 오류가 섞인다. 상품 bulk의 "첫 오류 + 외 N건"과 다르다.
- 쇼핑몰주문번호 = 상품주문번호(상품 줄마다 다름). 중복 기준은 워크스페이스 + 몰 + 번호 — 파일 안 중복은 해당 행 전부, 기존 주문과의 중복은 route가 잡는다.
- 한 번에 최대 50건(`ORDER_EXCEL_MAX_ROWS`). `ownerId`·쇼핑몰ID(업로더 이메일)는 route가 세션에서 꺼낸다.

### 표시명을 `as`로 통과시키지 않는다

시트에는 사용자가 '판매중' 같은 표시명을 적는다. `as`는 컴파일 타임 캐스팅이라 런타임에는 한글이 그대로 남고, 저장 컬럼이 `text`라 DB도 거부하지 않는다 — 증상은 한참 뒤 목록 화면의 렌더 예외로 나타난다. 코드값만 허용되는 필드는 **양식에 `allowed`(검증) → 전략에서 `toCode`로 변환 → route에서 한 번 더 거부(강제)** 세 층으로 막는다 — [`display-label-to-domain-code-boundary.md`](../../docs/solutions/architecture-patterns/display-label-to-domain-code-boundary.md)

## 주문 엑셀 다운로드 — 기본양식 + 사용자 다운로드 폼

주문목록(`/order/list`) 일괄 작업 줄에서 내려받는다. 폼 관리는 `/order/create` "주문 엑셀 관리"의 **다운로드 폼 탭**(`?tab=download`)이다(2026-12-22 사용자).

- **항목 정본은 `ORDER_DOWNLOAD_FIELDS`**(`features/orderDownloadForm/constant/`) 하나다. 배열 순서가 기본양식의 열 순서이고, 사용자는 택배사 프로그램에 열 위치를 지정해 두고 쓰므로 **새 항목은 맨 뒤에만 추가한다**(순서 테스트가 지킨다). 등록 필드(`ORDER_EXCEL_FIELDS`)와 겹치는 항목은 같은 label이다.
- 사용자 폼은 항목·순서·엑셀 제목을 정한다. 제목이 비면 항목 label — 저장은 `''`로 두고 다운로드 때 채운다. 최종 제목 중복은 막는다(`findDownloadColumnsProblem`, 모달·route 공용). 등록 폼과 달리 쇼핑몰이 아니라 쇼핑몰 이름 규칙이 없고, 테이블도 따로다(`order_download_forms`).
- **대상: 선택한 주문이 있으면 그것만, 없으면 확정된 검색 조건 전체**(사용자 ③). 검색 조건은 `buildOrderListConditions`를 주문목록 route와 함께 쓴다 — 한쪽만 고치면 다운로드 범위가 화면 목록과 갈라진다. 한 번에 최대 1,000건(`ORDER_EXPORT_MAX_ROWS`), 확인 창에 범위와 건수를 적는다.
- **파일은 브라우저가 만든다**(`writeOrderExportFile`, exceljs). `POST /api/orders/export`는 주문 JSON만 준다. 값은 화면 표시 형태(상태·배송타입·택배사 표시명, 쇼핑몰은 `mallName`, 시각은 KST 문자열), 서식은 전 열 텍스트이고 금액·수량·배송비는 값을 숫자로 쓴다 — 앞자리 0(연락처·우편번호)을 지키면서 엑셀 SUM도 된다(2026-12-22 사용자 확인).

## 송장 엑셀 등록 — 열 위치로 읽는다

송장등록 화면(`/order/invoice`)의 "엑셀 업로드". 택배사 엑셀을 그대로 올린다. 폼(`order_invoice_forms`: 택배사·주문번호 열·송장번호 열)은 `/order/create` "주문 엑셀 관리"의 **송장등록 폼 탭**(`?tab=invoice`)에서 관리한다(2026-12-23 사용자).

- **제목이 아니라 열 문자로 읽고, 데이터는 2행부터다**(`INVOICE_EXCEL_FIRST_ROW`). 시작 행은 설정이 아니라 시스템 고정값이다(사용자). 확인 창에는 택배사와 건수만 적고 행 내용은 보여 주지 않는다(첫 행만 보이면 나머지가 왜 없는지 혼란스럽다 — 사용자).
- 주문은 **우리 주문번호**로만 찾는다. 합포장은 처리하지 않는다 — 같은 주문번호가 둘이면 오류다.
- 택배사는 폼에 지정된 값으로 전 행에 적용한다. 기본양식(A열 주문번호, B열 송장번호)만 업로드할 때 고른다.
- 양식 다운로드(폼 탭의 행별 버튼, 업로드 창)는 설정한 열 1행에 `주문번호`·`송장번호` 제목만 넣은 파일이다(`invoiceTemplate.ts`, 두 열은 텍스트 서식). 조회와 같이 전 등급이다.
- **저장은 화면 저장과 같은 `POST /api/orders/invoice`**(`planInvoiceSave`)다. 엑셀 전용 route를 만들지 않는다 — 상태 규칙과 수정 이력이 갈라진다. 전부 아니면 전무, 최대 1,000건(`ORDER_INVOICE_SAVE_MAX_ROWS`).
- **번호 칸은 `readSheetRows`로 읽지 않는다**(`readInvoiceSheetRows`). 서식이 "일반"인 12자리 숫자는 보이는 글자가 `5.12346E+11`이라 틀린 송장번호가 조용히 저장된다. CSV로 저장되며 이미 지수 표기가 된 값, 16자리 이상 숫자 칸(엑셀은 15자리까지 보존), `#N/A` 같은 오류 칸은 되살릴 수 없어 오류로 막는다.
- **송장번호는 하이픈·공백을 빼고 저장한다**(`normalizeInvoiceNumber`, 사용자). 엑셀 업로드·송장등록 화면·주문 상세가 같은 함수를 쓴다. 이미 저장된 값은 다시 저장할 때만 바뀐다.
- 시트 범위(`!ref`)를 돌지 않고 실제 셀만 본다 — 서식만 넓게 걸린 파일은 범위가 백만 행이다.

---

## bulk API 계약

| 도메인 | 처리 층 |
|--------|---------|
| 상품 `POST /api/products/bulk` | route handler (Neon + R2) — `src/app/api/products/bulk/route.ts` |
| 주문 `POST /api/orders/bulk` | route handler — `src/app/api/orders/bulk/route.ts`. 요청 `{ formId, rows }`, 행 오류는 `400 { errors: { rowIndex, error }[] }`로 **전부** |

상품 bulk route가 엑셀 경로에 요구하는 것:

- **`productId`는 서버가 다시 채번한다.** 전략이 만든 값은 버려진다(교차 테넌트 PK 충돌 방지). 클라이언트 채번을 신뢰하는 코드를 쓰지 않는다.
- **`mainImage`는 본인 네임스페이스의 R2 key여야 한다.** 절대 URL은 거부된다.
- **한 번에 최대 50건**(`PRODUCT_BULK_MAX_ROWS`), 넘으면 400.
- **오류 응답은 `{ error, rowIndex }`**. `customerCode`는 정규화 전에 문자열·숫자가 아닌 값을, 정규화 후 요청 안 중복·기존 데이터 중복을 첫 위반 행으로 400 거부한다. 검사 뒤 동시 저장으로 DB 인덱스에 걸리면 `rowIndex` 없이 400이다.

---

## 구현 현황

| 기능 | 상태 |
|------|------|
| 상품 대량 등록 (`products/bulk`) | ✅ 완료 |
| 주문 엑셀 등록 (`order/create`, 엑셀폼) | ✅ 완료 (2026-12-08) |
| 주문 엑셀 다운로드 (`order/list` + `order/create` 다운로드 폼 탭) | ✅ 완료 (2026-12-22) |
| 송장 엑셀 등록 (`order/invoice` + `order/create` 송장등록 폼 탭) | ✅ 완료 (2026-12-23) |
