import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Layers, RefreshCw } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { shuffle } from '../../../lib/rng'
import { buildDeck, rankValue, RANKS, SUITS, type Card as PCard, type Rank, type Suit } from '../../../lib/probability'
import { useGameStore } from '../../../store/useGameStore'
import { pct, signedCredits, num } from '../../../lib/format'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { sfx } from '../../../lib/sound'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'

const META = GAMES.find((g) => g.id === 'cards')!
const FACES: Rank[] = ['J', 'Q', 'K']

type CardBet =
  | { kind: 'color'; red: boolean }
  | { kind: 'hilo'; higher: boolean }
  | { kind: 'suit'; suit: Suit }
  | { kind: 'ace' }
  | { kind: 'face' }
  | { kind: 'rank'; rank: Rank }

function cardWins(bet: CardBet, next: PCard, ref: PCard): 'win' | 'loss' | 'push' {
  switch (bet.kind) {
    case 'color':
      return next.red === bet.red ? 'win' : 'loss'
    case 'hilo': {
      const a = rankValue(next.rank)
      const b = rankValue(ref.rank)
      if (a === b) return 'push'
      return (bet.higher ? a > b : a < b) ? 'win' : 'loss'
    }
    case 'suit':
      return next.suit === bet.suit ? 'win' : 'loss'
    case 'ace':
      return next.rank === 'A' ? 'win' : 'loss'
    case 'face':
      return FACES.includes(next.rank) ? 'win' : 'loss'
    case 'rank':
      return next.rank === bet.rank ? 'win' : 'loss'
  }
}

/** Live odds from the current remaining deck (conditional probability). */
function oddsOf(bet: CardBet, deck: PCard[], ref: PCard) {
  const N = deck.length
  let win = 0
  let tie = 0
  for (const c of deck) {
    const o = cardWins(bet, c, ref)
    if (o === 'win') win++
    else if (o === 'push') tie++
  }
  const p = N > 0 ? win / N : 0
  const mult = win > 0 ? (N - tie) / win : 0
  return { N, win, tie, p, mult }
}

function label(bet: CardBet): string {
  switch (bet.kind) {
    case 'color':
      return bet.red ? 'Red' : 'Black'
    case 'hilo':
      return bet.higher ? 'Higher' : 'Lower'
    case 'suit':
      return `Suit ${bet.suit}`
    case 'ace':
      return 'Ace'
    case 'face':
      return 'Face card'
    case 'rank':
      return `Rank ${bet.rank}`
  }
}

export function Cards({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function freshDeck(): { deck: PCard[]; ref: PCard } {
  const d = shuffle(buildDeck())
  const ref = d.pop()!
  return { deck: d, ref }
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [{ deck, ref }, setState] = useState(freshDeck)
  const [stake, setStake] = useState(100)
  const [bet, setBet] = useState<CardBet>({ kind: 'color', red: true })
  const [flipping, setFlipping] = useState(false)
  const [last, setLast] = useState<{ card: PCard; outcome: 'win' | 'loss' | 'push'; profit: number } | null>(null)
  const [drawnCount, setDrawnCount] = useState(0)
  const [pending, setPending] = useState<PCard | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [shuffling, setShuffling] = useState(true)
  const timers = useRef<number[]>([])

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  useEffect(() => {
    later(() => setShuffling(false), 1100)
    sfx('flip')
    return () => timers.current.forEach((t) => window.clearTimeout(t))
  }, [])

  const odds = useMemo(() => oddsOf(bet, deck, ref), [bet, deck, ref])
  const canDraw = deck.length > 0 && balance >= META.minBet && stake <= balance && !flipping && !shuffling

  function draw() {
    if (!canDraw) return
    setFlipping(true)
    const next = deck[deck.length - 1]
    const outcome = cardWins(bet, next, ref)
    const profit =
      outcome === 'win' ? Math.round(stake * (odds.mult - 1)) : outcome === 'loss' ? -stake : 0
    // deal face-down from the deck → flip → settle
    setRevealed(false)
    setPending(next)
    sfx('flip')
    later(() => {
      setRevealed(true)
      sfx('flip')
    }, 650)
    later(() => {
      settle({
        game: 'cards',
        label: 'Cards',
        detail: `${label(bet)} · drew ${next.rank}${next.suit}`,
        stake,
        profit,
      })
      setState((s) => ({ deck: s.deck.slice(0, -1), ref: next }))
      setLast({ card: next, outcome, profit })
      setDrawnCount((c) => c + 1)
      setPending(null)
      setFlipping(false)
    }, 1350)
  }

  function reshuffle() {
    if (flipping) return
    setShuffling(true)
    sfx('flip')
    later(() => {
      setState(freshDeck())
      setLast(null)
      setDrawnCount(0)
      setShuffling(false)
    }, 1100)
  }

  // remaining composition
  const reds = deck.filter((c) => c.red).length

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card felt className="p-5 sm:p-7">
        <div className="flex items-center justify-center gap-4 py-2 sm:gap-8">
          <div className="text-center">
            <div className="label-muted mb-2">Current card</div>
            <FlipCard key={`ref-${ref.rank}${ref.suit}`} card={ref} faceUp />
          </div>
          <div className="text-center">
            <div className="label-muted mb-2">Deck · {deck.length}</div>
            <DeckStack count={deck.length} shuffling={shuffling} />
          </div>
          <div className="text-center">
            <div className="label-muted mb-2">Your draw</div>
            {pending ? (
              <FlipCard key={`d-${drawnCount}`} card={pending} faceUp={revealed} deal />
            ) : last ? (
              <FlipCard key={`d-${drawnCount - 1}`} card={last.card} faceUp />
            ) : (
              <CardBack />
            )}
          </div>
        </div>

        {last && (
          <div className="mt-4 flex justify-center">
            <Pill tone={last.outcome === 'win' ? 'good' : last.outcome === 'loss' ? 'bad' : 'default'}>
              {label(bet)} · {last.outcome === 'push' ? 'tie — stake returned' : last.outcome}{' '}
              {last.outcome !== 'push' && signedCredits(last.profit)}
            </Pill>
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
          <StatBox label="Cards left" value={`${deck.length}`} />
          <StatBox label="Reds left" value={`${reds}`} />
          <StatBox label="Blacks left" value={`${deck.length - reds}`} />
        </div>
        {deck.length === 0 && (
          <p className="mt-3 text-center text-sm text-gold-400">
            Deck exhausted — shuffle a new one to continue.
          </p>
        )}
      </Card>

      <div className="space-y-4">
        <BetControl
          value={stake}
          onChange={setStake}
          min={META.minBet}
          max={META.maxBet}
          balance={balance}
          disabled={flipping || deck.length === 0}
        />

        <Card className="p-4">
          <h4 className="label-muted mb-2">Your prediction</h4>
          <Picker bet={bet} setBet={setBet} disabled={flipping} />
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
            <div className="rounded-lg border border-white/10 bg-ink-700/50 px-2 py-1.5">
              <div className="label-muted">Live chance</div>
              <div className="font-mono text-white">{pct(odds.p, 1)}</div>
              <div className="text-[10px] text-white/35">
                {odds.win}/{odds.N}
                {odds.tie > 0 && ` · ${odds.tie} tie`}
              </div>
            </div>
            <div className="rounded-lg border border-gold-600/30 bg-gold-600/10 px-2 py-1.5">
              <div className="label-muted text-gold-500/80">Returns</div>
              <div className="font-mono text-gold-300">{odds.mult ? `${num(odds.mult, 2)}×` : '—'}</div>
              <div className="text-[10px] text-gold-500/50">updates each draw</div>
            </div>
          </div>
        </Card>

        <div className="flex gap-2">
          <Button size="lg" className="flex-1" onClick={draw} disabled={!canDraw}>
            <Layers size={16} /> Draw card
          </Button>
          <Button size="lg" variant="ghost" onClick={reshuffle}>
            <RefreshCw size={16} />
          </Button>
        </div>
        <p className="text-center text-[11px] text-white/40">
          No replacement: every card you draw changes the odds for the next one.
        </p>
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

function Picker({
  bet,
  setBet,
  disabled,
}: {
  bet: CardBet
  setBet: (b: CardBet) => void
  disabled: boolean
}) {
  const active = (b: CardBet) => JSON.stringify(b) === JSON.stringify(bet)
  const Btn = ({ b, children, cls }: { b: CardBet; children: ReactNode; cls?: string }) => (
    <button
      disabled={disabled}
      onClick={() => setBet(b)}
      className={cx(
        'rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
        active(b)
          ? 'border-gold-400 bg-gold-600/20 text-gold-200'
          : 'border-white/10 bg-ink-700/60 text-white/70 hover:border-white/25',
        cls,
      )}
    >
      {children}
    </button>
  )
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        <Btn b={{ kind: 'color', red: true }} cls="!text-red-200">
          Red
        </Btn>
        <Btn b={{ kind: 'color', red: false }}>Black</Btn>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Btn b={{ kind: 'hilo', higher: true }}>Higher ↑</Btn>
        <Btn b={{ kind: 'hilo', higher: false }}>Lower ↓</Btn>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <Btn b={{ kind: 'ace' }}>Ace</Btn>
        <Btn b={{ kind: 'face' }}>Face</Btn>
        <div className="grid grid-cols-4 gap-1 rounded-lg">
          {SUITS.map((s) => (
            <Btn key={s} b={{ kind: 'suit', suit: s }} cls={s === '♥' || s === '♦' ? '!text-red-200 !px-0' : '!px-0'}>
              {s}
            </Btn>
          ))}
        </div>
      </div>
      <div className="label-muted pt-1">Exact rank</div>
      <div className="grid grid-cols-7 gap-1">
        {RANKS.map((r) => (
          <Btn key={r} b={{ kind: 'rank', rank: r }} cls="!px-0">
            {r}
          </Btn>
        ))}
      </div>
    </div>
  )
}

function CardFace({ card }: { card: PCard }) {
  return (
    <div
      className={cx(
        'flex h-28 w-20 flex-col justify-between rounded-xl border-2 bg-[#ffffff] p-2 shadow-lg sm:h-32 sm:w-24',
        card.red ? 'text-casino-red' : 'text-[#13244a]',
      )}
      style={{ borderColor: 'rgba(19,36,74,0.18)' }}
    >
      <div className="text-left text-lg font-bold leading-none">
        {card.rank}
        <div className="text-base">{card.suit}</div>
      </div>
      <div className="text-center text-3xl">{card.suit}</div>
      <div className="rotate-180 text-left text-lg font-bold leading-none">
        {card.rank}
        <div className="text-base">{card.suit}</div>
      </div>
    </div>
  )
}

function CardBack() {
  return (
    <div
      className="flex h-28 w-20 items-center justify-center rounded-xl border-2 border-coin-400 shadow-lg sm:h-32 sm:w-24"
      style={{
        background:
          'repeating-linear-gradient(45deg, #b82a3a 0 8px, #8c1c2b 8px 16px)',
      }}
    >
      <div className="flex h-[86%] w-[80%] items-center justify-center rounded-lg border-2 border-coin-300/80 bg-white/10">
        <span className="text-2xl">🎴</span>
      </div>
    </div>
  )
}

/** 3D flipping card. `deal` makes it fly in from the deck face-down before flipping. */
function FlipCard({ card, faceUp, deal }: { card: PCard; faceUp: boolean; deal?: boolean }) {
  return (
    <div style={{ perspective: 800 }}>
      <motion.div
        className="relative h-28 w-20 sm:h-32 sm:w-24"
        style={{ transformStyle: 'preserve-3d' }}
        initial={deal ? { x: -120, y: -10, rotate: -14, rotateY: 180, scale: 0.85, opacity: 0 } : { rotateY: faceUp ? 0 : 180, scale: 0.9, y: 14, opacity: 0 }}
        animate={{ x: 0, y: faceUp && deal ? [-18, 0] : 0, rotate: 0, rotateY: faceUp ? 0 : 180, scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 170, damping: 16 }}
      >
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
          <CardFace card={card} />
        </div>
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
          <CardBack />
        </div>
      </motion.div>
    </div>
  )
}

/** A stack of card backs; riffles left/right while shuffling. */
function DeckStack({ count, shuffling }: { count: number; shuffling: boolean }) {
  const layers = Math.max(1, Math.min(7, Math.ceil(count / 8)))
  return (
    <div className="relative h-28 w-20 sm:h-32 sm:w-24">
      {Array.from({ length: layers }, (_, i) => (
        <motion.div
          key={i}
          className="absolute left-0 top-0"
          style={{ zIndex: i }}
          animate={
            shuffling
              ? { x: [0, i % 2 ? 46 : -46, 0], y: [i * -2, i * -2 - 10, i * -2], rotate: [0, i % 2 ? 14 : -14, 0] }
              : { x: 0, y: i * -2, rotate: 0 }
          }
          transition={{ duration: 0.55, repeat: shuffling ? 2 : 0, delay: i * 0.05 }}
        >
          <CardBack />
        </motion.div>
      ))}
    </div>
  )
}

// ---------- Mathematics ----------
function Maths() {
  return (
    <MathPanel>
      <p>
        A standard deck has 52 cards. Because you draw <em>without replacement</em>, every card that
        leaves the deck changes the probabilities for the next — this is conditional probability in
        action.
      </p>
      <KeyFacts
        items={[
          { k: 'Deck size', v: '52' },
          { k: 'P(red), fresh', v: '26⁄52 = 50%' },
          { k: 'House edge', v: 'fair odds' },
        ]}
      />
      <h4 className="font-semibold text-white">Why the odds move</h4>
      <p>
        Suppose 12 cards have already been dealt and 8 of them were red. Only 40 cards remain, of
        which 18 are red. The probability the next card is red is no longer 50%:
      </p>
      <Formula>P(red | 12 seen, 8 red) = 18 ⁄ 40 = 45%</Formula>
      <p>
        The game recomputes this live for whatever you bet on, and pays the fair multiplier
        1 ⁄ P(win). Early in the deck a suit bet pays about 4×; as that suit drains, the multiplier
        climbs.
      </p>
      <h4 className="font-semibold text-white">Higher / lower and ties</h4>
      <p>
        For a higher-or-lower bet, cards of equal rank are a tie and your stake is returned. The fair
        multiplier therefore excludes ties: mult = (remaining − ties) ⁄ winners, keeping the expected
        value at zero.
      </p>
    </MathPanel>
  )
}

// ---------- Simulation ----------
function dealRedWalk() {
  const deck = shuffle(buildDeck())
  const points: Array<{ draw: number; pRed: number }> = []
  let reds = deck.filter((c) => c.red).length
  let remaining = deck.length
  for (let i = 0; i < deck.length; i++) {
    points.push({ draw: i, pRed: reds / remaining })
    const c = deck[i]
    if (c.red) reds--
    remaining--
  }
  return points
}

function Simulate() {
  const [points, setPoints] = useState(dealRedWalk)

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">
          Watch conditional probability move
        </h3>
        <p className="mb-4 text-sm text-white/55">
          For one freshly shuffled deck, this traces P(next card is red) <em>before</em> each draw.
          It starts at exactly 50% and jumps every time a card is revealed — ending at 0 or 1 when the
          last card is certain.
        </p>
        <Button onClick={() => setPoints(dealRedWalk())}>
          <RefreshCw size={15} /> Deal a fresh deck
        </Button>
      </Card>

      <Card className="p-5">
        <div className="h-72 w-full">
          <ResponsiveContainer>
            <LineChart data={points} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid stroke="rgba(19,36,74,0.1)" vertical={false} />
              <XAxis
                dataKey="draw"
                tick={{ fontSize: 11, fill: 'rgba(19,36,74,0.6)' }}
                stroke="rgba(19,36,74,0.1)"
                label={{ value: 'cards drawn', position: 'insideBottom', offset: -2, style: { fontSize: 11, fill: 'rgba(255,255,255,0.4)' } }}
              />
              <YAxis
                domain={[0, 1]}
                tick={{ fontSize: 11, fill: 'rgba(19,36,74,0.6)' }}
                stroke="rgba(19,36,74,0.1)"
                tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                width={44}
              />
              <Tooltip
                contentStyle={{ background: '#ffffff', border: '1px solid rgba(19,36,74,0.2)', borderRadius: 10, fontSize: 12 }}
                formatter={(v: number) => [`${(v * 100).toFixed(1)}%`, 'P(next red)']}
                labelFormatter={(l) => `after ${l} draws`}
              />
              <ReferenceLine y={0.5} stroke="#1d6f8f" strokeDasharray="5 4" />
              <Line type="stepAfter" dataKey="pRed" stroke="#8c1c2b" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-center text-xs text-white/40">
          The dashed line is the starting 50%. Notice how the probability is pulled back toward it
          whenever the deck re-balances — memory, not luck.
        </p>
      </Card>
    </div>
  )
}
