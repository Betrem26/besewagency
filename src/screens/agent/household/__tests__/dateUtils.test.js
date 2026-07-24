import {formatDateInput} from '../dateUtils';

describe('formatDateInput', () => {
  it('formats day and month as the user types', () => {
    expect(formatDateInput('1')).toBe('1');
    expect(formatDateInput('12')).toBe('12');
    expect(formatDateInput('1212')).toBe('12/12');
  });

  it('adds the year and keeps the date in DD/MM/YYYY format', () => {
    expect(formatDateInput('12122006')).toBe('12/12/2006');
    expect(formatDateInput('31122024')).toBe('31/12/2024');
  });
});
