export interface SlotSymbol {
  id: number
  glyph: string
  name: string
  weight: number
  color: string
}

// Weights sum to 100, so each symbol's probability per reel is weight / 100.
export const SYMBOLS: SlotSymbol[] = [
  { id: 0, glyph: '🍋', name: 'Lemon', weight: 30, color: '#e7c766' },
  { id: 1, glyph: '🍒', name: 'Cherry', weight: 25, color: '#c62332' },
  { id: 2, glyph: '🔔', name: 'Bell', weight: 20, color: '#f5d77a' },
  { id: 3, glyph: '⭐', name: 'Star', weight: 14, color: '#8fd3b6' },
  { id: 4, glyph: '💎', name: 'Diamond', weight: 8, color: '#7cc5ff' },
  { id: 5, glyph: '7️⃣', name: 'Seven', weight: 3, color: '#ff8da1' },
]

export const WEIGHTS = SYMBOLS.map((s) => s.weight)
export const TOTAL_WEIGHT = WEIGHTS.reduce((a, b) => a + b, 0)

const CHERRY = 1

/** Three-of-a-kind total-return multiplier, indexed by symbol id. */
export const THREE_PAY: Record<number, number> = {
  0: 5, // lemons
  1: 10, // cherries
  2: 15, // bells
  3: 40, // stars
  4: 200, // diamonds
  5: 500, // sevens
}
export const TWO_CHERRY_PAY = 2

export interface SpinResult {
  type: string
  payout: number // total return multiplier (0 = loss)
}

export function evaluate(reels: number[]): SpinResult {
  const [a, b, c] = reels
  if (a === b && b === c) {
    return { type: `Three ${SYMBOLS[a].name}s`, payout: THREE_PAY[a] }
  }
  const cherries = reels.filter((r) => r === CHERRY).length
  if (cherries === 2) return { type: 'Two Cherries', payout: TWO_CHERRY_PAY }
  return { type: 'No win', payout: 0 }
}

function p(sym: number): number {
  return SYMBOLS[sym].weight / TOTAL_WEIGHT
}

/** Exact return-to-player, computed from the paytable and symbol weights. */
export function computeRTP(): number {
  let rtp = 0
  for (const s of SYMBOLS) rtp += p(s.id) ** 3 * THREE_PAY[s.id]
  const pc = p(CHERRY)
  const pTwoCherry = 3 * pc * pc * (1 - pc) // exactly two of three reels are cherries
  rtp += pTwoCherry * TWO_CHERRY_PAY
  return rtp
}

export interface PaytableRow {
  combo: string
  glyph: string
  probability: number
  pays: number // total return multiplier
}

export function paytable(): PaytableRow[] {
  const rows: PaytableRow[] = SYMBOLS.slice()
    .reverse()
    .map((s) => ({
      combo: `${s.name} × 3`,
      glyph: s.glyph.repeat(3),
      probability: p(s.id) ** 3,
      pays: THREE_PAY[s.id],
    }))
  const pc = p(CHERRY)
  rows.push({
    combo: 'Cherry × 2',
    glyph: '🍒🍒',
    probability: 3 * pc * pc * (1 - pc),
    pays: TWO_CHERRY_PAY,
  })
  return rows
}
