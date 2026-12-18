import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Triangle } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { randInt } from '../../../lib/rng'
import { useGameStore } from '../../../store/useGameStore'
import { pct, signedCredits, num } from '../../../lib/format'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import { DistributionChart } from '../../shared/Charts'

const META = GAMES.find((g) => g.id === 'plinko')!

const ROWS = 8
const SLOTS = ROWS + 1
const BIN = [1, 8, 28, 56, 70, 56, 28, 8, 1] // C(8,k)
const TOTAL = 256 // 2^8

type Risk = 'low' | 'medium' | 'high'
const MULTS: Record<Risk, number[]> = {
  low: [3, 1.5, 1.1, 0.9, 0.7, 0.9, 1.1, 1.5, 3],
  medium: [8, 3, 1.4, 0.6, 0.4, 0.6, 1.4, 3, 8],
  high: [20, 4, 1.4, 0.4, 0.2, 0.4, 1.4, 4, 20],
}

const slotProb = (k: number) => BIN[k] / TOTAL
const rtp = (risk: Risk) => MULTS[risk].reduce((a, m, k) => a + m * slotProb(k), 0)

// geometry of the SVG board
const W = 360
const DX = 36
const CX = W / 2
const TOP = 28
const DY = 31
const slotY = TOP + ROWS * DY + 8

function pegX(row: number, j: number) {
  return CX + (2 * j - row) * (DX / 2)
}

export function Plinko({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [stake, setStake] = useState(100)
  const [risk, setRisk] = useState<Risk>('medium')
  const [drop, setDrop] = useState<{ path: number[]; id: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState<{ slot: number; mult: number; profit: number } | null>(null)
  const [counts, setCounts] = useState<number[]>(Array(SLOTS).fill(0))

  const canDrop = !busy && stake <= balance && balance >= META.minBet

  function dropBall() {
    if (!canDrop) return
    // 8 independent fair coin flips: 1 = right, 0 = left
    const flips = Array.from({ length: ROWS }, () => randInt(2))
    const xs = [CX]
    let rights = 0
    flips.forEach((f, r) => {
      rights += f
      xs.push(CX + (2 * rights - (r + 1)) * (DX / 2))
    })
    setLast(null)
    setBusy(true)
    setDrop({ path: xs, id: Date.now() })
  }

  function land(path: number[]) {
    const slot = Math.round((path[path.length - 1] - CX) / DX + ROWS / 2)
    const mult = MULTS[risk][slot]
    const profit = Math.round(stake * mult) - stake
    settle({
      game: 'plinko',
      label: 'Plinko',
      detail: `${risk} risk · slot ${slot + 1} · ${mult}×`,
      stake,
      profit,
    })
    setLast({ slot, mult, profit })
    setCounts((c) => c.map((v, i) => (i === slot ? v + 1 : v)))
    setBusy(false)
  }

  const total = counts.reduce((a, b) => a + b, 0)
  const dist = useMemo(
    () =>
      counts.map((c, k) => ({
        label: String(k + 1),
        theoretical: slotProb(k),
        experimental: total ? c / total : 0,
      })),
    [counts, total],
  )

  const ys = drop ? drop.path.map((_, i) => (i === 0 ? TOP - 14 : TOP + (i - 1) * DY + DY / 2 + 6)) : []

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card felt className="p-4 sm:p-6">
        <svg viewBox={`0 0 ${W} ${slotY + 52}`} className="mx-auto w-full max-w-md">
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: r + 1 }, (_, j) => (
              <circle key={`${r}-${j}`} cx={pegX(r, j)} cy={TOP + r * DY} r={3.2} fill="#13244a" opacity={0.55} />
            )),
          )}
          {MULTS[risk].map((m, k) => {
            const x = CX + (k - ROWS / 2) * DX
            const hot = last?.slot === k
            return (
              <g key={k}>
                <rect
                  x={x - DX / 2 + 2}
                  y={slotY}
                  width={DX - 4}
                  height={34}
                  rx={6}
                  fill={hot ? '#8c1c2b' : m >= 3 ? '#f6dde0' : m >= 1 ? '#e3eaf5' : '#f1f4f9'}
                  stroke="#13244a"
                  strokeOpacity={0.25}
                />
                <text
                  x={x}
                  y={slotY + 17}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={10.5}
                  fontWeight={700}
                  fill={hot ? '#ffffff' : '#13244a'}
                >
                  {m}×
                </text>
                <text x={x} y={slotY + 46} textAnchor="middle" fontSize={8} fill="#13244a" opacity={0.55}>
                  {pct(slotProb(k), 1)}
                </text>
              </g>
            )
          })}
          {drop && (
            <motion.circle
              key={drop.id}
              r={7}
              fill="#8c1c2b"
              stroke="#ffffff"
              strokeWidth={2}
              initial={{ cx: drop.path[0], cy: ys[0] }}
              animate={{ cx: drop.path, cy: ys }}
              transition={{ duration: 2.2, ease: 'linear' }}
              onAnimationComplete={() => land(drop.path)}
            />
          )}
        </svg>

        <div className="mt-2 min-h-[34px] text-center">
          {last && (
            <Pill tone={last.profit >= 0 ? 'good' : 'bad'}>
              Slot {last.slot + 1} · {last.mult}× · {signedCredits(last.profit)}
            </Pill>
          )}
        </div>

        {total > 0 && (
          <div className="mt-3">
            <div className="label-muted mb-1">This session: {total} balls — the bell curve forms</div>
            <DistributionChart data={dist} showExperimental />
          </div>
        )}
      </Card>

      <div className="space-y-4">
        <BetControl
          value={stake}
          onChange={setStake}
          min={META.minBet}
          max={META.maxBet}
          balance={balance}
          disabled={busy}
        />
        <Card className="p-4">
          <h4 className="label-muted mb-2">Risk level</h4>
          <div className="grid grid-cols-3 gap-1.5">
            {(['low', 'medium', 'high'] as Risk[]).map((r) => (
              <button
                key={r}
                disabled={busy}
                onClick={() => setRisk(r)}
                className={cx(
                  'rounded-lg border px-2 py-2 text-xs font-semibold capitalize',
                  risk === r
                    ? 'border-gold-400 bg-gold-600/15 text-gold-300'
                    : 'border-white/10 bg-ink-700/60 text-white/70',
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-white/50">
            Return to player for this setting: <b>{pct(rtp(risk), 1)}</b>. Higher risk moves the
            prize to the rare edge slots — the odds themselves never change.
          </p>
        </Card>
        <Button size="lg" className="w-full" onClick={dropBall} disabled={!canDrop}>
          <Triangle size={16} className={busy ? 'animate-pulse' : ''} /> Drop the ball
        </Button>
      </div>
    </div>
  )
}

function Maths() {
  return (
    <MathPanel>
      <p>
        At every peg the ball goes left or right with probability ½, independently. After 8 rows,
        the number of right-bounces <em>K</em> follows a <b>binomial distribution</b>:
      </p>
      <Formula>P(K = k) = C(8, k) · (½)⁸ = C(8, k) ⁄ 256</Formula>
      <KeyFacts
        items={[
          { k: 'Centre slot (k=4)', v: '70⁄256 = 27.3%' },
          { k: 'Edge slot (k=0 or 8)', v: '1⁄256 = 0.39% each' },
          { k: 'Mean', v: 'np = 4' },
          { k: 'Std deviation', v: '√(npq) ≈ 1.41' },
        ]}
      />
      <DistributionChart
        data={BIN.map((c, k) => ({ label: String(k + 1), theoretical: c / TOTAL, highlight: k === 4 }))}
      />
      <h4 className="font-semibold text-white">Expected value</h4>
      <Formula>EV per ₹1 = Σ P(slot) × multiplier − 1</Formula>
      <p>
        RTP — Low: <b>{pct(rtp('low'), 2)}</b> · Medium: <b>{pct(rtp('medium'), 2)}</b> · High:{' '}
        <b>{pct(rtp('high'), 2)}</b>. Every risk level has a house edge of a few percent; risk only
        changes the <em>variance</em> (how bumpy the ride is), never the long-run average.
      </p>
      <p>
        This is the <b>Galton board</b>: add up many small independent coin-flips and a bell curve
        (the Central Limit Theorem) emerges.
      </p>
    </MathPanel>
  )
}

function Simulate() {
  const [n, setN] = useState(10000)
  const [res, setRes] = useState<{ counts: number[]; ret: number } | null>(null)
  const [risk, setRisk] = useState<Risk>('medium')

  function run() {
    const counts = Array(SLOTS).fill(0)
    let ret = 0
    for (let i = 0; i < n; i++) {
      let k = 0
      for (let r = 0; r < ROWS; r++) k += randInt(2)
      counts[k]++
      ret += MULTS[risk][k]
    }
    setRes({ counts, ret: ret / n })
  }

  const dist = res
    ? res.counts.map((c, k) => ({ label: String(k + 1), theoretical: slotProb(k), experimental: c / n }))
    : []

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">Drop thousands of balls</h3>
        <p className="mb-4 text-sm text-white/60">
          Watch the experimental histogram converge on the binomial bell curve, and the average
          return converge on the RTP.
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
          <select
            value={risk}
            onChange={(e) => setRisk(e.target.value as Risk)}
            className="rounded-lg border border-white/10 bg-ink-700/60 px-2 py-2 text-sm text-white"
          >
            <option value="low">Low risk</option>
            <option value="medium">Medium risk</option>
            <option value="high">High risk</option>
          </select>
          <Button className="ml-auto" onClick={run}>
            Drop {n.toLocaleString('en-IN')}
          </Button>
        </div>
      </Card>
      {res && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-semibold text-white">Landing slots</h4>
            <Pill tone="gold">
              avg return {num(res.ret, 3)}× · theory {num(rtp(risk), 3)}×
            </Pill>
          </div>
          <DistributionChart data={dist} showExperimental />
        </Card>
      )}
    </div>
  )
}
