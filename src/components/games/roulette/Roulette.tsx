import { useMemo, useState } from 'react'
import { RefreshCw, Sparkles } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { randInt } from '../../../lib/rng'
import { useGameStore } from '../../../store/useGameStore'
import { credits, pct, signedCredits, num } from '../../../lib/format'
import { sfx } from '../../../lib/sound'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import { ConvergenceChart, DistributionChart } from '../../shared/Charts'
import { RouletteWheel } from './RouletteWheel'
import {
  WHEEL_ORDER,
  colorOf,
  betWins,
  payoutMultiplier,
  probability,
  betLabel,
  type Bet,
} from './logic'

const META = GAMES.find((g) => g.id === 'roulette')!
const SEG = 360 / WHEEL_ORDER.length

export function Roulette({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [stake, setStake] = useState(100)
  const [bet, setBet] = useState<Bet | null>({ kind: 'red' })
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [pending, setPending] = useState<number | null>(null)
  const [result, setResult] = useState<number | null>(null)
  const [recent, setRecent] = useState<number[]>([])
  const [lastWin, setLastWin] = useState<{ won: boolean; profit: number } | null>(null)

  const canSpin = !!bet && balance >= META.minBet && stake <= balance && !spinning

  function spin() {
    if (!canSpin || !bet) return
    sfx('roll')
    const resultNumber = randInt(37)
    const k = WHEEL_ORDER.indexOf(resultNumber)
    const spins = Math.floor(rotation / 360) + 6
    const target = spins * 360 - k * SEG
    setPending(resultNumber)
    setResult(null)
    setLastWin(null)
    setRotation(target)
    setSpinning(true)
  }

  function onRest() {
    if (pending === null || !bet) return
    const won = betWins(bet, pending)
    const mult = payoutMultiplier(bet)
    const profit = won ? Math.round(stake * (mult - 1)) : -stake
    settle({
      game: 'roulette',
      label: 'Roulette',
      detail: `${betLabel(bet)} · landed ${pending} ${colorOf(pending)}`,
      stake,
      profit,
    })
    setResult(pending)
    setRecent((r) => [pending, ...r].slice(0, 14))
    setLastWin({ won, profit })
    setSpinning(false)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      {/* wheel + controls */}
      <div className="space-y-4">
        <Card felt className="p-5">
          <RouletteWheel rotation={rotation} spinning={spinning} onRest={onRest} />
          <div className="mt-4 text-center">
            {result !== null ? (
              <div className="flex flex-col items-center gap-2">
                <ResultBadge n={result} />
                {lastWin && (
                  <Pill tone={lastWin.won ? 'good' : 'bad'}>
                    {lastWin.won ? 'Winner' : 'No win'} · {signedCredits(lastWin.profit)}
                  </Pill>
                )}
              </div>
            ) : (
              <p className="text-sm text-white/50">
                {spinning ? 'No more bets — spinning…' : 'Place a bet, then spin the wheel.'}
              </p>
            )}
          </div>
        </Card>

        <BetControl
          value={stake}
          onChange={setStake}
          min={META.minBet}
          max={META.maxBet}
          balance={balance}
          disabled={spinning}
        />

        <div className="flex items-center gap-2">
          <Button size="lg" className="flex-1" onClick={spin} disabled={!canSpin}>
            <RefreshCw size={16} className={spinning ? 'animate-spin' : ''} />
            {spinning ? 'Spinning' : 'Spin'}
          </Button>
        </div>

        {recent.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="label-muted mr-1">Recent</span>
            {recent.map((n, i) => (
              <span
                key={i}
                className="flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold text-[#ffffff]"
                style={{ background: chipColor(n) }}
              >
                {n}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* bet board */}
      <Card className="p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-white">Betting board</h3>
          {bet && (
            <Pill tone="gold">
              {betLabel(bet)} · pays {payoutMultiplier(bet) - 1}:1
            </Pill>
          )}
        </div>
        <NumberBoard bet={bet} result={result} onPick={(n) => !spinning && setBet({ kind: 'straight', n })} />
        <OutsideBoard bet={bet} onPick={(b) => !spinning && setBet(b)} />
        {bet && (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <MiniFact label="Win chance" value={pct(probability(bet), 1)} />
            <MiniFact label="Payout" value={`${payoutMultiplier(bet) - 1} : 1`} />
            <MiniFact label="House edge" value="2.70%" />
          </div>
        )}
      </Card>
    </div>
  )
}

function chipColor(n: number) {
  const c = colorOf(n)
  return c === 'red' ? '#c62332' : c === 'black' ? '#14161c' : '#1b7a4b'
}

function ResultBadge({ n }: { n: number }) {
  return (
    <div
      className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold text-[#ffffff] shadow-glow"
      style={{ background: chipColor(n), border: '2px solid rgba(19,36,74,0.35)' }}
    >
      {n}
    </div>
  )
}

function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-ink-700/50 px-2 py-1.5">
      <div className="label-muted">{label}</div>
      <div className="mt-0.5 font-mono text-sm text-white">{value}</div>
    </div>
  )
}

function NumberBoard({
  bet,
  result,
  onPick,
}: {
  bet: Bet | null
  result: number | null
  onPick: (n: number) => void
}) {
  const cols: number[][] = []
  for (let c = 0; c < 12; c++) cols.push([3 * (c + 1), 3 * (c + 1) - 1, 3 * (c + 1) - 2])

  const isSel = (n: number) => bet?.kind === 'straight' && bet.n === n
  const cell = (n: number) => (
    <button
      key={n}
      onClick={() => onPick(n)}
      className={cx(
        'relative flex h-8 items-center justify-center rounded-md text-[10px] font-bold sm:h-9 sm:text-xs text-[#ffffff] transition-transform hover:scale-105',
        isSel(n) && 'ring-2 ring-gold-400',
        result === n && 'ring-2 ring-white',
      )}
      style={{ background: chipColor(n) }}
    >
      {n}
    </button>
  )

  return (
    <div className="flex gap-1 sm:gap-1.5">
      {/* zero */}
      <button
        onClick={() => onPick(0)}
        className={cx(
          'flex w-7 items-center justify-center rounded-md text-sm font-bold sm:w-9 text-[#ffffff] transition-transform hover:scale-105',
          isSel(0) && 'ring-2 ring-gold-400',
          result === 0 && 'ring-2 ring-white',
        )}
        style={{ background: '#1b7a4b' }}
      >
        0
      </button>
      <div className="grid min-w-0 flex-1 grid-rows-3 gap-1 sm:gap-1.5" style={{ gridTemplateColumns: 'repeat(12, minmax(0,1fr))', gridAutoFlow: 'column' }}>
        {cols.flat().map((n) => cell(n))}
      </div>
    </div>
  )
}

function OutsideBoard({ bet, onPick }: { bet: Bet | null; onPick: (b: Bet) => void }) {
  const active = (b: Bet) => JSON.stringify(bet) === JSON.stringify(b)
  const btn = (b: Bet, label: string, cls = '') => (
    <button
      onClick={() => onPick(b)}
      className={cx(
        'rounded-md border px-2 py-2 text-xs font-semibold transition-colors',
        active(b)
          ? 'border-gold-400 bg-gold-600/20 text-gold-200'
          : 'border-white/10 bg-ink-700/60 text-white/70 hover:border-white/25',
        cls,
      )}
    >
      {label}
    </button>
  )
  return (
    <div className="mt-2 space-y-1.5">
      <div className="grid grid-cols-3 gap-1.5">
        {btn({ kind: 'dozen', which: 1 }, '1st 12')}
        {btn({ kind: 'dozen', which: 2 }, '2nd 12')}
        {btn({ kind: 'dozen', which: 3 }, '3rd 12')}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {btn({ kind: 'column', which: 1 }, 'Col 1')}
        {btn({ kind: 'column', which: 2 }, 'Col 2')}
        {btn({ kind: 'column', which: 3 }, 'Col 3')}
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {btn({ kind: 'low' }, '1–18')}
        {btn({ kind: 'even' }, 'Even')}
        {btn({ kind: 'red' }, 'Red', '!text-red-200')}
        {btn({ kind: 'black' }, 'Black')}
        {btn({ kind: 'odd' }, 'Odd')}
        {btn({ kind: 'high' }, '19–36')}
      </div>
    </div>
  )
}

// ---------- Mathematics ----------
function Maths() {
  return (
    <MathPanel>
      <p>
        A European wheel has 37 pockets: 1–36 plus a single green zero. Payouts are set as if the
        zero did not exist — and that gap is precisely the house’s profit.
      </p>
      <KeyFacts
        items={[
          { k: 'Pockets', v: '37 (incl. 0)' },
          { k: 'Even-money win', v: '18 ⁄ 37 ≈ 48.6%' },
          { k: 'House edge', v: '2.70%' },
        ]}
      />
      <h4 className="font-semibold text-white">Expected value of an even-money bet</h4>
      <p>
        Bet {credits(100)} on red. You win (returning {credits(200)}) with probability 18⁄37 and lose
        otherwise:
      </p>
      <Formula>
        EV = (18⁄37)(+100) + (19⁄37)(−100) = −100⁄37 ≈ −₹2.70 per ₹100
      </Formula>
      <p>
        That −1⁄37 ≈ −2.70% holds for <em>every</em> bet on the table — straight-ups, dozens and
        columns included. The single zero taxes them all equally.
      </p>
      <h4 className="font-semibold text-white">Payouts vs true odds</h4>
      <table className="w-full text-left text-xs">
        <thead className="text-white/45">
          <tr>
            <th className="py-1">Bet</th>
            <th className="py-1">Win chance</th>
            <th className="py-1">Pays</th>
            <th className="py-1">Fair would pay</th>
          </tr>
        </thead>
        <tbody className="font-mono text-white/75">
          {[
            ['Red / Black / Odd / Even', '18⁄37', '1:1', '1.056:1'],
            ['Dozen / Column', '12⁄37', '2:1', '2.083:1'],
            ['Straight up', '1⁄37', '35:1', '36:1'],
          ].map((r) => (
            <tr key={r[0]} className="border-t border-white/5">
              <td className="py-1.5">{r[0]}</td>
              <td className="py-1.5">{r[1]}</td>
              <td className="py-1.5 text-gold-300">{r[2]}</td>
              <td className="py-1.5">{r[3]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        In each row the casino pays slightly less than fair odds. Multiply that shortfall across
        thousands of spins and the Law of Large Numbers guarantees the house wins — the Simulate tab
        shows it happening.
      </p>
    </MathPanel>
  )
}

// ---------- Simulation ----------
const SIM_BETS: Array<{ label: string; bet: Bet }> = [
  { label: 'Red (1:1)', bet: { kind: 'red' } },
  { label: 'Dozen 1 (2:1)', bet: { kind: 'dozen', which: 1 } },
  { label: 'Straight 7 (35:1)', bet: { kind: 'straight', n: 7 } },
]

function simulateRoulette(bet: Bet, n: number) {
  let cumProfit = 0
  const counts = { red: 0, black: 0, green: 0 }
  const points: Array<{ trials: number; value: number }> = []
  const marks = new Set<number>()
  for (let i = 1; i <= 60; i++) marks.add(Math.max(1, Math.round((n * i) / 60)))
  const mult = payoutMultiplier(bet)
  for (let i = 1; i <= n; i++) {
    const r = randInt(37)
    counts[colorOf(r)]++
    cumProfit += betWins(bet, r) ? mult - 1 : -1
    if (marks.has(i)) points.push({ trials: i, value: cumProfit / i })
  }
  return { cumProfit, counts, points, returnRate: cumProfit / n }
}

function Simulate() {
  const [betIdx, setBetIdx] = useState(0)
  const [n, setN] = useState(10000)
  const [res, setRes] = useState<ReturnType<typeof simulateRoulette> | null>(null)
  const [running, setRunning] = useState(false)

  function run() {
    setRunning(true)
    setTimeout(() => {
      setRes(simulateRoulette(SIM_BETS[betIdx].bet, n))
      setRunning(false)
    }, 20)
  }

  const dist = useMemo(() => {
    if (!res) return []
    return [
      { label: 'Red', theoretical: 18 / 37, experimental: res.counts.red / n },
      { label: 'Black', theoretical: 18 / 37, experimental: res.counts.black / n },
      { label: 'Zero', theoretical: 1 / 37, experimental: res.counts.green / n },
    ]
  }, [res, n])

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">The house always wins</h3>
        <p className="mb-4 text-sm text-white/55">
          Flat-bet one unit per spin and track the average return. Whatever you bet, it converges on
          −2.70%.
        </p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SIM_BETS.map((b, i) => (
            <button
              key={b.label}
              onClick={() => setBetIdx(i)}
              className={cx(
                'rounded-lg border px-3 py-2 text-sm font-semibold',
                betIdx === i
                  ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                  : 'border-white/10 bg-ink-700/60 text-white/60',
              )}
            >
              {b.label}
            </button>
          ))}
        </div>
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
            <Sparkles size={15} /> Spin {n.toLocaleString('en-IN')} times
          </Button>
        </div>
      </Card>

      {res && (
        <>
          <Card className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-base font-semibold text-white">
                Average return per unit staked
              </h4>
              <Pill tone={res.returnRate < 0 ? 'bad' : 'good'}>
                {pct(res.returnRate, 2)} · theory −2.70%
              </Pill>
            </div>
            <ConvergenceChart
              data={res.points}
              theoretical={-0.027}
              yLabel="return"
              domain={[-0.3, 0.2]}
            />
          </Card>
          <Card className="p-5">
            <h4 className="mb-3 font-display text-base font-semibold text-white">
              Colour distribution vs theory
            </h4>
            <DistributionChart data={dist} showExperimental />
            <p className="mt-3 text-center text-xs text-white/40">
              Net result after {n.toLocaleString('en-IN')} spins:{' '}
              <span className={res.cumProfit < 0 ? 'text-red-300' : 'text-emerald-300'}>
                {num(res.cumProfit, 0)} units
              </span>{' '}
              — the green zero is where it goes.
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
