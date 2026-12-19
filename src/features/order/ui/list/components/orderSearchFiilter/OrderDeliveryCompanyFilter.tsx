import { useAtom } from 'jotai';
import { deliveryCompanyAtom } from '@/features/order/store/search.store';
import { DELIVERY_COMPANY } from '@/shared/constant/delivery.constant';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { FilterSelect } from '@/components/common/FilterSelect';

export const OrderDeliveryCompanyFilter = () => {
  const [deliveryCompany, setDeliveryCompany] = useAtom(deliveryCompanyAtom);

  return (
    <FilterSelect
      label="택배사"
      divClassName="flex items-center gap-4"
      labelClassName="w-20 text-right"
      triggerClassName="w-36"
      value={deliveryCompany}
      onValueChange={setDeliveryCompany}
      options={DELIVERY_COMPANY}
      allOption={ALL_FILTER_OPTION}
    />
  );
};
