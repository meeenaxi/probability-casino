// Shared, framework-free probability helpers used across games, the lab and the
// dealer. Everything here is deterministic maths — no randomness.

/** Expected value of a single bet of `stake` that returns `stake * payoutMultiplier`
 *  (total returned, including the stake) with probability `p`, else 0.
 *  Returns the expected NET change per unit staked. */
export function expectedValuePerUnit(p: number, payoutMultiplier: number): number {
  // win: gain (payoutMultiplier - 1); lose: -1
  return p * (payoutMultiplier - 1) + (1 - p) * -1
}

/** House edge = -EV per unit staked (fraction of each stake the house keeps on average). */
export function houseEdge(p: number, payoutMultiplier: number): number {
  return -expectedValuePerUnit(p, payoutMultiplier)
}

/** The fair (zero-edge) total-return multiplier for probability p. */
export function fairMultiplier(p: number): number {
  return p > 0 ? 1 / p : 0
}

// ---- Dice combinatorics (two fair d6) ----

/** Number of (ordered) outcomes out of 36 that produce each sum 2..12. */
export const DICE_SUM_COMBOS: Record<number, number> = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 5,
  9: 4,
  10: 3,
  11: 2,
  12: 1,
}

export function diceSumProbability(sum: number): number {
  return (DICE_SUM_COMBOS[sum] ?? 0) / 36
}

// ---- Combinatorics ----

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
]

/** Natural log of the Gamma function, via the Lanczos approximation. */
export function lnGamma(z: number): number {
  if (z < 0.5) {
    // reflection formula for the left half-plane
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z)
  }
  z -= 1
  let x = LANCZOS[0]
  for (let i = 1; i < LANCZOS.length; i++) x += LANCZOS[i] / (z + i)
  const t = z + LANCZOS.length - 1.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}

/** Natural log of n! = ln(Γ(n+1)). */
export function factorialLn(n: number): number {
  return lnGamma(n + 1)
}

/** Probability that, among `k` people, at least two share a birthday (365-day year). */
export function birthdayCollision(k: number, days = 365): number {
  if (k < 2) return 0
  if (k > days) return 1
  // P(no collision) = 365! / ((365-k)! * 365^k), computed in log space.
  const lnNoCollision = factorialLn(days) - factorialLn(days - k) - k * Math.log(days)
  return 1 - Math.exp(lnNoCollision)
}

// ---- Card helpers ----
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const
export const SUITS = ['♠', '♥', '♦', '♣'] as const
export type Rank = (typeof RANKS)[number]
export type Suit = (typeof SUITS)[number]

/** Rank value for higher/lower comparisons (Ace low = 1 … King = 13). */
export function rankValue(rank: Rank): number {
  return RANKS.indexOf(rank) + 1
}

export interface Card {
  rank: Rank
  suit: Suit
  red: boolean
}

export function buildDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit, red: suit === '♥' || suit === '♦' })
    }
  }
  return deck
}
