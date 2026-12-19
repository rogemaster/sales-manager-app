// db를 import하지 않는다 — 테스트에 DATABASE_URL이 필요 없게.

const MAX_CAUSE_DEPTH = 5;

/** Postgres 오류 코드(SQLSTATE) 판별. drizzle은 드라이버 오류를 `cause`로 감싸 던지므로 사슬을 따라간다(uniqueViolation.ts와 같은 방식). */
export const hasPgErrorCode = (error: unknown, code: string): boolean => {
  let current: unknown = error;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth++) {
    if (typeof current !== 'object' || current === null) return false;
    const { code: currentCode, cause } = current as { code?: unknown; cause?: unknown };
    if (currentCode === code) return true;
    current = cause;
  }
  return false;
};
