'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PostcodeSearchButton } from '@/components/common/PostcodeSearchButton';
import { formatPhone } from '@/shared/utils/phone';
import { DirectOrderFormValues } from '../../util/directOrderForm';
import { DirectOrderField } from './DirectOrderField';

type Party = 'order' | 'payee';

const PARTY_FIELDS = (party: Party) =>
  ({
    name: `${party}Name`,
    phone: `${party}PhoneNumber`,
    zip: `${party}ZipCode`,
    address: `${party}Address`,
    detail: `${party}DetailAddress`,
  }) as const;

const PartyCard = ({ party, title, extra }: { party: Party; title: string; extra?: React.ReactNode }) => {
  const { register, setValue } = useFormContext<DirectOrderFormValues>();
  const keys = PARTY_FIELDS(party);
  const phoneField = register(keys.phone, {
    onChange: (event) => setValue(keys.phone, formatPhone(event.target.value)),
  });

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-4 w-[3px] rounded-full bg-primary" />
            <CardTitle className="text-sm">{title}</CardTitle>
          </div>
          {extra}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-6">
        <div className="grid grid-cols-2 gap-4">
          <DirectOrderField name={keys.name}>
            <Input id={keys.name} {...register(keys.name)} />
          </DirectOrderField>
          <DirectOrderField name={keys.phone}>
            <Input id={keys.phone} inputMode="tel" placeholder="010-0000-0000" {...phoneField} />
          </DirectOrderField>
        </div>
        <DirectOrderField name={keys.zip}>
          <div className="flex gap-2">
            <Input id={keys.zip} {...register(keys.zip)} className="flex-1" />
            <PostcodeSearchButton
              onComplete={({ zipCode, address }) => {
                setValue(keys.zip, zipCode, { shouldValidate: true });
                setValue(keys.address, address, { shouldValidate: true });
              }}
            />
          </div>
        </DirectOrderField>
        <DirectOrderField name={keys.address}>
          <Input id={keys.address} {...register(keys.address)} />
        </DirectOrderField>
        <DirectOrderField name={keys.detail}>
          <Input id={keys.detail} {...register(keys.detail)} />
        </DirectOrderField>
      </CardContent>
    </Card>
  );
};

/**
 * 주문자·수취인. 우편번호·주소는 검색으로 채우거나 직접 적는다(2026-12-18 사용자 — 검색 스크립트가 안 떠도 입력할 수 있게).
 * "주문자와 동일"은 켜는 순간 주문자 5칸을 수취인에 한 번 복사한다 — 이후 수취인 칸은 따로 고칠 수 있다.
 */
export const DirectOrderPartySection = () => {
  const { control, getValues, setValue } = useFormContext<DirectOrderFormValues>();

  const copyOrdererToPayee = () => {
    const from = PARTY_FIELDS('order');
    const to = PARTY_FIELDS('payee');
    (Object.keys(from) as (keyof typeof from)[]).forEach((part) =>
      setValue(to[part], getValues(from[part]), { shouldValidate: true }),
    );
  };

  const sameAsOrderer = (
    <Controller
      control={control}
      name="sameAsOrderer"
      render={({ field }) => (
        <div className="flex items-center gap-2">
          <Checkbox
            id="sameAsOrderer"
            checked={field.value}
            onCheckedChange={(checked) => {
              field.onChange(checked === true);
              if (checked === true) copyOrdererToPayee();
            }}
          />
          <Label htmlFor="sameAsOrderer">주문자와 동일</Label>
        </div>
      )}
    />
  );

  return (
    <div className="grid grid-cols-2 gap-6">
      <PartyCard party="order" title="주문자 정보" />
      <PartyCard party="payee" title="수취인 정보" extra={sameAsOrderer} />
    </div>
  );
};
