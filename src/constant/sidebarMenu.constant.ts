import { HomeIcon, PackageIcon, ShoppingCart, StoreIcon, UserCog } from 'lucide-react';
import { MenuInterface } from '@/types/sidebar.type';

export const GLOBAL_SIDEBAR_MENU: MenuInterface[] = [
  {
    title: '홈',
    url: '/',
    icon: HomeIcon,
  },
  {
    title: '상품관리',
    url: '/products',
    icon: PackageIcon,
    items: [
      {
        title: '상품목록',
        url: '/products/list',
      },
      {
        title: '상품등록',
        url: '/products/create',
      },
      {
        title: '상품대량등록',
        url: '/products/bulk',
      },
    ],
  },
  {
    title: '쇼핑몰관리',
    url: '/shopping',
    icon: StoreIcon,
    items: [
      {
        title: '쇼핑몰 계정관리',
        url: '/shopping/accounts',
      },
      {
        title: '쇼핑몰 정보설정',
        url: '/shopping/settings',
      },
      {
        title: '쇼핑몰 상품등록',
        url: '/shopping/register',
      },
      {
        title: '쇼핑몰 연동상품',
        url: '/shopping/linked-products',
      },
    ],
  },
  {
    title: '주문관리',
    url: '/order',
    icon: ShoppingCart,
    items: [
      {
        title: '주문수집',
        url: '/order/collect',
      },
      {
        title: '주문목록',
        url: '/order/list',
      },
      {
        title: '송장등록',
        url: '/order/invoice',
      },
      {
        title: '주문 직접 등록',
        url: '/order/register',
      },
      {
        title: '주문 엑셀 관리',
        url: '/order/create',
      },
    ],
  },
  {
    title: '계정관리',
    url: '/account',
    icon: UserCog,
    items: [
      {
        title: '사용자관리',
        url: '/account/user',
      },
    ],
  },
];
