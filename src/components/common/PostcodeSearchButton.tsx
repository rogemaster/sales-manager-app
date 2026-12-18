'use client';

import Script from 'next/script';
import { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { useAlert } from '@/hooks/useAlert';
import { PostcodeResult, useDaumPostcode } from '@/hooks/useDaumPostcode';

const DAUM_POSTCODE_SCRIPT_URL = '//t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

type Props = {
  onComplete: (result: PostcodeResult) => void;
  size?: ComponentProps<typeof Button>['size'];
};

/**
 * [주소검색] 버튼. 다음 우편번호 스크립트 로드와 검색 창 열기를 이 컴포넌트 하나가 맡는다 —
 * 화면마다 <Script>와 hook을 따로 두면 한쪽을 빠뜨린 화면의 버튼이 아무 반응 없이 죽는다(2026-12-18).
 * 같은 src의 <Script>는 next/script가 한 번만 받으므로 버튼이 여러 개여도 중복 로드되지 않는다.
 */
export const PostcodeSearchButton = ({ onComplete, size }: Props) => {
  const { showAlert } = useAlert();
  const { openPostcode } = useDaumPostcode(onComplete);

  const handleClick = () => {
    // 스크립트를 아직 받는 중이거나 받지 못했으면 조용히 넘어가지 않고 알린다.
    if (!window.daum?.Postcode) {
      showAlert({
        type: 'warning',
        message: '주소 검색을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    }
    openPostcode();
  };

  return (
    <>
      <Script src={DAUM_POSTCODE_SCRIPT_URL} />
      <Button type="button" variant="outline" size={size} onClick={handleClick}>
        주소검색
      </Button>
    </>
  );
};
