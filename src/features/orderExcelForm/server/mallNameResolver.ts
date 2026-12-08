import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { orderExcelForms } from '@/db/schema';
import { resolveMallName } from '../util/mallName';

/** 이 워크스페이스 엑셀폼(사용안함 포함)의 mallCode → 폼 이름. 몰 이름 표시와 쇼핑몰 필터 선택지가 쓴다. */
export const loadExcelFormNames = async (ownerId: string): Promise<Map<string, string>> => {
  const rows = await db
    .select({ mallCode: orderExcelForms.mallCode, name: orderExcelForms.name })
    .from(orderExcelForms)
    .where(eq(orderExcelForms.ownerId, ownerId));
  return new Map(rows.map(({ mallCode, name }) => [mallCode, name]));
};

/** 주문 응답에 mallName을 채우는 함수. 폼 이름을 요청당 한 번만 읽는다. */
export const loadMallNameResolver = async (ownerId: string): Promise<(code: string) => string> => {
  const names = await loadExcelFormNames(ownerId);
  return (code) => resolveMallName(code, names);
};
