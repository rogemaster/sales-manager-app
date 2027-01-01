import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
        secondary: 'border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
        destructive:
          'border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        outline: 'text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
        waitSale: 'bg-green-600 px-2 py-1 text-xs font-medium text-white inset-ring inset-ring-green-600',
        onSale: 'border-transparent bg-blue-600 text-primary-foreground [a&]:hover:bg-primary/90',
        soldOut:
          'border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        saleDisc: 'border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
        newOrder: 'bg-sky-500 hover:bg-sky-600',
        confirmedOrder: 'bg-lime-500 hover:bg-lime-600',
        invoiceRegister: 'bg-indigo-500 hover:bg-blue-600',
        invoiceComplete: 'bg-blue-900 hover:bg-blue-950',
        // 취소는 진행 중(흰 바탕)과 완료(빨간 바탕)를 색으로 구분한다 — 파란 바탕이면 신규주문과 헷갈린다.
        cancelInProgress: 'border-red-600 bg-white text-black',
        cancelComplete: 'border-red-600 bg-red-600 text-white',
        exchangeOrder: 'bg-yellow-500 hover:bg-yellow-600',
        returnOrder: 'bg-purple-500 hover:bg-purple-600',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'span';

  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
