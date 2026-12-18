// Blackjack rules + an exact (infinite-deck) strategy solver.
//
// House rules used throughout the app:
//   • 6-deck shoe, reshuffled when ~25% remains
//   • Dealer stands on ALL 17s (including soft 17)
//   • Blackjack pays 3:2 · dealer peeks for blackjack
//   • Double down on any first two cards · no split, insurance or surrender
import { rankValue, buildDeck, type Card } from '../../../lib/probability'
import { shuffle } from '../../../lib/rng'

export const DECKS = 6
export const RESHUFFLE_AT = 78 // cards left in the shoe that trigger a reshuffle

export function buildShoe(): Card[] {
  const shoe: Card[] = []
  for (let i = 0; i < DECKS; i++) shoe.push(...buildDeck())
  return shuffle(shoe)
}

/** Blackjack value of a rank: A=1 (counted as 11 when it fits), faces=10. */
export function bjRank(c: Card): number {
  return Math.min(10, rankValue(c.rank))
}

export interface HandValue {
  total: number
  soft: boolean
  hard: number
  ace: boolean
}

export function valueOf(hard: number, ace: boolean): HandValue {
  if (ace && hard + 10 <= 21) return { total: hard + 10, soft: true, hard, ace }
  return { total: hard, soft: false, hard, ace }
}

export function handValue(cards: Card[]): HandValue {
  let hard = 0
  let ace = false
  for (const c of cards) {
    hard += bjRank(c)
    if (c.rank === 'A') ace = true
  }
  return valueOf(hard, ace)
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21
}

// ---------- exact solver (infinite deck) ----------
const CARD_P: Array<[number, number]> = [
  [1, 1 / 13],
  [2, 1 / 13],
  [3, 1 / 13],
  [4, 1 / 13],
  [5, 1 / 13],
  [6, 1 / 13],
  [7, 1 / 13],
  [8, 1 / 13],
  [9, 1 / 13],
  [10, 4 / 13],
]

const dealerMemo = new Map<string, number[]>()

/** Distribution of the dealer's final hand: [17,18,19,20,21,bust]. */
function dealerFrom(hard: number, ace: boolean): number[] {
  const key = `${hard}|${ace ? 1 : 0}`
  const hit = dealerMemo.get(key)
  if (hit) return hit
  const { total } = valueOf(hard, ace)
  const out = [0, 0, 0, 0, 0, 0]
  if (total > 21) out[5] = 1
  else if (total >= 17) out[total - 17] = 1
  else {
    for (const [c, p] of CARD_P) {
      const d = dealerFrom(hard + c, ace || c === 1)
      for (let i = 0; i < 6; i++) out[i] += p * d[i]
    }
  }
  dealerMemo.set(key, out)
  return out
}

/** Dealer final-hand distribution given the up-card value (1 = ace). */
export function dealerDistribution(up: number): number[] {
  return dealerFrom(up, up === 1)
}

function standEV(total: number, dist: number[]): number {
  if (total > 21) return -1
  let ev = dist[5]
  for (let i = 0; i < 5; i++) {
    const d = 17 + i
    if (total > d) ev += dist[i]
    else if (total < d) ev -= dist[i]
  }
  return ev
}

const bestMemo = new Map<string, number>()

/** Best achievable EV (stand or keep hitting) from a hand, per unit staked. */
function bestEV(hard: number, ace: boolean, up: number): number {
  const key = `${hard}|${ace ? 1 : 0}|${up}`
  const hit = bestMemo.get(key)
  if (hit !== undefined) return hit
  const { total } = valueOf(hard, ace)
  const stand = standEV(total, dealerDistribution(up))
  let best = stand
  if (total < 21) {
    let h = 0
    for (const [c, p] of CARD_P) {
      const nh = hard + c
      const na = ace || c === 1
      const nt = valueOf(nh, na).total
      h += p * (nt > 21 ? -1 : bestEV(nh, na, up))
    }
    best = Math.max(stand, h)
  }
  bestMemo.set(key, best)
  return best
}

export type Action = 'hit' | 'stand' | 'double'

export interface Advice {
  stand: number
  hit: number
  double: number | null
  best: Action
}

const adviceMemo = new Map<string, Advice>()

/** Expected value (per unit of the ORIGINAL stake) of each action. */
export function advise(hard: number, ace: boolean, up: number, canDouble: boolean): Advice {
  const key = `${hard}|${ace ? 1 : 0}|${up}|${canDouble ? 1 : 0}`
  const cached = adviceMemo.get(key)
  if (cached) return cached
  const dist = dealerDistribution(up)
  const { total } = valueOf(hard, ace)
  const stand = standEV(total, dist)
  let hit = -Infinity
  let dbl: number | null = null
  if (total < 21) {
    hit = 0
    let d = 0
    for (const [c, p] of CARD_P) {
      const nh = hard + c
      const na = ace || c === 1
      const nt = valueOf(nh, na).total
      hit += p * (nt > 21 ? -1 : bestEV(nh, na, up))
      d += p * (nt > 21 ? -1 : standEV(nt, dist))
    }
    if (canDouble) dbl = 2 * d
  }
  let best: Action = 'stand'
  let bv = stand
  if (hit > bv) {
    best = 'hit'
    bv = hit
  }
  if (dbl !== null && dbl > bv) best = 'double'
  const out = { stand, hit, double: dbl, best }
  adviceMemo.set(key, out)
  return out
}

/** Probability that one more card busts a hand, from the real remaining shoe. */
export function bustChance(cards: Card[], shoe: Card[]): number {
  if (shoe.length === 0) return 0
  const { hard, ace } = handValue(cards)
  let bust = 0
  for (const c of shoe) {
    if (valueOf(hard + bjRank(c), ace || c.rank === 'A').total > 21) bust++
  }
  return bust / shoe.length
}

/** Bust probability on one hit for a hard total (infinite deck). */
export function hardBustProbability(total: number): number {
  let p = 0
  for (const [c, pc] of CARD_P) if (total + c > 21) p += pc
  return p
}

// ---------- simulation ----------
export type StrategyId = 'dealer' | 'safe' | 'reckless' | 'basic'

export const STRATEGIES: Array<{
  id: StrategyId
  name: string
  blurb: string
  color: string
  decide: (hard: number, ace: boolean, up: number, canDouble: boolean) => Action
}> = [
  {
    id: 'dealer',
    name: 'Copy the dealer',
    blurb: 'Hit below 17, stand on 17+',
    color: '#1d6f8f',
    decide: (h, a) => (valueOf(h, a).total < 17 ? 'hit' : 'stand'),
  },
  {
    id: 'safe',
    name: 'Never bust',
    blurb: 'Only hit when a bust is impossible',
    color: '#b97d08',
    decide: (h) => (h <= 11 ? 'hit' : 'stand'),
  },
  {
    id: 'reckless',
    name: 'Reckless',
    blurb: 'Hit until 19',
    color: '#c62332',
    decide: (h, a) => (valueOf(h, a).total < 19 ? 'hit' : 'stand'),
  },
  {
    id: 'basic',
    name: 'Basic strategy',
    blurb: 'Pick the action with the best expected value',
    color: '#8c1c2b',
    decide: (h, a, up, cd) => advise(h, a, up, cd).best,
  },
]

// shoe of plain values (1..10) — much faster than Card objects for 100k hands
const TEMPLATE: number[] = (() => {
  const t: number[] = []
  for (let d = 0; d < DECKS * 4; d++) for (let v = 1; v <= 13; v++) t.push(Math.min(10, v))
  return t
})()

function makeNumShoe(): number[] {
  return shuffle(TEMPLATE.slice())
}

export function simulateStrategy(strategyId: StrategyId, hands: number) {
  const strat = STRATEGIES.find((s) => s.id === strategyId)!
  let shoe = makeNumShoe()
  const draw = () => {
    if (shoe.length < RESHUFFLE_AT) shoe = makeNumShoe()
    return shoe.pop()!
  }
  let cum = 0
  const points: Array<{ trials: number; value: number }> = []
  const marks = new Set<number>()
  for (let i = 1; i <= 60; i++) marks.add(Math.max(1, Math.round((hands * i) / 60)))

  for (let n = 1; n <= hands; n++) {
    const a = draw()
    const up = draw()
    const b = draw()
    const hole = draw()
    const pBJ = (a === 1 && b === 10) || (a === 10 && b === 1)
    const dBJ = (up === 1 && hole === 10) || (up === 10 && hole === 1)
    let net: number
    if (pBJ || dBJ) {
      net = pBJ && dBJ ? 0 : pBJ ? 1.5 : -1
    } else {
      let hard = a + b
      let ace = a === 1 || b === 1
      let mult = 1
      let first = true
      let bust = false
      for (;;) {
        const v = valueOf(hard, ace)
        if (v.total > 21) {
          bust = true
          break
        }
        if (v.total === 21) break
        const act = strat.decide(hard, ace, up, first)
        if (act === 'stand') break
        const c = draw()
        hard += c
        ace = ace || c === 1
        if (act === 'double') {
          mult = 2
          if (valueOf(hard, ace).total > 21) bust = true
          break
        }
        first = false
      }
      if (bust) net = -mult
      else {
        const pt = valueOf(hard, ace).total
        let dh = up + hole
        let da = up === 1 || hole === 1
        while (valueOf(dh, da).total < 17) {
          const c = draw()
          dh += c
          da = da || c === 1
        }
        const dt = valueOf(dh, da).total
        net = dt > 21 || pt > dt ? mult : pt === dt ? 0 : -mult
      }
    }
    cum += net
    if (marks.has(n)) points.push({ trials: n, value: cum / n })
  }
  return { average: cum / hands, points }
}
