import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Cherry, RefreshCw, Table2 } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { weightedIndex, randInt } from '../../../lib/rng'
import { useGameStore } from '../../../store/useGameStore'
import { pct, signedCredits, credits, num } from '../../../lib/format'
import { sfx } from '../../../lib/sound'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import { ConvergenceChart } from '../../shared/Charts'
import {
  SYMBOLS,
  WEIGHTS,
  evaluate,
  computeRTP,
  paytable,
  TOTAL_WEIGHT,
} from './logic'

const META = GAMES.find((g) => g.id === 'slots')!
const RTP = computeRTP()

export function Slots({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [stake, setStake] = useState(50)
  const [reels, setReels] = useState<number[]>([0, 1, 2])
  const [spinning, setSpinning] = useState<boolean[]>([false, false, false])
  const [last, setLast] = useState<{ type: string; profit: number } | null>(null)
  const [spins, setSpins] = useState(0)
  const [returned, setReturned] = useState(0)
  const [wagered, setWagered] = useState(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => window.clearInterval(t)), [])

  const anySpinning = spinning.some(Boolean)
  const canSpin = balance >= META.minBet && stake <= balance && !anySpinning

  function spin() {
    if (!canSpin) return
    setLast(null)
    const final = [weightedIndex(WEIGHTS), weightedIndex(WEIGHTS), weightedIndex(WEIGHTS)]
    setSpinning([true, true, true])

    // each reel cycles random symbols, then locks
    timers.current.forEach((t) => window.clearInterval(t))
    timers.current = [0, 1, 2].map((r) =>
      window.setInterval(() => {
        setReels((prev) => {
          const next = [...prev]
          next[r] = randInt(SYMBOLS.length)
          return next
        })
      }, 60),
    )

    const stopTimes = [650, 950, 1250]
    stopTimes.forEach((t, r) => {
      window.setTimeout(() => {
        window.clearInterval(timers.current[r])
        sfx('tick')
        setReels((prev) => {
          const next = [...prev]
          next[r] = final[r]
          return next
        })
        setSpinning((prev) => {
          const next = [...prev]
          next[r] = false
          return next
        })
        if (r === 2) {
          const res = evaluate(final)
          const profit = res.payout > 0 ? Math.round(stake * (res.payout - 1)) : -stake
          settle({
            game: 'slots',
            label: 'Slots',
            detail: `${res.type} · ${final.map((i) => SYMBOLS[i].name).join('-')}`,
            stake,
            profit,
          })
          setLast({ type: res.type, profit })
          setSpins((s) => s + 1)
          setReturned((x) => x + (res.payout > 0 ? stake * res.payout : 0))
          setWagered((x) => x + stake)
        }
      }, t)
    })
  }

  const sessionRtp = wagered > 0 ? returned / wagered : 0

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card felt className="p-5 sm:p-7">
        {/* machine */}
        <div className="relative mx-auto max-w-sm rounded-[28px] border-4 border-coin-400 bg-gradient-to-b from-candy-pink to-casino-red p-4 pt-6 shadow-[0_10px_0_#8c1c2b,0_20px_30px_-10px_rgba(19,36,74,0.5)]">
          <div className="absolute inset-x-6 top-2 flex justify-between">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                className={cx('h-2.5 w-2.5 rounded-full bg-coin-300', anySpinning ? 'animate-blink' : '')}
                style={{ animationDelay: `${(i % 4) * 0.15}s`, boxShadow: '0 0 8px #ffe27a' }}
              />
            ))}
          </div>
          <motion.div
            className="mb-3 text-center font-display text-2xl font-bold tracking-wide text-[#fff7c2] drop-shadow"
            animate={last && last.profit > 0 ? { scale: [1, 1.25, 1], rotate: [0, -4, 4, 0] } : {}}
            key={spins}
          >
            🍒 LUCKY REELS 🍒
          </motion.div>
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#13244a] p-3">
            {reels.map((sym, i) => (
              <Reel key={i} symbol={sym} spinning={spinning[i]} />
            ))}
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-coin opacity-90" />
        </div>

        <div className="mt-5 text-center">
          {last ? (
            <Pill tone={last.profit > 0 ? 'good' : 'bad'}>
              {last.type} · {signedCredits(last.profit)}
            </Pill>
          ) : (
            <p className="text-sm text-white/50">
              {anySpinning ? 'Spinning the reels…' : 'Set your bet and pull the lever.'}
            </p>
          )}
        </div>

        {spins > 0 && (
          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
            <StatBox label="Spins" value={`${spins}`} />
            <StatBox label="Your RTP" value={pct(sessionRtp, 1)} />
            <StatBox label="Theory RTP" value={pct(RTP, 1)} />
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
          disabled={anySpinning}
        />
        <Button size="lg" className="w-full" onClick={spin} disabled={!canSpin}>
          <Cherry size={18} /> Spin · {credits(stake)}
        </Button>

        <Card className="p-4">
          <h4 className="mb-2 flex items-center gap-1.5 label-muted">
            <Table2 size={13} className="text-gold-500" /> Paytable (per {credits(1)} staked)
          </h4>
          <div className="space-y-1 text-xs">
            {paytable().map((row) => (
              <div
                key={row.combo}
                className="flex items-center justify-between rounded-md bg-ink-700/50 px-2 py-1.5"
              >
                <span className="text-base">{row.glyph}</span>
                <span className="flex-1 px-2 text-white/60">{row.combo}</span>
                <span className="font-mono text-white/40">{pct(row.probability, 3)}</span>
                <span className="ml-2 font-mono font-semibold text-gold-300">{row.pays}×</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-white/40">
            Expected return {pct(RTP, 1)} — you lose about {pct(1 - RTP, 1)} of each stake on average.
          </p>
        </Card>
      </div>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-ink-700/50 px-2 py-1.5">
      <div className="label-muted">{label}</div>
      <div className="mt-0.5 font-mono text-sm text-white">{value}</div>
    </div>
  )
}

const REEL_H = 112

function Reel({ symbol, spinning }: { symbol: number; spinning: boolean }) {
  const strip = [...SYMBOLS, ...SYMBOLS, ...SYMBOLS]
  return (
    <div
      className="relative overflow-hidden rounded-2xl border-2 border-coin-400 bg-gradient-to-b from-[#ffffff] via-[#fff8e1] to-[#ffffff] shadow-inner"
      style={{ height: REEL_H }}
    >
      {spinning ? (
        <motion.div
          animate={{ y: [0, -REEL_H * SYMBOLS.length] }}
          transition={{ duration: 0.45, ease: 'linear', repeat: Infinity }}
          style={{ filter: 'blur(2.5px)' }}
        >
          {strip.map((s, i) => (
            <div key={i} className="flex items-center justify-center text-5xl sm:text-6xl" style={{ height: REEL_H }}>
              {s.glyph}
            </div>
          ))}
        </motion.div>
      ) : (
        <motion.div
          key={symbol + '-' + String(spinning)}
          initial={{ y: -REEL_H * 0.7 }}
          animate={{ y: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 11 }}
          className="flex items-center justify-center text-5xl sm:text-6xl"
          style={{ height: REEL_H }}
        >
          {SYMBOLS[symbol].glyph}
        </motion.div>
      )}
      {/* payline */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-casino-red/30" />
    </div>
  )
}

// ---------- Mathematics ----------
function Maths() {
  const pc = SYMBOLS[1].weight / TOTAL_WEIGHT
  return (
    <MathPanel>
      <p>
        Each reel is a weighted random pick from six symbols. Rarer symbols carry more weight toward
        the jackpot, and every probability is published — nothing is hidden.
      </p>
      <KeyFacts
        items={[
          { k: 'Reels', v: '3 independent' },
          { k: 'Return to player', v: pct(RTP, 1) },
          { k: 'House edge', v: pct(1 - RTP, 1) },
        ]}
      />
      <h4 className="font-semibold text-white">Symbol weights (per reel)</h4>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {SYMBOLS.map((s) => (
          <div key={s.id} className="rounded-lg border border-white/10 bg-ink-700/50 p-2 text-center">
            <div className="text-2xl">{s.glyph}</div>
            <div className="font-mono text-xs text-white/70">{pct(s.weight / TOTAL_WEIGHT, 0)}</div>
          </div>
        ))}
      </div>
      <h4 className="font-semibold text-white">Probability of a jackpot</h4>
      <p>Reels are independent, so three sevens is the product of three identical picks:</p>
      <Formula>P(7-7-7) = (3⁄100)³ = 0.000027 = 1 in 37,037</Formula>
      <h4 className="font-semibold text-white">Expected value &amp; RTP</h4>
      <p>
        Return to player is the sum over every winning combination of its probability times its
        payout:
      </p>
      <Formula>
        RTP = Σ P(combo) × pays = {num(RTP, 4)} ≈ {pct(RTP, 1)}
      </Formula>
      <p>
        So each {credits(100)} spin returns about {credits(Math.round(RTP * 100))} on average — an
        expected loss of {credits(Math.round((1 - RTP) * 100))} per spin. The two-cherry win (prob{' '}
        {pct(3 * pc * pc * (1 - pc), 1)}) lands often and keeps the game lively, while the rare
        jackpots supply the dream. Run the Simulate tab to watch the RTP settle onto {pct(RTP, 1)}.
      </p>
    </MathPanel>
  )
}

// ---------- Simulation ----------
function simulateSlots(n: number) {
  let returned = 0
  const points: Array<{ trials: number; value: number }> = []
  const marks = new Set<number>()
  for (let i = 1; i <= 60; i++) marks.add(Math.max(1, Math.round((n * i) / 60)))
  let hits = 0
  for (let i = 1; i <= n; i++) {
    const reels = [weightedIndex(WEIGHTS), weightedIndex(WEIGHTS), weightedIndex(WEIGHTS)]
    const res = evaluate(reels)
    returned += res.payout
    if (res.payout > 0) hits++
    if (marks.has(i)) points.push({ trials: i, value: returned / i })
  }
  return { returned, points, rtp: returned / n, hitRate: hits / n }
}

function Simulate() {
  const [n, setN] = useState(10000)
  const [res, setRes] = useState<ReturnType<typeof simulateSlots> | null>(null)
  const [running, setRunning] = useState(false)

  function run() {
    setRunning(true)
    setTimeout(() => {
      setRes(simulateSlots(n))
      setRunning(false)
    }, 20)
  }

  const chartData = useMemo(() => res?.points ?? [], [res])

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">
          Does the machine really return {pct(RTP, 1)}?
        </h3>
        <p className="mb-4 text-sm text-white/55">
          Spin thousands of times with a flat {credits(1)} bet and track the average return. It
          converges on the theoretical RTP — the house edge is mathematically guaranteed.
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
            <RefreshCw size={15} className={running ? 'animate-spin' : ''} /> Spin{' '}
            {n.toLocaleString('en-IN')}×
          </Button>
        </div>
      </Card>

      {res && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-semibold text-white">
              Return to player, running average
            </h4>
            <div className="flex gap-2">
              <Pill tone="gold">RTP {pct(res.rtp, 1)}</Pill>
              <Pill tone="default">hit rate {pct(res.hitRate, 1)}</Pill>
            </div>
          </div>
          <ConvergenceChart data={chartData} theoretical={RTP} yLabel="RTP" domain={[0.5, 1.4]} />
          <p className="mt-3 text-center text-xs text-white/40">
            Short sessions swing wildly — that volatility is what makes slots feel winnable. Over{' '}
            {n.toLocaleString('en-IN')} spins the average locks onto {pct(RTP, 1)}.
          </p>
        </Card>
      )}
    </div>
  )
}
