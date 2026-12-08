// 전화번호 포맷 변환
export const phoneNumberFormatter = (phoneNumber: string) => {
  // 12자리는 안심번호(0503-1234-5678) — 엑셀 주문은 하이픈 없이 들어올 수 있다.
  if (phoneNumber.length === 12) return phoneNumber.replace(/(\d{4})(\d{4})(\d{4})/, '$1-$2-$3');
  if (phoneNumber.length < 11) {
    return phoneNumber.replace(/(\d{2})(\d{4})(\d{4})/, '$1-$2-$3');
  }
  return phoneNumber.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
};
