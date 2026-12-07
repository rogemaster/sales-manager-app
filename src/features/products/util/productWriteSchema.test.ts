import { describe, expect, it } from 'vitest';
import {
  findProductWriteViolation,
  pickProductWriteFields,
  productBulkRequestSchema,
  productWriteBodySchema,
} from './productWriteSchema';
import { PRODUCT_BULK_MAX_ROWS } from '@/features/products/constant/bulk.constant';
import { PRODUCT_INFO_DISC_TYPES } from '@/features/products/constant/informationDisclosure.constants';

const clothingDisclosure = {
  key: 'clothing',
  id: 'PID-01',
  name: '의류',
  fields: Object.fromEntries(PRODUCT_INFO_DISC_TYPES.clothing.fields.map((f) => [f.key, '값'])),
};

const valid = {
  name: '테스트 상품',
  categoryId: 'c00001',
  price: 10000,
  state: 'ON_SALE',
  deliveryType: 'FREE',
  deliveryPrice: 0,
  mainImage: 'https://example.com/main.png',
  detailPage: '<p>상세</p>',
  totalQuantity: 10,
  brand: '브랜드',
  manufacturer: '제조사',
  informationDisclosure: clothingDisclosure,
  originCountryCode: 'KR',
  taxType: 'TAXABLE',
  adultProductType: 'GENERAL',
};

const combo = { values: { 색상: '빨강' }, quantity: 1, skuCode: '', optionPrice: 0 };

describe('findProductWriteViolation - 정상값', () => {
  it('규칙을 모두 지키면 null을 돌려준다', () => {
    expect(findProductWriteViolation(valid)).toBeNull();
  });

  it('선택 필드가 모두 있어도 통과한다', () => {
    const full = {
      ...valid,
      customerCode: 'C-1',
      netPrice: 5000,
      modelName: 'MD-1',
      modelId: 'A-1',
      keyWords: ['가', '나'],
      option: [combo],
      subOption: [],
      taxType: 'TAXABLE',
      adultProductType: 'GENERAL',
      originCountryCode: 'KR',
      originCountryEtc: '',
    };

    expect(findProductWriteViolation(full)).toBeNull();
  });
});

describe('findProductWriteViolation - 숫자', () => {
  it('판매가가 숫자가 아니면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, price: 'abc' })).toBe("판매가는 0 이상의 정수여야 합니다: 'abc'");
  });

  it('음수 가격을 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, price: -50000 })).toBe("판매가는 0 이상의 정수여야 합니다: '-50000'");
  });

  it('소수점을 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, deliveryPrice: 2500.5 })).toBe(
      "배송비는 0 이상의 정수여야 합니다: '2500.5'",
    );
  });

  it('정수 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, totalQuantity: 2147483648 })).toBe(
      "총수량은 0 이상의 정수여야 합니다: '2147483648'",
    );
  });

  it('선택값인 공급가도 값이 있으면 같은 규칙을 본다', () => {
    expect(findProductWriteViolation({ ...valid, netPrice: -1 })).toBe("공급가는 0 이상의 정수여야 합니다: '-1'");
  });
});

describe('findProductWriteViolation - 글자 수', () => {
  it('상품명 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, name: '가'.repeat(201) })).toBe('상품명은 200자를 넘을 수 없습니다');
  });

  it('브랜드 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, brand: '가'.repeat(101) })).toBe('브랜드는 100자를 넘을 수 없습니다');
  });

  it('상세설명 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, detailPage: '가'.repeat(50001) })).toBe(
      '상세설명은 50000자를 넘을 수 없습니다',
    );
  });

  it('메인이미지 주소 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, mainImage: 'h'.repeat(2049) })).toBe(
      '메인이미지는 2048자를 넘을 수 없습니다',
    );
  });
});

describe('findProductWriteViolation - 개수', () => {
  it('키워드가 배열이 아니면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, keyWords: '가,나' })).toBe('키워드의 형식이 올바르지 않습니다');
  });

  it('키워드 개수 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, keyWords: Array(21).fill('가') })).toBe(
      '키워드는 20개를 넘을 수 없습니다',
    );
  });

  it('옵션 조합 개수 상한을 넘으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, option: Array(1001).fill(combo) })).toBe(
      '옵션은 1000개를 넘을 수 없습니다',
    );
  });

  it('옵션 조합의 수량이 음수면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, option: [{ ...combo, quantity: -1 }] })).toBe(
      '옵션의 형식이 올바르지 않습니다',
    );
  });

  it('옵션 추가금액은 음수를 허용한다', () => {
    expect(findProductWriteViolation({ ...valid, option: [{ ...combo, optionPrice: -1000 }] })).toBeNull();
  });
});

describe('findProductWriteViolation - 열거', () => {
  // 네이버가 카테고리를 요구한다. 예전에는 글자 규칙이라 빈 값('')이 통과해 전송 불가 상품이 생겼다.
  it.each(['', '의류', 'CAT-001'])('카테고리가 코드 목록 밖(%s)이면 잡는다', (categoryId) => {
    expect(findProductWriteViolation({ ...valid, categoryId })).toBe(
      `카테고리에 사용할 수 없는 값입니다: '${categoryId}'`,
    );
  });

  it('수정(partial)에서도 카테고리를 빈 값으로 바꾸지 못한다', () => {
    expect(findProductWriteViolation({ categoryId: '' }, 'partial')).toBe("카테고리에 사용할 수 없는 값입니다: ''");
  });

  it('판매상태가 코드가 아니면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, state: '판매중' })).toBe(
      "판매상태에 사용할 수 없는 값입니다: '판매중'",
    );
  });

  it('배송정책이 코드가 아니면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, deliveryType: '무료' })).toBe(
      "배송정책에 사용할 수 없는 값입니다: '무료'",
    );
  });

  it('부가세유형이 코드가 아니면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, taxType: '과세' })).toBe(
      "부가세유형에 사용할 수 없는 값입니다: '과세'",
    );
  });

  it('성인상품여부가 코드가 아니면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, adultProductType: '일반' })).toBe(
      "성인상품여부에 사용할 수 없는 값입니다: '일반'",
    );
  });

  it('원산지코드가 목록에 없으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, originCountryCode: '한국' })).toBe(
      "원산지에 사용할 수 없는 값입니다: '한국'",
    );
  });
});

describe('findProductWriteViolation - 원산지·부가세유형·성인상품여부', () => {
  // 상품 폼이 필수로 받는 값이다. 엑셀이 이 값을 못 채우던 동안만 선택으로 두었다.
  it.each([
    ['originCountryCode', '원산지가 없습니다'],
    ['taxType', '부가세유형이 없습니다'],
    ['adultProductType', '성인상품여부가 없습니다'],
  ])('전체 모드는 %s가 없으면 잡는다', (key, message) => {
    expect(findProductWriteViolation({ ...valid, [key]: undefined })).toBe(message);
  });

  it('전체 모드는 null을 거부한다', () => {
    expect(findProductWriteViolation({ ...valid, taxType: null })).toBe("부가세유형에 사용할 수 없는 값입니다: 'null'");
  });

  it('부분 모드는 보내지 않았으면 요구하지 않는다', () => {
    expect(findProductWriteViolation({ price: 1000 }, 'partial')).toBeNull();
  });

  it('원산지가 기타인데 직접 입력값이 없으면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, originCountryCode: 'ETC' })).toBe('원산지(기타)가 없습니다');
    expect(findProductWriteViolation({ ...valid, originCountryCode: 'ETC', originCountryEtc: '  ' })).toBe(
      '원산지(기타)가 없습니다',
    );
  });

  it('원산지가 기타면 직접 입력값과 함께 통과한다', () => {
    expect(findProductWriteViolation({ ...valid, originCountryCode: 'ETC', originCountryEtc: '베트남 외' })).toBeNull();
  });

  it('부분 모드에서도 원산지를 기타로 바꾸면 직접 입력값을 요구한다', () => {
    expect(findProductWriteViolation({ originCountryCode: 'ETC' }, 'partial')).toBe('원산지(기타)가 없습니다');
  });
});

describe('findProductWriteViolation - 규정정보', () => {
  it('null이면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, informationDisclosure: null })).toBe(
      '규정정보의 형식이 올바르지 않습니다',
    );
  });

  it('모양이 다르면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, informationDisclosure: { key: '' } })).toBe(
      '규정정보의 형식이 올바르지 않습니다',
    );
  });

  it('빈 고시(엑셀이 넣던 값)는 종류 오류로 거부', () => {
    expect(
      findProductWriteViolation({ ...valid, informationDisclosure: { key: '', id: '', name: '', fields: {} } }),
    ).toBe("상품정보고시 종류에 사용할 수 없는 값입니다: ''");
  });

  it('필수 항목 누락을 거부', () => {
    const informationDisclosure = { ...clothingDisclosure, fields: { ...clothingDisclosure.fields, color: '' } };
    expect(findProductWriteViolation({ ...valid, informationDisclosure })).toBe("상품정보고시 '색상'이 없습니다");
  });

  it('부분 모드: 고시를 보내지 않으면 검사하지 않는다', () => {
    expect(findProductWriteViolation({ name: '이름만' }, 'partial')).toBeNull();
  });

  it('부분 모드: 고시를 보내면 전체 규칙을 적용한다', () => {
    expect(
      findProductWriteViolation({ informationDisclosure: { key: '', id: '', name: '', fields: {} } }, 'partial'),
    ).toBe("상품정보고시 종류에 사용할 수 없는 값입니다: ''");
  });
});

describe('findProductWriteViolation - 부분 검사', () => {
  it('부분 모드는 없는 필드를 요구하지 않는다', () => {
    expect(findProductWriteViolation({ name: '이름만 바꾼다' }, 'partial')).toBeNull();
  });

  it('부분 모드에서도 보낸 필드는 검사한다', () => {
    expect(findProductWriteViolation({ price: -1 }, 'partial')).toBe("판매가는 0 이상의 정수여야 합니다: '-1'");
  });

  it('전체 모드는 필수 필드가 없으면 잡는다', () => {
    const withoutName = { ...valid, name: undefined };

    expect(findProductWriteViolation(withoutName)).toBe('상품명이 없습니다');
  });

  it('객체가 아니면 잡는다', () => {
    expect(findProductWriteViolation(null)).toBe('상품 데이터의 형식이 올바르지 않습니다');
  });
});

describe('findProductWriteViolation - 메시지에 싣는 값', () => {
  it('값이 길면 앞 50자까지만 싣는다', () => {
    const violation = findProductWriteViolation({ ...valid, state: '가'.repeat(120) });

    expect(violation).toBe(`판매상태에 사용할 수 없는 값입니다: '${'가'.repeat(50)}...'`);
  });
});

describe('findProductWriteViolation - null 처리', () => {
  it('선택 필드가 null이면 통과한다 — DB nullable 컬럼이 그대로 돌아온다', () => {
    expect(
      findProductWriteViolation({ ...valid, netPrice: null, customerCode: null, keyWords: null, option: null }),
    ).toBeNull();
  });

  it('부분 모드에서도 선택 필드 null은 통과한다', () => {
    expect(findProductWriteViolation({ netPrice: null, modelName: null }, 'partial')).toBeNull();
  });

  it('필수 필드가 null이면 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, name: null })).toBe('상품명의 형식이 올바르지 않습니다');
  });

  it('옵션 조합의 수량이 null이면 통과하고, 음수면 여전히 잡는다', () => {
    expect(findProductWriteViolation({ ...valid, option: [{ ...combo, quantity: null }] })).toBeNull();
    expect(findProductWriteViolation({ ...valid, option: [{ ...combo, quantity: -1 }] })).toBe(
      '옵션의 형식이 올바르지 않습니다',
    );
  });
});

describe('pickProductWriteFields', () => {
  it('서버가 정하는 필드와 모르는 필드를 버린다', () => {
    const picked = pickProductWriteFields({
      ...valid,
      productId: 'P',
      ownerId: 'o',
      createDate: 1,
      updateDate: 2,
      x: 1,
    });
    expect(picked).toEqual(valid);
  });
});

describe('요청 본문 스키마', () => {
  it('등록·수정 본문은 객체만 받는다', () => {
    expect(productWriteBodySchema.safeParse(valid).success).toBe(true);
    for (const body of [null, [], 'x', 1]) {
      const result = productWriteBodySchema.safeParse(body);
      expect(result.error?.issues[0]?.message).toBe('상품 데이터의 형식이 올바르지 않습니다');
    }
  });

  it('대량등록 본문은 상품 객체 배열이고 상한을 넘으면 거부한다', () => {
    expect(productBulkRequestSchema.safeParse({ products: [] }).success).toBe(true);
    expect(productBulkRequestSchema.safeParse({ products: [valid] }).success).toBe(true);

    const over = productBulkRequestSchema.safeParse({ products: Array(PRODUCT_BULK_MAX_ROWS + 1).fill(valid) });
    expect(over.error?.issues[0]?.message).toBe(`한 번에 최대 ${PRODUCT_BULK_MAX_ROWS}건까지 등록할 수 있습니다.`);

    for (const body of [null, {}, { products: 'x' }, { products: [null] }]) {
      const result = productBulkRequestSchema.safeParse(body);
      expect(result.error?.issues[0]?.message).toBe('상품 데이터의 형식이 올바르지 않습니다');
    }
  });
});
