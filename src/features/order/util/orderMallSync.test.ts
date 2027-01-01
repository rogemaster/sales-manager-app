import { describe, expect, it, vi } from 'vitest';
import { MALL_ACCOUNT_MISSING_MESSAGE } from '@/features/shoppingAccount/util/accountMessages';
import {
  chunk,
  formatDetailConfirmRejection,
  formatMallSyncFailure,
  judgeRandomOrderSync,
  MALL_SYNC_NO_RESULT_MESSAGE,
  MALL_SYNC_RANDOM_FAILED_MESSAGE,
  MallSyncTarget,
  NAVER_SYNC_FAIL_MESSAGES,
  naverSyncResultSchema,
  splitByAccount,
  syncAccountTargets,
  toCancelledShopOrderNumbers,
  toOutcomesFromNaver,
} from './orderMallSync';

const target = (
  orderNumber: string,
  shoppingAccountId: string | null,
  shopOrderNumber = `shop_${orderNumber}`,
): MallSyncTarget => ({
  orderNumber,
  shoppingAccountId,
  shopOrderNumber,
  deliveryCompany: 'CJ',
  invoiceNumber: '1234',
});

describe('formatMallSyncFailure', () => {
  it('동작 이름을 앞에 붙인다', () => {
    expect(formatMallSyncFailure('CONFIRM', '사유')).toBe('발주확인 실패: 사유');
    expect(formatMallSyncFailure('INVOICE', '사유')).toBe('송장전송 실패: 사유');
  });
});

describe('splitByAccount', () => {
  it('계정 없는 주문은 몰 호출 없는 성공, 나머지는 계정별로 묶는다', () => {
    const { local, byAccount } = splitByAccount([
      target('a', null),
      target('b', 'acc1'),
      target('c', 'acc1'),
      target('d', 'acc2'),
    ]);
    expect(local).toEqual([{ orderNumber: 'a', ok: true, viaMall: false }]);
    expect([...byAccount.keys()]).toEqual(['acc1', 'acc2']);
    expect(byAccount.get('acc1')!.map((t) => t.orderNumber)).toEqual(['b', 'c']);
  });
});

describe('chunk', () => {
  it('크기대로 나눈다', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 50)).toEqual([]);
  });
});

describe('naverSyncResultSchema', () => {
  it('정상 응답은 통과, 모양이 틀리면 거절', () => {
    expect(naverSyncResultSchema.safeParse({ successProductOrderIds: ['1'], failProductOrderInfos: [] }).success).toBe(
      true,
    );
    expect(naverSyncResultSchema.safeParse({ successProductOrderIds: '1' }).success).toBe(false);
  });
});

describe('toOutcomesFromNaver', () => {
  it('성공·실패 코드를 주문번호로 되돌리고, 응답에 없는 번호는 실패로 둔다', () => {
    const outcomes = toOutcomesFromNaver(
      [target('a', 'acc'), target('b', 'acc'), target('c', 'acc'), target('d', 'acc')],
      {
        successProductOrderIds: ['shop_a'],
        failProductOrderInfos: [
          { productOrderId: 'shop_b', code: 'NOT_CONFIRMED', message: 'raw' },
          { productOrderId: 'shop_c', code: 'UNKNOWN_CODE', message: '몰 원문' },
        ],
      },
    );
    expect(outcomes).toEqual([
      { orderNumber: 'a', ok: true, viaMall: true },
      { orderNumber: 'b', ok: false, message: NAVER_SYNC_FAIL_MESSAGES.NOT_CONFIRMED },
      { orderNumber: 'c', ok: false, message: '몰 원문' },
      { orderNumber: 'd', ok: false, message: MALL_SYNC_NO_RESULT_MESSAGE },
    ]);
  });
});

describe('judgeRandomOrderSync', () => {
  it('실패율 미만이면 실패, 이상이면 성공', () => {
    const values = [0.05, 0.5];
    const random = () => values.shift()!;
    expect(judgeRandomOrderSync([target('a', 'acc'), target('b', 'acc')], random)).toEqual([
      { orderNumber: 'a', ok: false, message: MALL_SYNC_RANDOM_FAILED_MESSAGE },
      { orderNumber: 'b', ok: true, viaMall: true },
    ]);
  });
});

describe('syncAccountTargets', () => {
  const okCall = async (_apiKey: string, part: MallSyncTarget[]) => ({
    ok: true as const,
    result: { successProductOrderIds: part.map((t) => t.shopOrderNumber), failProductOrderInfos: [] },
  });

  it('계정이 사라졌으면 전부 실패 — 로컬 성공으로 처리하지 않는다', async () => {
    const outcomes = await syncAccountTargets({
      account: undefined,
      targets: [target('a', 'gone')],
      callNaver: vi.fn(okCall),
      findCancelled: async () => new Set<string>(),
      random: () => 0.9,
    });
    expect(outcomes).toEqual([{ orderNumber: 'a', ok: false, message: MALL_ACCOUNT_MISSING_MESSAGE }]);
  });

  it('네이버 계정에 API Key가 없으면 전부 실패하고 호출하지 않는다', async () => {
    const call = vi.fn(okCall);
    const outcomes = await syncAccountTargets({
      account: { id: 'acc', mallCode: 'NSST', apiKey: '' },
      targets: [target('a', 'acc')],
      callNaver: call,
      findCancelled: async () => new Set<string>(),
      random: () => 0.9,
    });
    expect(outcomes).toEqual([{ orderNumber: 'a', ok: false, message: MALL_ACCOUNT_MISSING_MESSAGE }]);
    expect(call).not.toHaveBeenCalled();
  });

  it('네이버는 50건씩 나눠 부르고, 한 묶음의 호출 실패는 그 묶음만 실패시킨다', async () => {
    const targets = Array.from({ length: 51 }, (_, i) => target(`o${i}`, 'acc'));
    const call = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: '외부 쇼핑몰 응답 없음' })
      .mockImplementationOnce(okCall);
    const outcomes = await syncAccountTargets({
      account: { id: 'acc', mallCode: 'NSST', apiKey: 'key' },
      targets,
      callNaver: call,
      findCancelled: async () => new Set<string>(),
      random: () => 0.9,
    });
    expect(call).toHaveBeenCalledTimes(2);
    expect(call.mock.calls[0][1]).toHaveLength(50);
    expect(outcomes.slice(0, 50).every((o) => !o.ok && o.message === '외부 쇼핑몰 응답 없음')).toBe(true);
    expect(outcomes[50]).toEqual({ orderNumber: 'o50', ok: true, viaMall: true });
  });

  it('네이버 외 몰은 무작위 판정이고 호출하지 않는다', async () => {
    const call = vi.fn(okCall);
    const outcomes = await syncAccountTargets({
      account: { id: 'acc', mallCode: 'COUP', apiKey: '' },
      targets: [target('a', 'acc')],
      callNaver: call,
      findCancelled: async () => new Set<string>(),
      random: () => 0.9,
    });
    expect(outcomes).toEqual([{ orderNumber: 'a', ok: true, viaMall: true }]);
    expect(call).not.toHaveBeenCalled();
  });
});

describe('formatDetailConfirmRejection', () => {
  it('저장하지 않았다는 안내를 붙인다', () => {
    expect(formatDetailConfirmRejection('사유')).toBe('발주확인 실패: 사유. 변경 내용은 저장되지 않았습니다.');
  });

  it('마침표로 끝나는 사유에 마침표를 겹쳐 붙이지 않는다', () => {
    expect(formatDetailConfirmRejection('사유입니다.')).toBe(
      '발주확인 실패: 사유입니다. 변경 내용은 저장되지 않았습니다.',
    );
  });
});

describe('toCancelledShopOrderNumbers', () => {
  it('CANCELED만 고르고, 모양이 틀리면 빈 집합이다', () => {
    const body = {
      productOrders: [
        { productOrderId: '1', productOrderStatus: 'CANCELED' },
        { productOrderId: '2', productOrderStatus: 'DELIVERING' },
      ],
    };
    expect([...toCancelledShopOrderNumbers(body)]).toEqual(['1']);
    expect(toCancelledShopOrderNumbers({ productOrders: 'x' }).size).toBe(0);
    expect(toCancelledShopOrderNumbers(null).size).toBe(0);
  });
});

describe('syncAccountTargets — 취소 판별', () => {
  const account = { id: 'acc', mallCode: 'NSST', apiKey: 'key' };
  const targets = ['ok', 'cancelled', 'shipped', 'missing'].map((id) => target(id, 'acc'));
  const callNaver = async () => ({
    ok: true as const,
    result: {
      successProductOrderIds: ['shop_ok'],
      failProductOrderInfos: [
        { productOrderId: 'shop_cancelled', code: 'INVALID_STATUS', message: '' },
        { productOrderId: 'shop_shipped', code: 'INVALID_STATUS', message: '' },
        { productOrderId: 'shop_missing', code: 'NOT_FOUND', message: '' },
      ],
    },
  });
  const rejected = (orderNumber: string) => ({
    orderNumber,
    ok: false,
    message: NAVER_SYNC_FAIL_MESSAGES.INVALID_STATUS,
  });

  it('INVALID_STATUS만 조회하고 취소된 주문에만 표시한다', async () => {
    const findCancelled = vi.fn<(apiKey: string, targets: MallSyncTarget[]) => Promise<Set<string>>>(
      async () => new Set(['shop_cancelled']),
    );
    const outcomes = await syncAccountTargets({ account, targets, callNaver, findCancelled, random: () => 0.9 });
    expect(findCancelled.mock.calls[0][1].map((t) => t.orderNumber)).toEqual(['cancelled', 'shipped']);
    expect(outcomes).toEqual([
      { orderNumber: 'ok', ok: true, viaMall: true },
      { ...rejected('cancelled'), cancelled: true },
      rejected('shipped'),
      { orderNumber: 'missing', ok: false, message: NAVER_SYNC_FAIL_MESSAGES.NOT_FOUND },
    ]);
  });

  it('조회가 예외를 던져도 성공한 주문은 성공, 거절된 주문은 원래 사유로 실패', async () => {
    const findCancelled = async () => {
      throw new Error('timeout');
    };
    const outcomes = await syncAccountTargets({ account, targets, callNaver, findCancelled, random: () => 0.9 });
    expect(outcomes[0]).toEqual({ orderNumber: 'ok', ok: true, viaMall: true });
    expect(outcomes[1]).toEqual(rejected('cancelled'));
  });

  it('INVALID_STATUS가 없으면 조회하지 않는다', async () => {
    const findCancelled = vi.fn(async () => new Set<string>());
    await syncAccountTargets({
      account,
      targets: [target('ok', 'acc')],
      callNaver: async () => ({
        ok: true as const,
        result: { successProductOrderIds: ['shop_ok'], failProductOrderInfos: [] },
      }),
      findCancelled,
      random: () => 0.9,
    });
    expect(findCancelled).not.toHaveBeenCalled();
  });
});
