import { useAtom } from 'jotai';
import { orderStatusAtom } from '@/features/order/store/invoice.store';
import { INVOICE_STATUS_FILTER } from '@/features/order/constant/status.constants';
import { ALL_FILTER_OPTION } from '@/shared/constant/filter.constant';
import { FilterSelect } from '@/components/common/FilterSelect';

export const InvoiceStateFilter = () => {
  const [orderStatus, setOrderStatus] = useAtom(orderStatusAtom);

  return (
    <FilterSelect
      label="주문 상태"
      divClassName="flex items-center gap-4"
      labelClassName="w-20 text-right"
      value={orderStatus}
      onValueChange={setOrderStatus}
      options={INVOICE_STATUS_FILTER}
      allOption={ALL_FILTER_OPTION}
    />
  );
};
