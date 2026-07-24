/**
 * parseDateParts — split a DD/MM/YYYY string into {dd, mm, yyyy}
 */
export const parseDateParts = (value = '') => {
  const parts = String(value).split('/');
  return {
    dd:   parts[0] || '',
    mm:   parts[1] || '',
    yyyy: parts[2] || '',
  };
};

/**
 * buildDateString — join parts back to DD/MM/YYYY (skips empty parts)
 */
export const buildDateString = (dd = '', mm = '', yyyy = '') => {
  if (!dd && !mm && !yyyy) return '';
  const parts = [dd, mm, yyyy].filter((_, i) => i === 0 ? dd : i === 1 ? mm : yyyy);
  return [dd, mm, yyyy].join('/').replace(/\/+$/, '');
};

/**
 * validateDateParts — returns error string or null
 */
export const validateDateParts = (dd, mm, yyyy) => {
  const d = parseInt(dd, 10);
  const m = parseInt(mm, 10);
  const y = parseInt(yyyy, 10);
  if (dd  && (isNaN(d) || d < 1 || d > 31))  return 'Day must be 1–31';
  if (mm  && (isNaN(m) || m < 1 || m > 12))  return 'Month must be 1–12';
  if (yyyy && (isNaN(y) || y < 1900 || y > new Date().getFullYear())) return 'Enter a valid year';
  return null;
};
