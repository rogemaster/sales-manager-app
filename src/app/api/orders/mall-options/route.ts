import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/shared/utils/apiAuth';
import { serverErrorResponse } from '@/shared/utils/serverError';
import { loadExcelFormNames } from '@/features/orderExcelForm/server/mallNameResolver';
import { toOrderMallOptions } from '@/features/orderExcelForm/util/mallName';

/** 주문 목록 쇼핑몰 필터 선택지 — 고정 몰 + 기본양식 + 이 워크스페이스 엑셀폼 몰(사용안함 포함 — 기존 주문 조회용). */
export async function GET(req: NextRequest) {
  const session = await requireSession(req);
  if (session instanceof NextResponse) return session;

  try {
    return NextResponse.json({ options: toOrderMallOptions(await loadExcelFormNames(session.ownerId)) });
  } catch (error) {
    console.error('주문 쇼핑몰 선택지 조회 중 에러:', error);
    return serverErrorResponse();
  }
}
