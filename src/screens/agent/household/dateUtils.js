/**
 * formatDateInput
 *
 * Handles DD/MM/YYYY auto-formatting with correct backspace support.
 *
 * Logic:
 *   - Strip everything except digits
 *   - Limit to 8 digits max (DDMMYYYY)
 *   - Reinsert slashes after pos 2 and pos 4
 *   - Deletion detection: if new value is shorter than previous and ends
 *     with a slash, strip that slash so the user isn't stuck
 *
 * Usage:
 *   onChange={v => setSomeDateField(formatDateInput(v, prevValue))}
 *   Pass the previous value as second arg so backspace works correctly.
 */
export const formatDateInput = (value, prev = '') => {
  const rawNew  = String(value  || '').replace(/\D/g, '');
  const rawPrev = String(prev   || '').replace(/\D/g, '');

  // Detect backspace: new value is shorter
  const isDeleting = value.length < prev.length;

  // If deleting and the last char of new value is a slash, drop one digit too
  // e.g. "12/0" → user presses back → becomes "12/" → we turn it into "12"
  const digits = isDeleting && value.endsWith('/') && rawNew.length === rawPrev.length
    ? rawNew.slice(0, -1)
    : rawNew.slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};
