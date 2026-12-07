'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { PRODUCT_INFO_DISC_CATEGORY, PRODUCT_INFO_DISC_TYPES } from '../../../constant/informationDisclosure.constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { InfoDisclosureField, Product } from '@/features/products/types/product.types';
import { emptyDisclosureFields, isBlankDisclosureValue } from '@/features/products/util/disclosureRule';

export const ProductInformationDisclosureSection = () => {
  const {
    register,
    setValue,
    getValues,
    clearErrors,
    formState: { errors },
    watch,
    control,
  } = useFormContext<Product>();

  const selectedKey = watch('informationDisclosure.key');

  const handleProductInfoTypeChange = (value: string) => {
    const infoDisc = PRODUCT_INFO_DISC_CATEGORY[value];
    setValue('informationDisclosure.id', infoDisc.id);
    setValue('informationDisclosure.name', infoDisc.name);
    // 종류를 바꾸는 것은 고시를 새로 작성하는 것이다. 이전 종류의 값이 남으면 저장되고 외부몰 전송에도 실린다.
    // 객체 통째 setValue는 비제어 input의 화면 값을 갱신하지 않아, 같은 key를 쓰는 종류(예: 의류→신발의 material)로
    // 바꾸면 이전 글자가 화면에만 남는다. 항목별로 먼저 비워 화면을 갱신한 뒤, 새 종류의 빈 값으로 객체를 바꾼다
    // (이전 종류에만 있던 key는 여기서 빠진다). 빈 객체가 아니라 빈 문자열 맵이어야 하는 이유는 emptyDisclosureFields 참고.
    Object.keys(getValues('informationDisclosure.fields') ?? {}).forEach((key) =>
      setValue(`informationDisclosure.fields.${key}`, ''),
    );
    setValue('informationDisclosure.fields', emptyDisclosureFields(value));
    // 같은 key를 쓰는 종류로 바꾸면 이전 종류에서 난 "입력하세요" 문구가 새 종류 칸에 그대로 남는다.
    clearErrors('informationDisclosure.fields');
  };

  // 공백만 있는 값도 빈 값이다. 서버(findInformationDisclosureViolation)와 같은 기준이다.
  const requiredRule = (field: InfoDisclosureField) => ({
    validate: (value: unknown) =>
      !field.required || !isBlankDisclosureValue(value) || `${field.label}을(를) 입력하세요.`,
  });

  return (
    <Card className="overflow-hidden lg:col-span-2">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-[3px] rounded-full bg-primary" />
          <div>
            <CardTitle className="text-sm">상품정보고시</CardTitle>
            <CardDescription className="mt-0.5">전자상거래법에 따른 상품정보를 입력하세요.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-6">
          {/* 상품정보고시 종류 선택 */}
          <div className="space-y-2">
            <Label htmlFor="productInfoType">상품정보고시 종류 *</Label>
            <Controller
              name="informationDisclosure.key"
              control={control}
              rules={{ required: '상품정보고시를 선택해주세요.' }}
              render={({ field, fieldState }) => (
                <>
                  <Select
                    value={field.value ?? ''}
                    onValueChange={(value) => {
                      field.onChange(value);
                      handleProductInfoTypeChange(value);
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="상품정보고시 종류를 선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PRODUCT_INFO_DISC_TYPES).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          {config.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldState.error && <p className="text-red-500 text-sm">{fieldState.error.message}</p>}
                </>
              )}
            />
          </div>

          {/* 선택된 종류에 따른 입력 필드들 */}
          {selectedKey && (
            <div className="border-t pt-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {PRODUCT_INFO_DISC_TYPES[selectedKey].fields.map((field) => (
                  <div key={field.key} className={field.type === 'textarea' ? 'md:col-span-2 lg:col-span-3' : ''}>
                    <div className="space-y-2">
                      <Label htmlFor={field.key}>
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </Label>
                      {field.type && field.type === 'textarea' ? (
                        <>
                          <Textarea
                            id={field.key}
                            placeholder={`${field.placeholder ?? field.label}`}
                            rows={3}
                            {...register(`informationDisclosure.fields.${field.key}`, requiredRule(field))}
                          />
                          {errors.informationDisclosure?.fields?.[field.key] && (
                            <p className="text-red-500 text-sm">
                              {errors.informationDisclosure.fields[field.key]?.message}
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <Input
                            id={field.key}
                            type={field.type}
                            placeholder={`${field.placeholder ?? field.label}`}
                            {...register(`informationDisclosure.fields.${field.key}`, requiredRule(field))}
                          />
                          {errors.informationDisclosure?.fields?.[field.key] && (
                            <p className="text-red-500 text-sm">
                              {errors.informationDisclosure.fields[field.key]?.message}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
