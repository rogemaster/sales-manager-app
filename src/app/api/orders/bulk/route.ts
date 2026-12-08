import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { generatorOrderCode } from '@/utils/codeGenerator';
import { isUniqueViolation, ORDER_SHOP_ORDER_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import { findOwnedForm } from '@/features/orderExcelForm/server/orderExcelFormStore';
import { DEFAULT_EXCEL_FORM_ID } from '@/features/orderExcelForm/constant/orderExcelForm.constant';
import {
  findShopOrderNumberDuplicates,
  OrderExcelRowValues,
  validateOrderExcelRow,
} from '@/features/orderExcelForm/util/orderExcelRow';
import { OrderBulkRowError, orderBulkRequestSchema, resolveUploadForm } from '@/features/order/util/orderExcelUpload';

const SHOP_ORDER_RACE_MESSAGE = '같은 쇼핑몰주문번호가 동시에 등록되었습니다. 다시 업로드해주세요.';

/**
 * 주문 엑셀 등록. 오류가 하나라도 있으면 아무것도 저장하지 않고 오류를 **전부** 돌려준다(2026-12-08 사용자) —
 * 일부만 들어가면 고친 파일을 다시 올릴 때 이미 들어간 행이 중복 오류로 섞인다.
 * 화면이 같은 검증(validateOrderExcelRow)을 먼저 돌리므로 여기 오류는 우회 요청·기존 주문 중복·동시 저장 때 걸린다.
 */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderBulkRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const form =
      body.formId === DEFAULT_EXCEL_FORM_ID ? null : ((await findOwnedForm(body.formId, session.ownerId)) ?? null);
    const target = resolveUploadForm(body.formId, form);
    if (!target.ok) return NextResponse.json({ error: target.error }, { status: target.status });

    const errors: OrderBulkRowError[] = [];
    const prepared: OrderExcelRowValues[] = [];
    body.rows.forEach((row, rowIndex) => {
      const result = validateOrderExcelRow(row);
      if (result.ok) prepared[rowIndex] = result.values;
      else result.errors.forEach((error) => errors.push({ rowIndex, error }));
    });
    findShopOrderNumberDuplicates(body.rows).forEach((error, rowIndex) => errors.push({ rowIndex, error }));

    // 기존 주문과의 중복 — 중복 판정 키(워크스페이스 + 몰 + 쇼핑몰주문번호)와 같은 기준.
    const numbers = prepared.filter(Boolean).map(({ shopOrderNumber }) => shopOrderNumber);
    if (numbers.length > 0) {
      const existing = await db
        .select({ shopOrderNumber: orders.shopOrderNumber })
        .from(orders)
        .where(
          and(
            eq(orders.ownerId, session.ownerId),
            eq(orders.mallCode, target.mallCode),
            inArray(orders.shopOrderNumber, numbers),
          ),
        );
      const taken = new Set(existing.map(({ shopOrderNumber }) => shopOrderNumber));
      prepared.forEach((values, rowIndex) => {
        if (values && taken.has(values.shopOrderNumber)) {
          errors.push({ rowIndex, error: `쇼핑몰주문번호: 이미 등록된 주문입니다(${values.shopOrderNumber}).` });
        }
      });
    }

    if (errors.length > 0) {
      return NextResponse.json({ errors: errors.sort((a, b) => a.rowIndex - b.rowIndex) }, { status: 400 });
    }

    // 다중 행 insert는 한 문장이라 원자적이다(neon-http에는 db.transaction()이 없다).
    const now = new Date();
    await db.insert(orders).values(
      prepared.map((values) => ({
        ...values,
        orderNumber: generatorOrderCode(),
        ownerId: session.ownerId,
        mallCode: target.mallCode,
        // 엑셀 주문에는 몰 계정이 없다 — 쇼핑몰ID는 업로드한 사용자의 로그인 ID(이메일)다(2026-12-08 사용자).
        mallId: session.email,
        orderStatus: 'NEW_ORDER' as const,
        collectedAt: now,
        shoppingAccountId: null,
      })),
    );

    return NextResponse.json({ count: prepared.length });
  } catch (error) {
    if (isUniqueViolation(error, ORDER_SHOP_ORDER_UNIQUE_INDEX)) {
      return NextResponse.json({ error: SHOP_ORDER_RACE_MESSAGE }, { status: 400 });
    }
    console.error('주문 엑셀 등록 중 에러:', error);
    return serverErrorResponse();
  }
}
