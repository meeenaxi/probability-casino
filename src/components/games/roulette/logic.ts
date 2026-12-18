export const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])

// Physical European single-zero wheel order (clockwise from 0).
export const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]

export type Color = 'red' | 'black' | 'green'

export function colorOf(n: number): Color {
  if (n === 0) return 'green'
  return RED_NUMBERS.has(n) ? 'red' : 'black'
}

export type Bet =
  | { kind: 'red' | 'black' | 'odd' | 'even' | 'low' | 'high' }
  | { kind: 'dozen'; which: 1 | 2 | 3 }
  | { kind: 'column'; which: 1 | 2 | 3 }
  | { kind: 'straight'; n: number }

/** Total return multiplier (includes the stake). Profit = stake * (mult - 1). */
export function payoutMultiplier(bet: Bet): number {
  switch (bet.kind) {
    case 'straight':
      return 36 // 35:1
    case 'dozen':
    case 'column':
      return 3 // 2:1
    default:
      return 2 // 1:1
  }
}

export function betWins(bet: Bet, n: number): boolean {
  switch (bet.kind) {
    case 'red':
      return colorOf(n) === 'red'
    case 'black':
      return colorOf(n) === 'black'
    case 'odd':
      return n !== 0 && n % 2 === 1
    case 'even':
      return n !== 0 && n % 2 === 0
    case 'low':
      return n >= 1 && n <= 18
    case 'high':
      return n >= 19 && n <= 36
    case 'dozen':
      return n >= (bet.which - 1) * 12 + 1 && n <= bet.which * 12
    case 'column':
      return n !== 0 && n % 3 === bet.which % 3
    case 'straight':
      return n === bet.n
  }
}

export function winningCount(bet: Bet): number {
  switch (bet.kind) {
    case 'straight':
      return 1
    case 'dozen':
    case 'column':
      return 12
    default:
      return 18
  }
}

export function probability(bet: Bet): number {
  return winningCount(bet) / 37
}

export function betLabel(bet: Bet): string {
  switch (bet.kind) {
    case 'dozen':
      return `Dozen ${bet.which} (${(bet.which - 1) * 12 + 1}–${bet.which * 12})`
    case 'column':
      return `Column ${bet.which}`
    case 'straight':
      return `Straight up ${bet.n}`
    case 'low':
      return 'Low (1–18)'
    case 'high':
      return 'High (19–36)'
    default:
      return bet.kind.charAt(0).toUpperCase() + bet.kind.slice(1)
  }
}
