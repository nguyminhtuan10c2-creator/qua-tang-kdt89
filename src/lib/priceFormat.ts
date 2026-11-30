/**
 * Utilities for formatting Vietnamese Dong (VND) prices as `x.xxx.xxxđ`
 * while preserving non-numeric template strings like `[Giá thợ ưu đãi]` or `[Liên hệ Sale]`.
 */

export function formatVndDots(digits: string): string {
  if (!digits) return '';
  const clean = digits.replace(/^0+(?=\d)/, '');
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function isFreeTextPriceString(val: string): boolean {
  const trimmed = (val || '').trim();
  if (!trimmed) return false;
  // Strip trailing currency markers, spaces, dots, commas; if any letter or bracket/symbol remains, it's free text.
  const stripped = trimmed.replace(/[đĐ₫.,\s]/g, '');
  if (!stripped) return false;
  return /[^0-9]/.test(stripped);
}

/**
 * Formats live input changes into `x.xxx.xxxđ` whenever the user is entering numeric VND values,
 * handles Backspace when the cursor sits after the trailing `đ`, and leaves free-text templates intact.
 */
export function formatVndInputOnChange(prevValue: string, nextRawValue: string): string {
  if (nextRawValue === '' || nextRawValue.trim() === '') {
    return '';
  }

  if (isFreeTextPriceString(nextRawValue)) {
    return nextRawValue;
  }

  // If user pressed Backspace when cursor was at the very end after 'đ'
  if (prevValue.endsWith('đ') && nextRawValue === prevValue.slice(0, -1)) {
    const digits = nextRawValue.replace(/\D/g, '');
    if (digits.length <= 1) {
      return '';
    }
    return `${formatVndDots(digits.slice(0, -1))}đ`;
  }

  const digits = nextRawValue.replace(/\D/g, '');
  if (!digits) {
    return '';
  }

  return `${formatVndDots(digits)}đ`;
}

/**
 * Normalizes stored/display price strings so pure numeric values always show `x.xxx.xxxđ`
 * (e.g. `"1.400.000"` -> `"1.400.000đ"`, `"450000"` -> `"450.000đ"`), while leaving
 * free-text notes like `"[Liên hệ Sale]"` or `"~1.250k"` unchanged.
 */
export function normalizePriceStringVnd(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (isFreeTextPriceString(trimmed)) {
    return trimmed;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return trimmed;
  return `${formatVndDots(digits)}đ`;
}
