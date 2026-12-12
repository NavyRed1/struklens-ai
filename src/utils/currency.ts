const ZERO_DECIMAL_CURRENCIES = new Set(['IDR', 'JPY', 'KRW', 'VND']);

export function formatMoney(amount: number, currency = 'IDR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = (currency || 'IDR').toUpperCase();

  if (code === 'IDR') {
    const rounded = Math.round(safeAmount);
    const formatted = new Intl.NumberFormat('id-ID', {
      maximumFractionDigits: 0,
    }).format(rounded);
    return `Rp ${formatted}`;
  }

  const zeroDecimal = ZERO_DECIMAL_CURRENCIES.has(code);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: zeroDecimal ? 0 : 2,
      maximumFractionDigits: zeroDecimal ? 0 : 2,
    }).format(zeroDecimal ? Math.round(safeAmount) : safeAmount);
  } catch {
    return `${code} ${safeAmount.toLocaleString('en-US', {
      maximumFractionDigits: zeroDecimal ? 0 : 2,
    })}`;
  }
}

export function roundCurrency(amount: number, currency = 'IDR'): number {
  const code = (currency || 'IDR').toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
    return Math.round(amount);
  }
  return Math.round(amount * 100) / 100;
}
