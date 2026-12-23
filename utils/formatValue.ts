const formatters = new Map<string, Intl.NumberFormat>();

export function formatValue(
  value: number,
  fractionDigits?: number,
  options?: Pick<Intl.NumberFormatOptions, 'style'>,
) {
  // Only a true 100% shows as 100%. Anything just below it stops at 99.99%.
  if (options?.style === 'percent') {
    if (value === 1) {
      fractionDigits = undefined;
    } else if (value < 1) {
      value = Math.min(value, 1 - 10 ** -((fractionDigits ?? 0) + 2));
    }
  }

  const key = `${fractionDigits ?? ''}|${options?.style ?? ''}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
      ...options,
    });
    formatters.set(key, formatter);
  }

  return formatter.format(value);
}
