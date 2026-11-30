import React, { useRef, useImperativeHandle } from 'react';
import { formatVndInputOnChange, isFreeTextPriceString } from '../lib/priceFormat';

export interface VndPriceInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: string;
  onValueChange: (nextValue: string) => void;
}

/**
 * Controlled text input that auto-formats numeric entries as `x.xxx.xxxđ`
 * with digit-preserving caret placement, while still allowing free-text price templates.
 */
export const VndPriceInput = React.forwardRef<HTMLInputElement, VndPriceInputProps>(
  ({ value, onValueChange, ...rest }, ref) => {
    const innerRef = useRef<HTMLInputElement | null>(null);

    useImperativeHandle(ref, () => innerRef.current as HTMLInputElement);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputEl = e.target;
      const nextRaw = inputEl.value;
      const rawCaret = inputEl.selectionStart ?? nextRaw.length;
      const digitsBeforeCaret = nextRaw.slice(0, rawCaret).replace(/\D/g, '').length;

      const formatted = formatVndInputOnChange(value, nextRaw);
      onValueChange(formatted);

      if (formatted && !isFreeTextPriceString(formatted) && formatted.endsWith('đ')) {
        const totalDigits = formatted.replace(/\D/g, '').length;
        const targetDigits = Math.min(digitsBeforeCaret, totalDigits);

        requestAnimationFrame(() => {
          const el = innerRef.current;
          if (!el || document.activeElement !== el) return;

          if (targetDigits === 0) {
            el.setSelectionRange(0, 0);
            return;
          }

          let seen = 0;
          let nextCaret = formatted.length - 1;
          for (let i = 0; i < formatted.length; i++) {
            if (/\d/.test(formatted[i])) {
              seen++;
              if (seen === targetDigits) {
                nextCaret = i + 1;
                break;
              }
            }
          }
          el.setSelectionRange(nextCaret, nextCaret);
        });
      }
    };

    return (
      <input
        {...rest}
        ref={innerRef}
        type="text"
        value={value}
        onChange={handleChange}
      />
    );
  }
);

VndPriceInput.displayName = 'VndPriceInput';
