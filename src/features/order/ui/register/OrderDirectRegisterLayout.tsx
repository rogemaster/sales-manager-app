'use client';

import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { useAlert } from '@/hooks/useAlert';
import { getErrorMessage } from '@/shared/utils/errorMessage';
import { DEFAULT_EXCEL_FORM_ID } from '@/features/orderExcelForm/constant/orderExcelForm.constant';
import { OrderFieldError, validateOrderRowFields } from '@/features/orderExcelForm/util/orderExcelRow';
import { Product } from '@/features/products/types/product.types';
import { OrderFieldErrorsError } from '../../api/createOrder';
import { useCreateOrder } from '../../api/useCreateOrder';
import { createDirectOrderDefaults, DirectOrderFormValues, toDirectOrderInput } from '../../util/directOrderForm';
import { fillShopOrderNumber } from '../../util/orderCreate';
import { DirectOrderMallSection } from './DirectOrderMallSection';
import { DirectOrderPartySection } from './DirectOrderPartySection';
import { DirectOrderProductSection } from './DirectOrderProductSection';

// 화면 검증용 임시 번호 — 비어 있으면 서버가 주문번호로 채우므로 화면에서는 "필수 누락"으로 보지 않는다.
const PENDING_SHOP_ORDER_NUMBER = 'PENDING';

/**
 * 주문 직접 등록 — 전화·카톡·건별 주문을 엑셀폼 몰로 1건씩 넣는다(2026-12-18 사용자).
 * 검증은 엑셀 등록과 같은 validateOrderRowFields를 화면과 서버가 같이 쓴다.
 */
export const OrderDirectRegisterLayout = () => {
  const { showAlert } = useAlert();
  const form = useForm<DirectOrderFormValues>({
    defaultValues: createDirectOrderDefaults(DEFAULT_EXCEL_FORM_ID, new Date()),
  });
  const [product, setProduct] = useState<Product | null>(null);
  const { mutate, isPending } = useCreateOrder();

  const showFieldErrors = (fieldErrors: OrderFieldError[]) =>
    fieldErrors.forEach(({ key, reason }) => form.setError(key, { message: reason }));

  const handleSubmit = form.handleSubmit((values) => {
    form.clearErrors();
    const { formId, order } = toDirectOrderInput(values);
    const checked = validateOrderRowFields(fillShopOrderNumber(order, PENDING_SHOP_ORDER_NUMBER));
    if (!checked.ok) {
      showFieldErrors(checked.fieldErrors);
      return;
    }

    mutate(
      { formId, order },
      {
        onSuccess: ({ orderNumber }) => {
          showAlert({ type: 'success', message: `주문이 등록되었습니다. (주문번호 ${orderNumber})` });
          // 다음 주문을 바로 이어서 입력한다 — 쇼핑몰 선택은 유지, 결제일은 다시 현재 시각.
          form.reset(createDirectOrderDefaults(values.formId, new Date()));
          setProduct(null);
        },
        onError: (error) => {
          if (error instanceof OrderFieldErrorsError) showFieldErrors(error.fieldErrors);
          else showAlert({ type: 'error', message: getErrorMessage(error, '주문 등록 실패') });
        },
      },
    );
  });

  return (
    <>
      <FormProvider {...form}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">주문 직접 등록</h1>
            <p className="text-muted-foreground">
              전화·카톡 등으로 받은 주문을 1건씩 등록하세요. 쇼핑몰주문번호를 비우면 주문번호로 자동 생성됩니다.
            </p>
          </div>
          <DirectOrderMallSection />
          <DirectOrderProductSection product={product} onChangeProduct={setProduct} />
          <DirectOrderPartySection />
          <div className="flex justify-end">
            <Button type="submit" disabled={isPending}>
              {isPending ? '등록 중…' : '등록'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </>
  );
};
