import {parseDateParts, buildDateString, validateDateParts} from '../dateUtils';

describe('parseDateParts', () => {
  it('splits DD/MM/YYYY into parts', () => {
    const {dd, mm, yyyy} = parseDateParts('12/06/1990');
    expect(dd).toBe('12');
    expect(mm).toBe('06');
    expect(yyyy).toBe('1990');
  });

  it('handles empty string', () => {
    const {dd, mm, yyyy} = parseDateParts('');
    expect(dd).toBe('');
    expect(mm).toBe('');
    expect(yyyy).toBe('');
  });
});

describe('buildDateString', () => {
  it('joins parts into DD/MM/YYYY', () => {
    expect(buildDateString('12', '06', '1990')).toBe('12/06/1990');
  });

  it('returns empty string when all parts empty', () => {
    expect(buildDateString('', '', '')).toBe('');
  });
});

describe('validateDateParts', () => {
  it('returns null for valid date', () => {
    expect(validateDateParts('15', '06', '1990')).toBeNull();
  });

  it('returns error for invalid day', () => {
    expect(validateDateParts('32', '06', '1990')).toBeTruthy();
  });

  it('returns error for invalid month', () => {
    expect(validateDateParts('15', '13', '1990')).toBeTruthy();
  });
});
