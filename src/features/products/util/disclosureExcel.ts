import { PRODUCT_INFO_DISC_TYPES } from '@/features/products/constant/informationDisclosure.constants';
import { ProductInformationDisclosure } from '@/features/products/types/product.types';
import { findDisclosureTypeById } from '@/features/products/util/disclosureRule';
import { ExcelExtraSheet, ExcelRowWithErrors, ExcelTemplateInfo } from '@/types/excel.type';

/**
 * 상품 엑셀의 상품정보고시 컬럼. `상품정보고시코드`에 종류 코드(PID-xx)를 적고,
 * `정보고시 N`에 그 종류의 fields[N-1] 값을 적는다. 칸 순서의 정본은 PRODUCT_INFO_DISC_TYPES의 배열 순서다.
 */
export const DISCLOSURE_CODE_HEADER = '상품정보고시코드';

const DISCLOSURE_TYPES = Object.values(PRODUCT_INFO_DISC_TYPES);

/** 종류별 항목 수의 최댓값. 이만큼 `정보고시 N` 컬럼을 만든다. */
export const DISCLOSURE_EXCEL_MAX_FIELDS = Math.max(...DISCLOSURE_TYPES.map(({ fields }) => fields.length));

export const disclosureColumnHeader = (n: number) => `정보고시 ${n}`;

const fieldNumbers = Array.from({ length: DISCLOSURE_EXCEL_MAX_FIELDS }, (_, i) => i + 1);

export const buildDisclosureTemplateColumns = (): ExcelTemplateInfo[] => [
  {
    key: 'disclosureCode',
    name: DISCLOSURE_CODE_HEADER,
    // 상품 폼에서 고시 종류 선택이 필수다.
    req: true,
    allowed: DISCLOSURE_TYPES.map(({ id }) => id),
  },
  ...fieldNumbers.map((n) => ({
    key: `disclosureField${n}`,
    name: disclosureColumnHeader(n),
    req: false,
    requiredByCode: {
      header: DISCLOSURE_CODE_HEADER,
      // 이 칸이 필수 항목인 종류만 담는다. 선택 항목이거나 항목이 없는 종류는 비어도 통과한다.
      labels: Object.fromEntries(
        DISCLOSURE_TYPES.flatMap(({ id, fields }) => {
          const field = fields[n - 1];
          return field?.required ? [[id, field.label.trim()]] : [];
        }),
      ),
    },
  })),
];

const EMPTY_DISCLOSURE: ProductInformationDisclosure = { key: '', id: '', name: '', fields: {} };

/**
 * 엑셀 한 행의 고시 칸을 도메인 값으로 바꾼다. 그 종류의 항목 수만큼만 읽고 뒤 칸은 버린다.
 * 빈 칸은 빈 문자열로 둔다 — 화면 폼이 손대지 않은 입력칸을 저장하는 값과 같다.
 * 모르는 코드면 빈 고시를 돌려준다. 업로드 검증이 먼저 막고, 오더라도 서버가 거부한다.
 */
export const toInformationDisclosure = (row: ExcelRowWithErrors): ProductInformationDisclosure => {
  const found = findDisclosureTypeById(String(row[DISCLOSURE_CODE_HEADER] ?? ''));
  if (!found) return EMPTY_DISCLOSURE;

  const { key, type } = found;
  return {
    key,
    id: type.id,
    name: type.name,
    fields: Object.fromEntries(
      type.fields.map((field, index) => [field.key, String(row[disclosureColumnHeader(index + 1)] ?? '').trim()]),
    ),
  };
};

/** 다운로드 양식의 두 번째 시트. 코드별로 칸 순서와 필수 여부를 보여준다. */
export const buildDisclosureGuideSheet = (): ExcelExtraSheet => ({
  name: '상품정보고시 안내',
  rows: [
    ['코드', '종류', ...fieldNumbers.map(disclosureColumnHeader)],
    ...DISCLOSURE_TYPES.map(({ id, name, fields }) => [
      id,
      name,
      ...fieldNumbers.map((n) => {
        const field = fields[n - 1];
        if (!field) return '';
        return field.required ? `${field.label.trim()} (필수)` : field.label.trim();
      }),
    ]),
  ],
});
