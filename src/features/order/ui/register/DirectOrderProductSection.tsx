'use client';

import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DELIVERY_TYPE_OPTION } from '@/shared/constant/delivery.constant';
import { Product } from '@/features/products/types/product.types';
import {
  buildOptionLabel,
  calcOrderPrice,
  DirectOrderFormValues,
  productToOrderFields,
} from '../../util/directOrderForm';
import { DirectOrderField } from './DirectOrderField';
import { ProductPickerDialog } from './ProductPickerDialog';

// Radix Select는 빈 문자열 값을 쓸 수 없어 "옵션 없음"을 표시값으로 둔다.
const NO_OPTION = '__none__';

type Props = {
  product: Product | null;
  onChangeProduct: (product: Product | null) => void;
};

/**
 * 주문 상품. 상품을 고르면 코드·이름·배송을 채우고, 상품·옵션·수량이 바뀔 때마다 총주문금액을
 * (판매가 + 옵션 추가금액) × 수량으로 다시 덮어쓴다(2026-12-18 사용자 b안). 채운 값은 전부 고칠 수 있다.
 * 상품코드·옵션명은 직접 입력도 된다 — 등록하지 않은 상품의 주문도 받기 위해서다(2026-12-18 사용자).
 */
export const DirectOrderProductSection = ({ product, onChangeProduct }: Props) => {
  const { control, register, setValue, getValues, clearErrors } = useFormContext<DirectOrderFormValues>();
  const [pickerOpen, setPickerOpen] = useState(false);
  const options = product?.option ?? [];

  const recalcPrice = (target: Product | null, optionIndex: string, quantity: string) => {
    if (!target) return;
    const optionPrice = optionIndex === '' ? 0 : (target.option?.[Number(optionIndex)]?.optionPrice ?? 0);
    setValue('orderPrice', String(calcOrderPrice(target.price, optionPrice, quantity)));
    clearErrors('orderPrice');
  };

  const handleSelectProduct = (selected: Product) => {
    const fields = productToOrderFields(selected);
    Object.entries(fields).forEach(([key, value]) => setValue(key as keyof DirectOrderFormValues, value));
    // 지난 제출에서 남은 "값이 비어 있습니다"를 채운 칸에서 지운다(setValue는 setError로 단 오류를 지우지 않는다).
    clearErrors(Object.keys(fields) as (keyof DirectOrderFormValues)[]);
    onChangeProduct(selected);
    recalcPrice(selected, '', getValues('orderTotalQuantity'));
    setPickerOpen(false);
  };

  // "선택 안 함"을 고르면 옵션 선택을 비운다 — 잘못 고른 옵션을 되돌릴 수 있어야 한다.
  const handleSelectOption = (value: string) => {
    const index = value === NO_OPTION ? '' : value;
    setValue('optionIndex', index);
    const combination = index === '' ? undefined : product?.option?.[Number(index)];
    setValue('orderOption', combination ? buildOptionLabel(combination) : '');
    clearErrors('orderOption');
    recalcPrice(product, index, getValues('orderTotalQuantity'));
  };

  // 고른 상품과 다른 코드를 직접 적으면 그 상품과의 연결을 끊는다 — 다른 상품의 판매가·옵션으로 금액을 계산하지 않게.
  const productCodeField = register('shopProductId', {
    onChange: (event) => {
      if (product && event.target.value !== product.productId) {
        onChangeProduct(null);
        setValue('optionIndex', '');
      }
    },
  });

  const quantityField = register('orderTotalQuantity', {
    onChange: (event) => recalcPrice(product, getValues('optionIndex'), event.target.value),
  });

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-[3px] rounded-full bg-primary" />
          <CardTitle className="text-sm">주문 상품</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-6">
        <div className="grid grid-cols-3 gap-4">
          <DirectOrderField name="shopProductId">
            <div className="flex gap-2">
              <Input id="shopProductId" {...productCodeField} placeholder="직접 입력 또는 상품 선택" />
              <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
                상품 선택
              </Button>
            </div>
          </DirectOrderField>
          <DirectOrderField name="orderProductName" className="col-span-2">
            <Input id="orderProductName" {...register('orderProductName')} />
          </DirectOrderField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DirectOrderField name="orderOption">
            {options.length > 0 && (
              <Controller
                control={control}
                name="optionIndex"
                render={({ field }) => (
                  <Select value={field.value === '' ? NO_OPTION : field.value} onValueChange={handleSelectOption}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="옵션 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_OPTION}>선택 안 함</SelectItem>
                      {options.map((combination, index) => (
                        <SelectItem key={index} value={String(index)}>
                          {buildOptionLabel(combination)}
                          {combination.optionPrice > 0 && ` (+${combination.optionPrice.toLocaleString()})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
            {/* 상품 옵션을 고르면 채워지고, 목록에 없는 옵션은 직접 적는다. */}
            <Input id="orderOption" {...register('orderOption')} />
          </DirectOrderField>
          <DirectOrderField name="orderTotalQuantity">
            <Input id="orderTotalQuantity" inputMode="numeric" {...quantityField} />
          </DirectOrderField>
          <DirectOrderField name="orderPrice">
            <Input id="orderPrice" inputMode="numeric" {...register('orderPrice')} />
          </DirectOrderField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DirectOrderField name="orderSubOption" className="col-span-2">
            <Input id="orderSubOption" {...register('orderSubOption')} />
          </DirectOrderField>
          <DirectOrderField name="orderSubTotalQuantity">
            <Input id="orderSubTotalQuantity" {...register('orderSubTotalQuantity')} />
          </DirectOrderField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DirectOrderField name="orderDeliveryType">
            <Controller
              control={control}
              name="orderDeliveryType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="orderDeliveryType" className="w-full">
                    <SelectValue placeholder="배송타입 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {DELIVERY_TYPE_OPTION.map(({ id, name }) => (
                      <SelectItem key={id} value={id}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </DirectOrderField>
          <DirectOrderField name="orderDeliveryPrice">
            <Input id="orderDeliveryPrice" inputMode="numeric" {...register('orderDeliveryPrice')} />
          </DirectOrderField>
          <DirectOrderField name="deliveryMessage">
            <Input id="deliveryMessage" {...register('deliveryMessage')} />
          </DirectOrderField>
        </div>
      </CardContent>
      <ProductPickerDialog open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={handleSelectProduct} />
    </Card>
  );
};
