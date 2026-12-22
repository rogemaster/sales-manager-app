import 'server-only';
import { eq, gte, ilike, lt, SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { orders } from '@/db/schema';
import { toKstDateRange } from '@/shared/utils/date';
import { escapeLikePattern } from '@/shared/utils/likePattern';
import { MallCode } from '@/shared/types/mallCode';
import { OrderDateType, OrderSearchKey, OrderStatusTypes } from '../types/order.types';

const DATE_COLUMN: Record<OrderDateType, AnyPgColumn> = {
  orderCollectionDate: orders.collectedAt,
  paymentDate: orders.paymentDate,
  invoiceRegisteredAt: orders.invoiceRegisteredAt,
  invoiceSentAt: orders.invoiceSentAt,
};

const SEARCH_COLUMN: Record<OrderSearchKey, AnyPgColumn> = {
  orderName: orders.orderName,
  payeeName: orders.payeeName,
  orderProductName: orders.orderProductName,
  orderNumber: orders.orderNumber,
  shopOrderNumber: orders.shopOrderNumber,
};

/** 요청 스키마가 검증한 값 — mallCode는 고정 몰·엑셀폼 몰 코드 또는 ALL이다(orderRequestSchema). */
type CommonOrderFilters = {
  dateType: OrderDateType;
  startDate: string;
  endDate: string;
  mallCode: string;
  mallId: string;
  searchType: OrderSearchKey;
  searchValue: string;
};

/**
 * 주문목록(/api/orders/list)과 송장등록(/api/orders/invoice/list)이 같이 쓰는 조건 — 워크스페이스·날짜·몰·몰ID·검색어.
 * 한쪽만 고치면 두 화면의 검색 결과가 조용히 갈라진다. 상태·택배사 조건은 각 route가 더한다.
 */
export const buildOrderFilterConditions = (ownerId: string, filters: CommonOrderFilters): SQL[] => {
  const { dateType, startDate, endDate, mallCode, mallId, searchType, searchValue } = filters;
  const conditions: SQL[] = [eq(orders.ownerId, ownerId)];

  // 송장 날짜가 null인 주문은 그 기준 검색에 나오지 않는다 — 아직 송장을 등록·전송하지 않은 주문이다.
  const { start, endExclusive } = toKstDateRange(startDate, endDate);
  const dateCol = DATE_COLUMN[dateType];
  conditions.push(gte(dateCol, start), lt(dateCol, endExclusive));

  if (mallCode !== 'ALL') conditions.push(eq(orders.mallCode, mallCode as MallCode));
  if (mallId !== 'ALL') conditions.push(eq(orders.mallId, mallId));
  if (searchValue) {
    conditions.push(ilike(SEARCH_COLUMN[searchType], `%${escapeLikePattern(searchValue)}%`));
  }
  return conditions;
};

/** 주문목록 필터 전체 — 공통 조건 + 택배사·주문상태. */
type OrderListFilters = CommonOrderFilters & { deliveryCompany: string; orderStatus: string };

/**
 * 주문목록(/api/orders/list)과 주문 엑셀 다운로드(/api/orders/export)가 같이 쓰는 조건.
 * 한쪽만 고치면 "검색 결과 전체" 다운로드의 범위가 화면 목록과 조용히 갈라진다.
 */
export const buildOrderListConditions = (ownerId: string, filters: OrderListFilters): SQL[] => {
  const conditions = buildOrderFilterConditions(ownerId, filters);
  // 옛 MSW는 이 조건을 무시했다 — 택배사를 골라도 걸러지지 않았다.
  if (filters.deliveryCompany !== 'ALL') conditions.push(eq(orders.deliveryCompany, filters.deliveryCompany));
  if (filters.orderStatus !== 'ALL') conditions.push(eq(orders.orderStatus, filters.orderStatus as OrderStatusTypes));
  return conditions;
};
