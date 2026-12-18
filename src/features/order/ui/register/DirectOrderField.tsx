'use client';

import { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { getOrderExcelField } from '@/features/orderExcelForm/constant/orderExcelField.constant';
import { DirectOrderFormValues } from '../../util/directOrderForm';

type Props = {
  name: keyof DirectOrderFormValues;
  /** 생략하면 주문 필드 정본(ORDER_EXCEL_FIELDS)의 라벨·필수 여부를 쓴다. */
  label?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

/** 라벨 + 입력 + 인라인 오류. 필수 표시는 엑셀과 같은 정본에서 읽는다 — 화면만 필수가 따로 바뀌지 않게. */
export const DirectOrderField = ({ name, label, required, className, children }: Props) => {
  const {
    formState: { errors },
  } = useFormContext<DirectOrderFormValues>();
  const field = getOrderExcelField(name);
  const text = label ?? field?.label ?? name;
  const isRequired = required ?? field?.required ?? false;
  const message = errors[name]?.message;

  return (
    <div className={className ? `space-y-2 ${className}` : 'space-y-2'}>
      <Label htmlFor={name}>
        {text} {isRequired && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {message && <p className="text-xs text-destructive">{message}</p>}
    </div>
  );
};
