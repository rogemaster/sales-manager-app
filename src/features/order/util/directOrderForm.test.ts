import { describe, expect, it } from 'vitest';
import { OptionCombination, Product } from '@/features/products/types/product.types';
import {
  buildOptionLabel,
  calcOrderPrice,
  createDirectOrderDefaults,
  productToOrderFields,
  toDirectOrderInput,
} from './directOrderForm';

const combination = (values: Record<string, string>, optionPrice = 0): OptionCombination => ({
  values,
  quantity: 0,
  skuCode: '',
  optionPrice,
});

describe('createDirectOrderDefaults', () => {
  it('starts with the KST minute of now, quantity 1 and empty fields', () => {
    const defaults = createDirectOrderDefaults('DEFAULT', new Date('2026-12-18T05:30:40Z'));
    expect(defaults.formId).toBe('DEFAULT');
    expect(defaults.paymentDate).toBe('2026-12-18T14:30');
    expect(defaults.orderTotalQuantity).toBe('1');
    expect(defaults.sameAsOrderer).toBe(false);
    expect(defaults.orderName).toBe('');
    expect(defaults.orderDeliveryType).toBe('');
  });
});

describe('buildOptionLabel', () => {
  it('joins option values with " / "', () =>
    expect(buildOptionLabel(combination({ 색상: '빨강', 사이즈: 'L' }))).toBe('빨강 / L'));
  it('is empty for empty values', () => expect(buildOptionLabel(combination({}))).toBe(''));
});

describe('calcOrderPrice', () => {
  it('is (price + optionPrice) × quantity', () => expect(calcOrderPrice(10000, 2000, '3')).toBe(36000));
  it('reads a comma-formatted quantity like the validator', () =>
    expect(calcOrderPrice(1000, 0, '1,000')).toBe(1000000));
  it('is 0 for zero, empty or non-numeric quantity', () => {
    expect(calcOrderPrice(10000, 0, '0')).toBe(0);
    expect(calcOrderPrice(10000, 0, '')).toBe(0);
    expect(calcOrderPrice(10000, 0, 'abc')).toBe(0);
  });
});

describe('productToOrderFields', () => {
  it('fills code, name, delivery and price for quantity 1', () => {
    const product = {
      productId: 'p_1',
      name: '티셔츠',
      price: 12000,
      deliveryType: 'NOT_FREE',
      deliveryPrice: 3000,
    } as Product;
    expect(productToOrderFields(product)).toEqual({
      shopProductId: 'p_1',
      orderProductName: '티셔츠',
      orderDeliveryType: 'NOT_FREE',
      orderDeliveryPrice: '3000',
      optionIndex: '',
      orderOption: '',
      orderPrice: '12000',
    });
  });
});

describe('toDirectOrderInput', () => {
  const base = {
    ...createDirectOrderDefaults('oef_1', new Date('2026-12-18T05:30:00Z')),
    orderDeliveryType: 'FREE' as const,
  };

  it('sends the delivery type display name and a space-separated payment date', () => {
    const { formId, order } = toDirectOrderInput(base);
    expect(formId).toBe('oef_1');
    expect(order.orderDeliveryType).toBe('무료배송');
    expect(order.paymentDate).toBe('2026-12-18 14:30');
  });

  it('sends an empty delivery type as empty', () =>
    expect(toDirectOrderInput({ ...base, orderDeliveryType: '' }).order.orderDeliveryType).toBe(''));

  it('leaves out form-only fields', () => {
    const { order } = toDirectOrderInput(base);
    expect(order).not.toHaveProperty('optionIndex');
    expect(order).not.toHaveProperty('sameAsOrderer');
    expect(order).not.toHaveProperty('formId');
  });
});
