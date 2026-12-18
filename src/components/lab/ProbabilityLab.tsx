import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Coins,
  Dices,
  DoorOpen,
  Cake,
  Ruler,
  Target,
  Play,
  FlaskConical,
} from 'lucide-react'
import type { Nav } from '../../lib/nav'
import { num, pct } from '../../lib/format'
import { Button, Card, Pill, cx } from '../ui/primitives'
import { PageHeader } from '../layout/PageHeader'
import { ConvergenceChart } from '../shared/Charts'
import { runExperiment, type ExperimentKind, type ExperimentResult } from './experiments'

interface ExpMeta {
  kind: ExperimentKind
  name: string
  icon: typeof Coins
  blurb: string
  theory: string
  defaultParam: number
}

const EXPERIMENTS: ExpMeta[] = [
  { kind: 'coin', name: 'Coin & Streaks', icon: Coins, blurb: 'Probability of a run of heads.', theory: 'P = 1 ⁄ 2ᴸ', defaultParam: 5 },
  { kind: 'dice', name: 'Dice Sum', icon: Dices, blurb: 'Frequency of a chosen two-dice total.', theory: 'combos ⁄ 36', defaultParam: 7 },
  { kind: 'monty', name: 'Monty Hall', icon: DoorOpen, blurb: 'Switch vs stay win rate.', theory: '2⁄3 vs 1⁄3', defaultParam: 1 },
  { kind: 'birthday', name: 'Birthday Paradox', icon: Cake, blurb: 'Chance two people share a birthday.', theory: '1 − 365!/((365−k)!·365ᵏ)', defaultParam: 23 },
  { kind: 'buffon', name: "Buffon's Needle", icon: Ruler, blurb: 'Estimate π by dropping needles.', theory: 'π ≈ 2n ⁄ crossings', defaultParam: 0 },
  { kind: 'pi', name: 'π by Random Points', icon: Target, blurb: 'Monte Carlo π from a quarter circle.', theory: 'π ≈ 4 · inside ⁄ n', defaultParam: 0 },
]

const TRIALS = [100, 1000, 10000, 100000]

export function ProbabilityLab({ nav }: { nav: Nav }) {
  const [kind, setKind] = useState<ExperimentKind>('coin')
  const [params, setParams] = useState<Record<ExperimentKind, number>>({
    coin: 5,
    dice: 7,
    monty: 1,
    birthday: 23,
    buffon: 0,
    pi: 0,
  })
  const [trials, setTrials] = useState(10000)
  const [result, setResult] = useState<ExperimentResult | null>(null)
  const [running, setRunning] = useState(false)
  const [prediction, setPrediction] = useState('')

  const meta = EXPERIMENTS.find((e) => e.kind === kind)!
  const param = params[kind]

  function setParam(v: number) {
    setParams((p) => ({ ...p, [kind]: v }))
    setResult(null)
  }

  function run() {
    setRunning(true)
    setTimeout(() => {
      setResult(runExperiment(kind, trials, param))
      setRunning(false)
    }, 20)
  }

  const absErr = result ? Math.abs(result.experimental - result.theoretical) : 0

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-5">
      <PageHeader
        nav={nav}
        kicker="Where luck becomes a graph"
        title="Probability Lab"
        subtitle="Run up to 100,000 trials and watch experimental results converge on the theory — the Law of Large Numbers, live."
      />

      {/* experiment selector */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {EXPERIMENTS.map((e) => (
          <button
            key={e.kind}
            onClick={() => {
              setKind(e.kind)
              setResult(null)
            }}
            className={cx(
              'flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors',
              kind === e.kind
                ? 'border-gold-600/60 bg-gold-600/15'
                : 'border-white/10 bg-ink-800/70 hover:border-white/25',
            )}
          >
            <e.icon size={22} className={kind === e.kind ? 'text-gold-400' : 'text-white/60'} />
            <span className={cx('text-xs font-semibold', kind === e.kind ? 'text-gold-200' : 'text-white/70')}>
              {e.name}
            </span>
          </button>
        ))}
      </div>

      {/* config */}
      <Card className="mt-5 p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-white">
              <meta.icon size={20} className="text-gold-500" /> {meta.name}
            </h3>
            <p className="mt-0.5 text-sm text-white/55">{meta.blurb}</p>
          </div>
          <Pill tone="gold">theory: {meta.theory}</Pill>
        </div>

        <ParamControl kind={kind} param={param} setParam={setParam} />

        {/* streak prediction */}
        {kind === 'coin' && (
          <div className="mt-4 rounded-xl border border-white/10 bg-ink-700/50 p-3">
            <div className="label-muted mb-1.5">Streak Hunt — predict first!</div>
            <p className="mb-2 text-sm text-white/60">
              Before running: what do you think the probability of {param} heads in a row is?
            </p>
            <div className="flex items-center gap-2">
              <input
                value={prediction}
                onChange={(e) => setPrediction(e.target.value)}
                placeholder="e.g. 3"
                inputMode="decimal"
                className="w-28 rounded-lg border border-white/15 bg-ink-900/70 px-3 py-2 text-center font-mono text-white outline-none focus:border-gold-600/60"
              />
              <span className="text-sm text-white/50">%</span>
              {result && prediction && (
                <span className="ml-2 text-sm text-white/60">
                  You guessed {prediction}% · truth is {pct(1 / 2 ** param, 2)}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="mt-4">
          <div className="label-muted mb-2">Number of trials</div>
          <div className="flex flex-wrap items-center gap-2">
            {TRIALS.map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTrials(t)
                  setResult(null)
                }}
                className={cx(
                  'rounded-lg border px-3 py-2 text-sm font-semibold',
                  trials === t
                    ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                    : 'border-white/10 bg-ink-700/60 text-white/60',
                )}
              >
                {t.toLocaleString('en-IN')}
              </button>
            ))}
            <Button className="ml-auto" onClick={run} disabled={running}>
              <Play size={15} fill="currentColor" /> Run {trials.toLocaleString('en-IN')} trials
            </Button>
          </div>
        </div>
      </Card>

      {/* results */}
      {result ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <ResultStat
              label="Experimental"
              value={result.unit === 'probability' ? pct(result.experimental, 3) : num(result.experimental, 4)}
              tone="gold"
            />
            <ResultStat
              label="Theoretical"
              value={result.unit === 'probability' ? pct(result.theoretical, 3) : num(result.theoretical, 4)}
            />
            <ResultStat
              label="Absolute error"
              value={result.unit === 'probability' ? pct(absErr, 3) : num(absErr, 4)}
              tone={absErr < (result.unit === 'probability' ? 0.02 : 0.05) ? 'good' : 'default'}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
            <Card className="p-5">
              <h4 className="mb-3 font-display text-base font-semibold text-white">
                Convergence toward the theoretical value
              </h4>
              <ConvergenceChart
                data={result.points}
                theoretical={result.theoretical}
                yLabel={result.unit === 'probability' ? 'P' : 'estimate'}
                domain={result.domain}
              />
            </Card>

            {result.scatter && (
              <Card className="p-5">
                <h4 className="mb-3 font-display text-base font-semibold text-white">Random points</h4>
                <PiScatter scatter={result.scatter} />
                <p className="mt-2 text-center text-[11px] text-white/40">
                  {result.scatter.length.toLocaleString('en-IN')} of{' '}
                  {trials.toLocaleString('en-IN')} points shown
                </p>
              </Card>
            )}
          </div>

          <p className="text-center text-sm text-white/45">
            With {trials.toLocaleString('en-IN')} trials the experimental result sits within{' '}
            {result.unit === 'probability' ? pct(absErr, 3) : num(absErr, 4)} of theory. Increase the
            trials and the gap shrinks — that is the Law of Large Numbers.
          </p>
        </motion.div>
      ) : (
        <Card className="mt-5 flex flex-col items-center gap-2 p-10 text-center">
          <FlaskConical size={30} className="text-gold-500/50" />
          <p className="text-sm text-white/50">
            Configure the experiment above and press Run to see theory and experiment converge.
          </p>
        </Card>
      )}
    </div>
  )
}

function ParamControl({
  kind,
  param,
  setParam,
}: {
  kind: ExperimentKind
  param: number
  setParam: (v: number) => void
}) {
  if (kind === 'buffon' || kind === 'pi') {
    return (
      <p className="rounded-lg border border-white/10 bg-ink-700/50 px-3 py-2 text-sm text-white/55">
        No parameters — just choose the number of trials and run. More trials → a sharper estimate of
        π ≈ 3.14159.
      </p>
    )
  }
  if (kind === 'monty') {
    return (
      <div className="flex gap-2">
        {[
          { v: 1, label: 'Always switch' },
          { v: 0, label: 'Always stay' },
        ].map((o) => (
          <button
            key={o.v}
            onClick={() => setParam(o.v)}
            className={cx(
              'rounded-lg border px-4 py-2 text-sm font-semibold',
              param === o.v
                ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                : 'border-white/10 bg-ink-700/60 text-white/60',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    )
  }
  if (kind === 'coin') {
    return (
      <div>
        <div className="label-muted mb-2">Streak length (heads in a row)</div>
        <div className="flex gap-2">
          {[1, 2, 3, 5, 10].map((v) => (
            <button
              key={v}
              onClick={() => setParam(v)}
              className={cx(
                'h-10 w-12 rounded-lg border text-sm font-semibold',
                param === v
                  ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                  : 'border-white/10 bg-ink-700/60 text-white/60',
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (kind === 'dice') {
    return (
      <div>
        <div className="label-muted mb-2">Target sum</div>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: 11 }, (_, i) => i + 2).map((v) => (
            <button
              key={v}
              onClick={() => setParam(v)}
              className={cx(
                'h-9 w-9 rounded-lg border text-sm font-semibold',
                param === v
                  ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                  : 'border-white/10 bg-ink-700/60 text-white/60',
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    )
  }
  // birthday
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="label-muted">Group size</span>
        <span className="font-mono text-gold-300">{param} people</span>
      </div>
      <input
        type="range"
        min={2}
        max={60}
        value={param}
        onChange={(e) => setParam(Number(e.target.value))}
        className="w-full accent-gold-500"
      />
      <div className="mt-1 flex justify-between text-[11px] text-white/35">
        <span>2</span>
        <span>23 — the famous tipping point</span>
        <span>60</span>
      </div>
    </div>
  )
}

function ResultStat({
  label,
  value,
  tone = 'default',
}: {
  label: string
  value: string
  tone?: 'default' | 'gold' | 'good'
}) {
  const toneClass = { default: 'text-white', gold: 'text-gold-400', good: 'text-emerald-300' }[tone]
  return (
    <div className="rounded-xl border border-white/10 bg-ink-800/70 px-3 py-3 text-center">
      <div className="label-muted">{label}</div>
      <div className={cx('mt-1 font-mono text-xl font-bold', toneClass)}>{value}</div>
    </div>
  )
}

function PiScatter({ scatter }: { scatter: Array<{ x: number; y: number; inside: boolean }> }) {
  const S = 200
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-48 w-48 rounded-lg bg-ink-900">
      <path d={`M 0 ${S} L 0 0 L ${S} 0`} fill="none" stroke="rgba(19,36,74,0.25)" />
      <path
        d={`M ${S} ${S} L 0 ${S} A ${S} ${S} 0 0 0 ${S} 0 Z`}
        fill="rgba(140,28,43,0.06)"
        stroke="rgba(140,28,43,0.4)"
      />
      {scatter.map((p, i) => (
        <circle
          key={i}
          cx={p.x * S}
          cy={S - p.y * S}
          r={0.9}
          fill={p.inside ? '#8c1c2b' : 'rgba(19,36,74,0.35)'}
        />
      ))}
    </svg>
  )
}
