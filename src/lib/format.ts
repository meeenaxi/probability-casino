const CURRENCY_LABEL =
  (import.meta.env.VITE_CURRENCY_LABEL as string | undefined) ?? 'credits'

/** Format an integer credit amount with the Indian grouping and a ₹ marker. */
export function credits(n: number): string {
  const rounded = Math.round(n)
  const sign = rounded < 0 ? '-' : ''
  const abs = Math.abs(rounded)
  return `${sign}₹${abs.toLocaleString('en-IN')}`
}

/** Signed version for profit/loss (always shows + or -). */
export function signedCredits(n: number): string {
  const rounded = Math.round(n)
  if (rounded === 0) return `₹0`
  const sign = rounded > 0 ? '+' : '-'
  return `${sign}₹${Math.abs(rounded).toLocaleString('en-IN')}`
}

export function currencyLabel(): string {
  return CURRENCY_LABEL
}

export function pct(n: number, digits = 1): string {
  if (!isFinite(n)) return '—'
  return `${(n * 100).toFixed(digits)}%`
}

export function compact(n: number): string {
  return n.toLocaleString('en-IN')
}

/** 1.234567 -> "1.2346" style, trimming trailing zeros sensibly. */
export function num(n: number, digits = 4): string {
  if (!isFinite(n)) return '—'
  return Number(n.toFixed(digits)).toString()
}
