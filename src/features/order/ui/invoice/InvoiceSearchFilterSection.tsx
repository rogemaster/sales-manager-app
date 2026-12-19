import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InvoiceDateFilter } from './components/InvoiceDateFilter';
import { InvoiceMallFilter } from './components/InvoiceMallFilter';
import { InvoiceStateFilter } from './components/InvoiceStateFilter';
import { InvoiceSearchInput } from './components/InvoiceSearchInput';

type Props = {
  confirmDiscard: (action: () => void) => void;
};

export const InvoiceSearchFilterSection = ({ confirmDiscard }: Props) => {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="h-4 w-[3px] rounded-full bg-primary" />
          <CardTitle className="text-sm">검색 및 필터</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="space-y-3">
          <div className="px-6 py-1">
            <InvoiceDateFilter />
          </div>
          <div className="px-6 py-1">
            <InvoiceMallFilter />
          </div>
          <div className="px-6 py-1">
            <InvoiceStateFilter />
          </div>
          <div className="px-6 py-1">
            <InvoiceSearchInput confirmDiscard={confirmDiscard} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
