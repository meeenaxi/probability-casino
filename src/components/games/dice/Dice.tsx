import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { sfx } from '../../../lib/sound'
import { motion } from 'framer-motion'
import { Dices } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { rollDie } from '../../../lib/rng'
import { DICE_SUM_COMBOS, diceSumProbability } from '../../../lib/probability'
import { useGameStore } from '../../../store/useGameStore'
import { pct, signedCredits, num } from '../../../lib/format'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import { ConvergenceChart, DistributionChart } from '../../shared/Charts'

const META = GAMES.find((g) => g.id === 'dice')!

type DiceBet =
  | { kind: 'total'; n: number }
  | { kind: 'parity'; odd: boolean }
  | { kind: 'range'; which: 'below' | 'seven' | 'above' }
  | { kind: 'doubles' }

function winCount(bet: DiceBet): number {
  switch (bet.kind) {
    case 'total':
      return DICE_SUM_COMBOS[bet.n] ?? 0
    case 'parity':
      return 18 // 18 of 36 sums are odd, 18 even
    case 'range':
      return bet.which === 'seven' ? 6 : 15
    case 'doubles':
      return 6
  }
}

function probOf(bet: DiceBet): number {
  return winCount(bet) / 36
}

/** Fair total-return multiplier (zero house edge). */
function multOf(bet: DiceBet): number {
  const p = probOf(bet)
  return p > 0 ? 1 / p : 0
}

function wins(bet: DiceBet, d1: number, d2: number): boolean {
  const s = d1 + d2
  switch (bet.kind) {
    case 'total':
      return s === bet.n
    case 'parity':
      return (s % 2 === 1) === bet.odd
    case 'range':
      return bet.which === 'below' ? s <= 6 : bet.which === 'above' ? s >= 8 : s === 7
    case 'doubles':
      return d1 === d2
  }
}

function label(bet: DiceBet): string {
  switch (bet.kind) {
    case 'total':
      return `Total = ${bet.n}`
    case 'parity':
      return bet.odd ? 'Odd total' : 'Even total'
    case 'range':
      return bet.which === 'below' ? 'Below 7' : bet.which === 'above' ? 'Above 7' : 'Exactly 7'
    case 'doubles':
      return 'Any double'
  }
}

export function Dice({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [stake, setStake] = useState(100)
  const [bet, setBet] = useState<DiceBet>({ kind: 'range', which: 'above' })
  const [dice, setDice] = useState<[number, number]>([3, 4])
  const [rolling, setRolling] = useState(false)
  const [last, setLast] = useState<{ won: boolean; profit: number; sum: number } | null>(null)
  const [counts, setCounts] = useState<Record<number, number>>({})
  const timer = useRef<number | null>(null)

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current) }, [])

  const canRoll = balance >= META.minBet && stake <= balance && !rolling
  const mult = multOf(bet)

  function roll() {
    if (!canRoll) return
    setRolling(true)
    setLast(null)
    const final: [number, number] = [rollDie(), rollDie()]
    setDice(final) // the cubes tumble toward this; the total stays hidden until they land
    sfx('roll')
    timer.current = window.setTimeout(() => {
      const s = final[0] + final[1]
      const won = wins(bet, final[0], final[1])
      const profit = won ? Math.round(stake * (mult - 1)) : -stake
      settle({
        game: 'dice',
        label: 'Dice',
        detail: `${label(bet)} · rolled ${final[0]}+${final[1]}=${s}`,
        stake,
        profit,
      })
      setLast({ won, profit, sum: s })
      setCounts((c) => ({ ...c, [s]: (c[s] ?? 0) + 1 }))
      setRolling(false)
    }, 1300)
  }

  const totalRolls = useMemo(() => Object.values(counts).reduce((a, b) => a + b, 0), [counts])
  const dist = useMemo(
    () =>
      Object.keys(DICE_SUM_COMBOS).map((k) => {
        const s = Number(k)
        return {
          label: String(s),
          theoretical: diceSumProbability(s),
          experimental: totalRolls ? (counts[s] ?? 0) / totalRolls : 0,
          highlight: bet.kind === 'total' && bet.n === s,
        }
      }),
    [counts, totalRolls, bet],
  )

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card felt className="p-5 sm:p-7">
        <div className="flex items-center justify-center gap-5 py-4">
          <Die value={dice[0]} rolling={rolling} />
          <span className="font-display text-3xl text-white/40">+</span>
          <Die value={dice[1]} rolling={rolling} delay />
        </div>
        <div className="text-center">
          <div className="font-display text-5xl font-bold text-gold-gradient">
            {rolling ? '🎲' : dice[0] + dice[1]}
          </div>
          <div className="label-muted mt-1">the total</div>
          {last && (
            <div className="mt-3 flex justify-center">
              <Pill tone={last.won ? 'good' : 'bad'}>
                {label(bet)} · {last.won ? 'won' : 'lost'} {signedCredits(last.profit)}
              </Pill>
            </div>
          )}
        </div>

        {totalRolls > 0 && (
          <div className="mt-5">
            <div className="mb-1 flex items-center justify-between">
              <span className="label-muted">This session: {totalRolls} rolls</span>
              <span className="text-[11px] text-white/40">experimental vs theoretical</span>
            </div>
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
          disabled={rolling}
        />
        <Card className="p-4">
          <h4 className="label-muted mb-2">Choose your bet</h4>
          <BetPicker bet={bet} setBet={setBet} disabled={rolling} />
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
            <div className="rounded-lg border border-white/10 bg-ink-700/50 px-2 py-1.5">
              <div className="label-muted">Win chance</div>
              <div className="font-mono text-white">{pct(probOf(bet), 2)}</div>
            </div>
            <div className="rounded-lg border border-gold-600/30 bg-gold-600/10 px-2 py-1.5">
              <div className="label-muted text-gold-500/80">Returns</div>
              <div className="font-mono text-gold-300">{num(mult, 2)}×</div>
            </div>
          </div>
        </Card>
        <Button size="lg" className="w-full" onClick={roll} disabled={!canRoll}>
          <Dices size={18} className={rolling ? 'animate-spin' : ''} /> Roll the dice
        </Button>
        <p className="text-center text-[11px] text-white/40">
          Dice pay true mathematical odds — your expected value here is almost exactly zero.
        </p>
      </div>
    </div>
  )
}

function BetPicker({
  bet,
  setBet,
  disabled,
}: {
  bet: DiceBet
  setBet: (b: DiceBet) => void
  disabled: boolean
}) {
  const active = (b: DiceBet) => JSON.stringify(b) === JSON.stringify(bet)
  const Btn = ({ b, children }: { b: DiceBet; children: ReactNode }) => (
    <button
      disabled={disabled}
      onClick={() => setBet(b)}
      className={cx(
        'rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
        active(b)
          ? 'border-gold-400 bg-gold-600/20 text-gold-200'
          : 'border-white/10 bg-ink-700/60 text-white/70 hover:border-white/25',
      )}
    >
      {children}
    </button>
  )
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        <Btn b={{ kind: 'range', which: 'below' }}>Below 7</Btn>
        <Btn b={{ kind: 'range', which: 'seven' }}>Exactly 7</Btn>
        <Btn b={{ kind: 'range', which: 'above' }}>Above 7</Btn>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <Btn b={{ kind: 'parity', odd: true }}>Odd</Btn>
        <Btn b={{ kind: 'parity', odd: false }}>Even</Btn>
        <Btn b={{ kind: 'doubles' }}>Doubles</Btn>
      </div>
      <div className="label-muted pt-1">Predict the exact total</div>
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
          <Btn key={n} b={{ kind: 'total', n }}>
            {n}
          </Btn>
        ))}
      </div>
    </div>
  )
}

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
}

// rotation [x, y] that brings each face to the front of the cube
const FACE_ROT: Record<number, [number, number]> = {
  1: [0, 0],
  6: [0, 180],
  3: [0, -90],
  4: [0, 90],
  2: [-90, 0],
  5: [90, 0],
}
const FACE_TRANSFORM: Record<number, string> = {
  1: 'translateZ(40px)',
  6: 'rotateY(180deg) translateZ(40px)',
  3: 'rotateY(90deg) translateZ(40px)',
  4: 'rotateY(-90deg) translateZ(40px)',
  2: 'rotateX(90deg) translateZ(40px)',
  5: 'rotateX(-90deg) translateZ(40px)',
}

function Die({ value, rolling, delay }: { value: number; rolling: boolean; delay?: boolean }) {
  const spins = useRef(0)
  const was = useRef(false)
  if (rolling && !was.current) spins.current += 1
  was.current = rolling
  const [rx, ry] = FACE_ROT[value]
  const turns = spins.current * 720
  return (
    <div style={{ perspective: 700 }} className="h-24 w-24">
      <motion.div
        animate={rolling ? { y: [0, -70, 0, -22, 0, -6, 0] } : { y: 0 }}
        transition={{ duration: 1.2, delay: delay ? 0.08 : 0, ease: 'easeOut' }}
        className="flex h-full w-full items-center justify-center"
      >
        <motion.div
          className="relative h-20 w-20"
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ rotateX: rx + turns, rotateY: ry + turns + (delay ? 360 : 0) }}
          transition={{ duration: rolling ? 1.2 : 0.01, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="absolute inset-0 rounded-2xl border-2 border-coin-400 bg-gradient-to-br from-[#ffffff] to-[#e8eefb]"
              style={{ transform: FACE_TRANSFORM[n], backfaceVisibility: 'hidden' }}
            >
              <svg viewBox="0 0 100 100" className="h-full w-full">
                {PIPS[n].map(([cx2, cy], i) => (
                  <circle key={i} cx={cx2} cy={cy} r={9.5} fill={n === 1 ? '#b01f2f' : '#13244a'} />
                ))}
              </svg>
            </div>
          ))}
        </motion.div>
      </motion.div>
      <div
        className="mx-auto -mt-1 h-2 rounded-full bg-[#13244a]/20 blur-[2px] transition-all"
        style={{ width: rolling ? 30 : 60 }}
      />
    </div>
  )
}

// ---------- Mathematics ----------
function Maths() {
  return (
    <MathPanel>
      <p>
        Two fair dice have 6 × 6 = 36 equally likely ordered outcomes. The <em>sum</em> is not
        uniform — there are many ways to make 7 but only one way to make 2 or 12.
      </p>
      <KeyFacts
        items={[
          { k: 'Outcomes', v: '36' },
          { k: 'Most likely sum', v: '7 (6⁄36)' },
          { k: 'House edge', v: '≈ 0% (fair)' },
        ]}
      />
      <DistributionChart
        data={Object.keys(DICE_SUM_COMBOS).map((k) => ({
          label: k,
          theoretical: diceSumProbability(Number(k)),
          highlight: Number(k) === 7,
        }))}
      />
      <h4 className="font-semibold text-white">Combinations for each sum</h4>
      <p className="font-mono text-[13px] text-white/70">
        2:1 · 3:2 · 4:3 · 5:4 · 6:5 · <span className="text-gold-300">7:6</span> · 8:5 · 9:4 · 10:3 ·
        11:2 · 12:1 &nbsp;(out of 36)
      </p>
      <h4 className="font-semibold text-white">Why the payouts are fair</h4>
      <p>
        Each bet pays its <em>true</em> odds, so the expected value is zero. For “exactly 7”:
      </p>
      <Formula>EV = (6⁄36)(+5) + (30⁄36)(−1) = 30⁄36 − 30⁄36 = 0</Formula>
      <p>
        The multiplier shown for any bet is simply 1 ⁄ P(win). Unlike roulette or slots, the Dice
        Arena takes no edge — it is the honest baseline against which the other games’ edges can be
        measured.
      </p>
    </MathPanel>
  )
}

// ---------- Simulation ----------
function simulateDice(n: number) {
  const counts: Record<number, number> = {}
  let sevens = 0
  const points: Array<{ trials: number; value: number }> = []
  const marks = new Set<number>()
  for (let i = 1; i <= 60; i++) marks.add(Math.max(1, Math.round((n * i) / 60)))
  for (let i = 1; i <= n; i++) {
    const s = rollDie() + rollDie()
    counts[s] = (counts[s] ?? 0) + 1
    if (s === 7) sevens++
    if (marks.has(i)) points.push({ trials: i, value: sevens / i })
  }
  return { counts, sevens, points }
}

function Simulate() {
  const [n, setN] = useState(10000)
  const [res, setRes] = useState<ReturnType<typeof simulateDice> | null>(null)
  const [running, setRunning] = useState(false)

  function run() {
    setRunning(true)
    setTimeout(() => {
      setRes(simulateDice(n))
      setRunning(false)
    }, 20)
  }

  const dist = useMemo(() => {
    if (!res) return []
    return Object.keys(DICE_SUM_COMBOS).map((k) => {
      const s = Number(k)
      return {
        label: k,
        theoretical: diceSumProbability(s),
        experimental: (res.counts[s] ?? 0) / n,
        highlight: s === 7,
      }
    })
  }, [res, n])

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">
          Roll until the bell curve appears
        </h3>
        <p className="mb-4 text-sm text-white/55">
          The sum of two dice forms a triangular distribution peaking at 7. Run thousands of rolls
          and watch the experiment match the theory.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {[100, 1000, 10000, 100000].map((v) => (
            <button
              key={v}
              onClick={() => setN(v)}
              className={cx(
                'rounded-lg border px-3 py-2 text-sm font-semibold',
                n === v
                  ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                  : 'border-white/10 bg-ink-700/60 text-white/60',
              )}
            >
              {v.toLocaleString('en-IN')}
            </button>
          ))}
          <Button className="ml-auto" onClick={run} disabled={running}>
            <Dices size={15} /> Roll {n.toLocaleString('en-IN')}×
          </Button>
        </div>
      </Card>

      {res && (
        <>
          <Card className="p-5">
            <h4 className="mb-3 font-display text-base font-semibold text-white">
              Sum distribution — experimental vs theoretical
            </h4>
            <DistributionChart data={dist} showExperimental />
          </Card>
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-display text-base font-semibold text-white">
                P(sum = 7) converging to 1⁄6
              </h4>
              <Pill tone="gold">{pct(res.sevens / n, 2)} · theory 16.67%</Pill>
            </div>
            <ConvergenceChart data={res.points} theoretical={1 / 6} yLabel="P(7)" domain={[0, 0.33]} />
          </Card>
        </>
      )}
    </div>
  )
}
