import { useEffect, useRef, useState } from 'react'
import { Ticket, Shuffle } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { shuffle } from '../../../lib/rng'
import { useGameStore } from '../../../store/useGameStore'
import { pct, signedCredits, num } from '../../../lib/format'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import { DistributionChart } from '../../shared/Charts'

const META = GAMES.find((g) => g.id === 'lottery')!

const POOL = 20
const PICKS = 4
// total-return multiplier by number of matches (0..4)
const PAYOUT = [0, 0.5, 2, 25, 500]

// exact binomial coefficient (small numbers, so a plain loop is exact)
function C(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return Math.round(r)
}

const TOTAL_COMBOS = C(POOL, PICKS) // 4845
/** Hypergeometric: P(exactly m matches). */
const pMatch = (m: number) => (C(PICKS, m) * C(POOL - PICKS, PICKS - m)) / TOTAL_COMBOS
const RTP = PAYOUT.reduce((a, mult, m) => a + mult * pMatch(m), 0)

function draw(): number[] {
  const nums = Array.from({ length: POOL }, (_, i) => i + 1)
  return shuffle(nums).slice(0, PICKS)
}

export function Lottery({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [stake, setStake] = useState(50)
  const [picks, setPicks] = useState<number[]>([])
  const [drawn, setDrawn] = useState<number[]>([])
  const [revealing, setRevealing] = useState(false)
  const [result, setResult] = useState<{ m: number; profit: number } | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const canPlay = picks.length === PICKS && !revealing && stake <= balance && balance >= META.minBet

  function toggle(n: number) {
    if (revealing) return
    setResult(null)
    setDrawn([])
    setPicks((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length < PICKS ? [...p, n] : p))
  }

  function quickPick() {
    if (revealing) return
    setResult(null)
    setDrawn([])
    setPicks(draw().sort((a, b) => a - b))
  }

  function play() {
    if (!canPlay) return
    const final = draw()
    setRevealing(true)
    setResult(null)
    setDrawn([])
    final.forEach((_n, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setDrawn(final.slice(0, i + 1))
          if (i === final.length - 1) {
            const m = final.filter((x) => picks.includes(x)).length
            const profit = Math.round(stake * PAYOUT[m]) - stake
            settle({
              game: 'lottery',
              label: 'Mini Lottery',
              detail: `${m} of ${PICKS} matched · ${PAYOUT[m]}×`,
              stake,
              profit,
            })
            setResult({ m, profit })
            setRevealing(false)
          }
        }, 700 * (i + 1)),
      )
    })
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card felt className="p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="label-muted">
            Pick {PICKS} numbers · {picks.length}/{PICKS} chosen
          </span>
          <button onClick={quickPick} className="flex items-center gap-1 text-xs font-semibold text-gold-400">
            <Shuffle size={13} /> Quick pick
          </button>
        </div>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: POOL }, (_, i) => i + 1).map((n) => {
            const mine = picks.includes(n)
            const hit = drawn.includes(n)
            return (
              <button
                key={n}
                onClick={() => toggle(n)}
                className={cx(
                  'aspect-square rounded-full border-2 font-mono text-sm font-bold transition-colors',
                  mine && hit
                    ? 'border-emerald-500 bg-emerald-500 text-[#ffffff]'
                    : hit
                      ? 'border-casino-red bg-casino-red text-[#ffffff]'
                      : mine
                        ? 'border-gold-600 bg-gold-600 text-[#ffffff]'
                        : 'border-white/20 bg-ink-800 text-white hover:border-gold-600',
                )}
              >
                {n}
              </button>
            )
          })}
        </div>

        <div className="mt-5 text-center">
          <div className="label-muted mb-1">The draw</div>
          <div className="flex min-h-[40px] items-center justify-center gap-2">
            {drawn.length === 0 ? (
              <span className="text-sm text-white/40">Choose numbers, then draw.</span>
            ) : (
              drawn.map((n) => (
                <span
                  key={n}
                  className="flex h-10 w-10 animate-pop items-center justify-center rounded-full bg-casino-red font-mono font-bold text-[#ffffff]"
                >
                  {n}
                </span>
              ))
            )}
          </div>
          {result && (
            <div className="mt-3">
              <Pill tone={result.profit >= 0 ? 'good' : 'bad'}>
                {result.m} of {PICKS} matched · {PAYOUT[result.m]}× · {signedCredits(result.profit)}
              </Pill>
            </div>
          )}
        </div>
      </Card>

      <div className="space-y-4">
        <BetControl
          value={stake}
          onChange={setStake}
          min={META.minBet}
          max={META.maxBet}
          balance={balance}
          disabled={revealing}
        />
        <Card className="p-4">
          <h4 className="label-muted mb-2">Paytable (matches → returns)</h4>
          <table className="w-full text-sm">
            <tbody className="font-mono">
              {PAYOUT.map((mult, m) => (
                <tr key={m} className="border-t border-white/10 first:border-0">
                  <td className="py-1 text-white/70">{m} match{m === 1 ? '' : 'es'}</td>
                  <td className="py-1 text-right text-gold-400">{mult}×</td>
                  <td className="py-1 text-right text-white/50">1 in {num(1 / pMatch(m), 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Button size="lg" className="w-full" onClick={play} disabled={!canPlay}>
          <Ticket size={17} /> Draw the numbers
        </Button>
      </div>
    </div>
  )
}

function Maths() {
  return (
    <MathPanel>
      <p>
        You choose {PICKS} numbers from {POOL}. The draw picks {PICKS} <em>without replacement</em>,
        so the number of matches follows a <b>hypergeometric distribution</b>:
      </p>
      <Formula>P(m matches) = C(4, m) · C(16, 4−m) ⁄ C(20, 4)</Formula>
      <KeyFacts
        items={[
          { k: 'Possible tickets', v: `C(20,4) = ${TOTAL_COMBOS}` },
          { k: 'Jackpot (4/4)', v: `1 in ${TOTAL_COMBOS}` },
          { k: 'Return to player', v: pct(RTP, 2) },
        ]}
      />
      <DistributionChart
        data={PAYOUT.map((_, m) => ({ label: `${m}`, theoretical: pMatch(m), highlight: m === 4 }))}
      />
      <Formula>EV = Σ P(m) × payout(m) = {num(RTP, 4)} per ₹1</Formula>
      <p>
        Notice that “1 match” is the most likely outcome ({pct(pMatch(1), 1)}) yet pays less than
        your stake. Jackpots are rare <em>by design</em>: the more numbers you must match, the faster
        the number of combinations explodes. Every ticket has exactly the same chance — “lucky
        numbers” don’t exist.
      </p>
    </MathPanel>
  )
}

function Simulate() {
  const [n, setN] = useState(10000)
  const [res, setRes] = useState<{ counts: number[]; ret: number } | null>(null)

  function run() {
    const counts = Array(PICKS + 1).fill(0)
    const mine = [1, 2, 3, 4]
    let ret = 0
    for (let i = 0; i < n; i++) {
      const m = draw().filter((x) => mine.includes(x)).length
      counts[m]++
      ret += PAYOUT[m]
    }
    setRes({ counts, ret: ret / n })
  }

  const dist = res
    ? res.counts.map((c, m) => ({ label: `${m}`, theoretical: pMatch(m), experimental: c / n }))
    : []

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">Play thousands of tickets</h3>
        <p className="mb-4 text-sm text-white/60">
          Frequencies match theory — and the average return settles just under 1×, which is the house edge.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {[100, 1000, 10000, 100000].map((v) => (
            <button
              key={v}
              onClick={() => setN(v)}
              className={cx(
                'rounded-lg border px-3 py-2 text-sm font-semibold',
                n === v ? 'border-gold-600/60 bg-gold-600/15 text-gold-300' : 'border-white/10 bg-ink-700/60 text-white/60',
              )}
            >
              {v.toLocaleString('en-IN')}
            </button>
          ))}
          <Button className="ml-auto" onClick={run}>
            Draw {n.toLocaleString('en-IN')}×
          </Button>
        </div>
      </Card>
      {res && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-semibold text-white">Matches per ticket</h4>
            <Pill tone="gold">
              avg return {num(res.ret, 3)}× · theory {num(RTP, 3)}×
            </Pill>
          </div>
          <DistributionChart data={dist} showExperimental />
        </Card>
      )}
    </div>
  )
}
