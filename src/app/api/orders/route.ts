import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orders } from '@/db/schema';
import { requireSession } from '@/shared/utils/apiAuth';
import { parseRequestBody } from '@/shared/utils/requestBody';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { generatorOrderCode } from '@/utils/codeGenerator';
import { isUniqueViolation, ORDER_SHOP_ORDER_UNIQUE_INDEX } from '@/lib/uniqueViolation';
import { findOwnedForm } from '@/features/orderExcelForm/server/orderExcelFormStore';
import { DEFAULT_EXCEL_FORM_ID } from '@/features/orderExcelForm/constant/orderExcelForm.constant';
import { OrderFieldError, validateOrderRowFields } from '@/features/orderExcelForm/util/orderExcelRow';
import { resolveUploadForm } from '@/features/order/util/orderExcelUpload';
import {
  buildManualOrderInsert,
  fillShopOrderNumber,
  ORDER_FORM_INACTIVE_MESSAGE,
  orderCreateRequestSchema,
} from '@/features/order/util/orderCreate';

const SHOP_ORDER_RACE_MESSAGE = '같은 쇼핑몰주문번호가 동시에 등록되었습니다. 다시 시도해주세요.';

/**
 * 주문 직접 등록(1건). 전화·카톡처럼 쇼핑몰 밖에서 받은 주문을 엑셀폼 몰로 넣는다(2026-12-18 사용자).
 * 저장되는 주문은 엑셀 주문과 같은 종류다 — 같은 검증(validateOrderRowFields), 같은 INSERT 값(buildManualOrderInsert).
 * 엑셀과 다른 것은 쇼핑몰주문번호가 선택이라는 것 하나이고, 비면 우리 주문번호로 채운다.
 */
export async function POST(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  const body = await parseRequestBody(req, orderCreateRequestSchema);
  if (body instanceof NextResponse) return body;

  try {
    const form =
      body.formId === DEFAULT_EXCEL_FORM_ID ? null : ((await findOwnedForm(body.formId, session.ownerId)) ?? null);
    const target = resolveUploadForm(body.formId, form, ORDER_FORM_INACTIVE_MESSAGE);
    if (!target.ok) return NextResponse.json({ error: target.error }, { status: target.status });

    const orderNumber = generatorOrderCode();
    const result = validateOrderRowFields(fillShopOrderNumber(body.order, orderNumber));
    if (!result.ok) return NextResponse.json({ fieldErrors: result.fieldErrors }, { status: 400 });

    const { shopOrderNumber } = result.values;
    const [existing] = await db
      .select({ orderNumber: orders.orderNumber })
      .from(orders)
      .where(
        and(
          eq(orders.ownerId, session.ownerId),
          eq(orders.mallCode, target.mallCode),
          eq(orders.shopOrderNumber, shopOrderNumber),
        ),
      )
      .limit(1);
    if (existing) {
      const fieldErrors: OrderFieldError[] = [
        { key: 'shopOrderNumber', label: '쇼핑몰주문번호', reason: `이미 등록된 주문입니다(${shopOrderNumber}).` },
      ];
      return NextResponse.json({ fieldErrors }, { status: 400 });
    }

    await db.insert(orders).values(
      buildManualOrderInsert(result.values, {
        orderNumber,
        ownerId: session.ownerId,
        mallCode: target.mallCode,
        email: session.email,
        now: new Date(),
      }),
    );

    return NextResponse.json({ orderNumber });
  } catch (error) {
    if (isUniqueViolation(error, ORDER_SHOP_ORDER_UNIQUE_INDEX)) {
      return NextResponse.json({ error: SHOP_ORDER_RACE_MESSAGE }, { status: 400 });
    }
    console.error('주문 직접 등록 중 에러:', error);
    return serverErrorResponse();
  }
}
