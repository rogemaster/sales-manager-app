import { describe, expect, it } from 'vitest';
import { isUniqueViolation } from './uniqueViolation';

describe('isUniqueViolation', () => {
  it('finds the constraint through the cause chain', () =>
    expect(isUniqueViolation({ cause: { code: '23505', constraint: 'idx_a' } }, 'idx_a')).toBe(true));

  it('ignores other constraints', () =>
    expect(isUniqueViolation({ code: '23505', constraint: 'idx_b' }, 'idx_a')).toBe(false));

  it('ignores non-unique errors', () =>
    expect(isUniqueViolation({ code: '23503', constraint: 'idx_a' }, 'idx_a')).toBe(false));
});
