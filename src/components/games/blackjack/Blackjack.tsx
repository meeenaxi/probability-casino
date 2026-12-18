import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronsUp, Hand, Lightbulb, Plus, RefreshCw, Sparkles } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import type { Card as PCard } from '../../../lib/probability'
import { useGameStore } from '../../../store/useGameStore'
import { pct, signedCredits } from '../../../lib/format'
import { sfx } from '../../../lib/sound'
import { Button, Card, Pill, cx } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import {
  RESHUFFLE_AT,
  STRATEGIES,
  advise,
  bjRank,
  buildShoe,
  bustChance,
  dealerDistribution,
  handValue,
  hardBustProbability,
  isBlackjack,
  simulateStrategy,
  type Action,
  type StrategyId,
} from './logic'

const META = GAMES.find((g) => g.id === 'blackjack')!

export function Blackjack({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

// ---------------------------------------------------------------------------
// Round state
// ---------------------------------------------------------------------------
type Phase = 'idle' | 'dealing' | 'player' | 'dealer' | 'done'
type Kind = 'blackjack' | 'win' | 'push' | 'lose' | 'bust'

interface Round {
  phase: Phase
  player: PCard[]
  dealer: PCard[]
  holeHidden: boolean
  doubled: boolean
  result: { kind: Kind; profit: number; text: string } | null
}

const EMPTY: Round = {
  phase: 'idle',
  player: [],
  dealer: [],
  holeHidden: true,
  doubled: false,
  result: null,
}

function Play() {
  const { balance, settle } = useGameStore((s) => ({ balance: s.balance, settle: s.settle }))
  const [stake, setStake] = useState(100)
  const [round, setRound] = useState<Round>(EMPTY)
  const [shoeCount, setShoeCount] = useState(0)
  const [shuffling, setShuffling] = useState(true)
  const [hints, setHints] = useState(false)

  const shoe = useRef<PCard[]>([])
  const live = useRef<Round>(EMPTY)
  const stakeRef = useRef(stake)
  const timers = useRef<number[]>([])
  stakeRef.current = stake

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  const patch = (p: Partial<Round>) => {
    live.current = { ...live.current, ...p }
    setRound(live.current)
  }
  const draw = (): PCard => {
    const c = shoe.current.pop()!
    setShoeCount(shoe.current.length)
    return c
  }

  useEffect(() => {
    shoe.current = buildShoe()
    setShoeCount(shoe.current.length)
    sfx('flip')
    later(() => setShuffling(false), 1000)
    return () => timers.current.forEach((t) => window.clearTimeout(t))
  }, [])

  const busy = round.phase === 'dealing' || round.phase === 'dealer'
  const inHand = round.phase === 'player' || busy
  const canDeal =
    !inHand && !shuffling && balance >= META.minBet && stake <= balance && stake >= META.minBet
  const canDouble =
    round.phase === 'player' && round.player.length === 2 && balance >= stake * 2

  // ---- dealing ----
  function deal() {
    if (!canDeal) return
    const go = () => {
      live.current = { ...EMPTY, phase: 'dealing' }
      setRound(live.current)
      const p1 = draw()
      const d1 = draw()
      const p2 = draw()
      const d2 = draw()
      sfx('click')
      const seq: Array<() => void> = [
        () => patch({ player: [p1] }),
        () => patch({ dealer: [d1] }),
        () => patch({ player: [p1, p2] }),
        () => patch({ dealer: [d1, d2] }),
      ]
      seq.forEach((fn, i) =>
        later(() => {
          sfx('flip')
          fn()
        }, 120 + i * 380),
      )
      later(() => {
        const pBJ = isBlackjack([p1, p2])
        const dBJ = isBlackjack([d1, d2])
        if (pBJ || dBJ) {
          patch({ holeHidden: false })
          sfx('flip')
          later(() => resolve([p1, p2], [d1, d2], false), 800)
        } else {
          patch({ phase: 'player' })
        }
      }, 120 + 4 * 380 + 150)
    }
    if (shoe.current.length < RESHUFFLE_AT) {
      setShuffling(true)
      sfx('flip')
      later(() => {
        shoe.current = buildShoe()
        setShoeCount(shoe.current.length)
        setShuffling(false)
        go()
      }, 1100)
    } else go()
  }

  // ---- settlement ----
  function resolve(player: PCard[], dealer: PCard[], doubled: boolean) {
    const s = stakeRef.current
    const wager = doubled ? s * 2 : s
    const pv = handValue(player).total
    const dv = handValue(dealer).total
    let kind: Kind
    let profit: number
    let text: string
    if (pv > 21) {
      kind = 'bust'
      profit = -wager
      text = 'Bust!'
    } else if (isBlackjack(player) && !isBlackjack(dealer)) {
      kind = 'blackjack'
      profit = Math.round(s * 1.5)
      text = 'Blackjack!'
    } else if (isBlackjack(dealer) && !isBlackjack(player)) {
      kind = 'lose'
      profit = -wager
      text = 'Dealer blackjack'
    } else if (dv > 21) {
      kind = 'win'
      profit = wager
      text = 'Dealer busts — you win'
    } else if (pv > dv) {
      kind = 'win'
      profit = wager
      text = 'You win'
    } else if (pv === dv) {
      kind = 'push'
      profit = 0
      text = 'Push — stake returned'
    } else {
      kind = 'lose'
      profit = -wager
      text = 'Dealer wins'
    }
    settle({
      game: 'blackjack',
      label: 'Blackjack',
      detail: `${kind === 'blackjack' ? 'Natural' : `You ${pv > 21 ? 'bust' : pv}`} vs dealer ${dv > 21 ? 'bust' : dv}${doubled ? ' · doubled' : ''}`,
      stake: wager,
      profit,
    })
    patch({ phase: 'done', holeHidden: false, result: { kind, profit, text } })
  }

  // ---- dealer's turn ----
  function dealerPlay(player: PCard[], doubled: boolean) {
    patch({ phase: 'dealer', holeHidden: false })
    sfx('flip')
    const step = () => {
      const dealer = live.current.dealer
      if (handValue(dealer).total < 17) {
        const c = draw()
        sfx('flip')
        patch({ dealer: [...dealer, c] })
        later(step, 800)
      } else {
        later(() => resolve(player, live.current.dealer, doubled), 650)
      }
    }
    later(step, 800)
  }

  // ---- player actions ----
  function hit() {
    if (round.phase !== 'player') return
    const c = draw()
    sfx('flip')
    const player = [...live.current.player, c]
    patch({ player })
    const v = handValue(player).total
    if (v > 21) {
      patch({ phase: 'dealer', holeHidden: false })
      later(() => resolve(player, live.current.dealer, false), 900)
    } else if (v === 21) {
      patch({ phase: 'dealer' })
      later(() => dealerPlay(player, false), 600)
    }
  }

  function stand() {
    if (round.phase !== 'player') return
    dealerPlay(live.current.player, live.current.doubled)
  }

  function doubleDown() {
    if (!canDouble) return
    sfx('coin')
    const c = draw()
    sfx('flip')
    const player = [...live.current.player, c]
    patch({ player, doubled: true, phase: 'dealer' })
    if (handValue(player).total > 21) {
      patch({ holeHidden: false })
      later(() => resolve(player, live.current.dealer, true), 900)
    } else later(() => dealerPlay(player, true), 700)
  }

  // ---- derived display ----
  const pv = handValue(round.player)
  const dealerShown = round.holeHidden ? round.dealer.slice(0, 1) : round.dealer
  const dv = handValue(dealerShown)
  const up = round.dealer.length ? bjRank(round.dealer[0]) : 0

  const advice = useMemo(() => {
    if (round.phase !== 'player' || !up) return null
    return advise(pv.hard, pv.ace, up, round.player.length === 2)
  }, [round.phase, round.player, up, pv.hard, pv.ace])

  const bust = round.phase === 'player' ? bustChance(round.player, shoe.current) : null

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      {/* ---------------- table ---------------- */}
      <div
        className="relative overflow-hidden rounded-3xl border-[3px] border-coin-400 p-4 shadow-xl sm:p-6"
        style={{ background: '#17603f', boxShadow: 'inset 0 0 70px rgba(0,0,0,0.35), 0 14px 34px -18px rgba(19,36,74,0.5)' }}
      >
        {/* table markings */}
        <div className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 text-center">
          <div className="font-display text-sm font-semibold uppercase tracking-[0.35em] text-[#ffffff2e] sm:text-base">
            Blackjack pays 3 to 2
          </div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.3em] text-[#ffffff22]">
            Dealer stands on all 17
          </div>
        </div>

        {/* shoe */}
        <div className="absolute right-3 top-3 z-10 text-center sm:right-5 sm:top-4">
          <Shoe count={shoeCount} shuffling={shuffling} />
        </div>

        {/* dealer */}
        <div className="relative z-10 min-h-[9.5rem]">
          <HandLabel
            title="Dealer"
            total={round.dealer.length ? (round.holeHidden ? `${dv.total}` : `${dv.total}${dv.soft ? ' (soft)' : ''}`) : null}
            bust={!round.holeHidden && dv.total > 21}
          />
          <Hand_ cards={round.dealer} holeHidden={round.holeHidden} bust={!round.holeHidden && dv.total > 21} />
        </div>

        {/* result banner */}
        <div className="pointer-events-none relative z-20 flex h-16 items-center justify-center sm:h-20">
          <AnimatePresence>
            {round.result && <ResultBanner key="r" result={round.result} />}
            {!round.result && shuffling && (
              <motion.div
                key="s"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-full bg-[#00000040] px-4 py-1.5 text-sm font-semibold text-[#ffffff]"
              >
                Shuffling the shoe…
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* player */}
        <div className="relative z-10 min-h-[9.5rem]">
          <Hand_
            cards={round.player}
            bust={pv.total > 21}
            glow={round.result?.kind === 'win' || round.result?.kind === 'blackjack'}
          />
          <HandLabel
            title={`${useGameStore.getState().nickname ?? 'You'}`}
            total={round.player.length ? `${pv.total}${pv.soft && pv.total < 21 ? ' (soft)' : ''}` : null}
            bust={pv.total > 21}
            below
            doubled={round.doubled}
          />
        </div>

        {round.phase === 'idle' && !shuffling && (
          <p className="relative z-10 mt-3 text-center text-sm text-[#ffffffb3]">
            Set your bet and press <b>Deal</b>.
          </p>
        )}
      </div>

      {/* ---------------- controls ---------------- */}
      <div className="space-y-4">
        <BetControl
          value={stake}
          onChange={setStake}
          min={META.minBet}
          max={META.maxBet}
          balance={balance}
          disabled={inHand}
        />

        {inHand || round.phase === 'player' ? (
          <div className="grid grid-cols-3 gap-2">
            <Button size="lg" onClick={hit} disabled={round.phase !== 'player'}>
              <Plus size={16} /> Hit
            </Button>
            <Button size="lg" variant="outline" onClick={stand} disabled={round.phase !== 'player'}>
              <Hand size={16} /> Stand
            </Button>
            <Button size="lg" variant="felt" onClick={doubleDown} disabled={!canDouble}>
              <ChevronsUp size={16} /> 2×
            </Button>
          </div>
        ) : (
          <Button size="lg" className="w-full" onClick={deal} disabled={!canDeal}>
            <Sparkles size={16} /> {round.phase === 'done' ? 'Deal again' : 'Deal'}
          </Button>
        )}
        {round.phase === 'player' && !canDouble && round.player.length === 2 && (
          <p className="text-center text-[11px] text-white/40">Not enough balance to double.</p>
        )}

        {/* live maths */}
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="label-muted flex items-center gap-1.5">
              <Lightbulb size={13} className="text-gold-500" /> Live odds
            </h4>
            <button
              onClick={() => setHints((h) => !h)}
              className={cx(
                'rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                hints
                  ? 'border-gold-400 bg-gold-600/15 text-gold-300'
                  : 'border-white/15 text-white/55',
              )}
            >
              Strategy hint {hints ? 'on' : 'off'}
            </button>
          </div>

          {round.phase === 'player' && bust !== null ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <MiniFact label="Bust if you hit" value={pct(bust, 1)} />
                <MiniFact
                  label="Dealer busts (up-card)"
                  value={pct(dealerDistribution(up)[5], 1)}
                />
              </div>
              {hints && advice && <AdviceTable advice={advice} />}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-white/50">
              During your turn this shows the exact chance that one more card busts you — computed from
              the cards actually left in the shoe — and the dealer’s chance of busting.
            </p>
          )}
        </Card>

        {round.result && (
          <Pill
            tone={round.result.profit > 0 ? 'good' : round.result.profit < 0 ? 'bad' : 'default'}
            className="w-full justify-center"
          >
            {round.result.text} · {signedCredits(round.result.profit)}
          </Pill>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Visual pieces
// ---------------------------------------------------------------------------
function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-ink-700/50 px-2 py-1.5">
      <div className="label-muted !text-[10px]">{label}</div>
      <div className="mt-0.5 font-mono text-sm text-white">{value}</div>
    </div>
  )
}

const ACTION_LABEL: Record<Action, string> = { hit: 'Hit', stand: 'Stand', double: 'Double' }

function AdviceTable({ advice }: { advice: ReturnType<typeof advise> }) {
  const rows: Array<[Action, number | null]> = [
    ['stand', advice.stand],
    ['hit', advice.hit === -Infinity ? null : advice.hit],
    ['double', advice.double],
  ]
  return (
    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
      <div className="text-[11px] text-white/55">
        Best move: <b className="text-gold-400">{ACTION_LABEL[advice.best]}</b> · expected value per ₹1 bet
      </div>
      {rows.map(([a, ev]) => (
        <div
          key={a}
          className={cx(
            'flex items-center justify-between rounded-md border px-2.5 py-1 text-xs',
            advice.best === a ? 'border-gold-400 bg-gold-600/15' : 'border-white/10 bg-ink-700/40',
            ev === null && 'opacity-40',
          )}
        >
          <span className="font-semibold text-white/80">{ACTION_LABEL[a]}</span>
          <span className={cx('font-mono', ev !== null && ev < 0 ? 'text-red-300' : 'text-emerald-300')}>
            {ev === null ? '—' : `${ev >= 0 ? '+' : ''}${ev.toFixed(3)}`}
          </span>
        </div>
      ))}
    </motion.div>
  )
}

function HandLabel({
  title,
  total,
  bust,
  below,
  doubled,
}: {
  title: string
  total: string | null
  bust: boolean
  below?: boolean
  doubled?: boolean
}) {
  return (
    <div className={cx('flex items-center gap-2', below ? 'mt-2' : 'mb-2')}>
      <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffffffcc]">{title}</span>
      {total !== null && (
        <motion.span
          key={total + String(bust)}
          initial={{ scale: 1.6, y: -4 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 14 }}
          className={cx(
            'rounded-full px-2.5 py-0.5 font-mono text-sm font-bold',
            bust ? 'bg-casino-red text-[#ffffff]' : 'bg-[#ffffff] text-[#13244a]',
          )}
        >
          {bust ? `${total} · BUST` : total}
        </motion.span>
      )}
      {doubled && (
        <span className="rounded-full border border-coin-400 px-2 py-0.5 text-[10px] font-bold uppercase text-coin-300">
          Doubled
        </span>
      )}
    </div>
  )
}

function Hand_({
  cards,
  holeHidden,
  bust,
  glow,
}: {
  cards: PCard[]
  holeHidden?: boolean
  bust?: boolean
  glow?: boolean
}) {
  return (
    <motion.div
      animate={bust ? { x: [0, -10, 10, -7, 7, -3, 0] } : { x: 0 }}
      transition={{ duration: 0.5 }}
      className={cx(
        'flex min-h-[6.5rem] items-center rounded-2xl transition-shadow sm:min-h-[7.5rem]',
        glow && 'shadow-[0_0_0_3px_#f6c945,0_0_30px_6px_rgba(246,201,69,0.55)]',
      )}
    >
      {cards.length === 0 && (
        <div className="flex h-24 w-16 items-center justify-center rounded-xl border-2 border-dashed border-[#ffffff40] sm:h-28 sm:w-20" />
      )}
      <div className="flex -space-x-7 sm:-space-x-9">
        {cards.map((c, i) => (
          <PlayingCard
            key={`${c.rank}${c.suit}-${i}`}
            card={c}
            index={i}
            faceUp={!(holeHidden && i === 1)}
          />
        ))}
      </div>
    </motion.div>
  )
}

/** A card that flies in from the shoe, flipping as it lands. */
function PlayingCard({ card, faceUp, index }: { card: PCard; faceUp: boolean; index: number }) {
  return (
    <div style={{ perspective: 900, zIndex: index }}>
      <motion.div
        className="relative h-24 w-16 sm:h-28 sm:w-20"
        style={{ transformStyle: 'preserve-3d' }}
        initial={{ x: 180, y: -150, rotate: 28, rotateY: 180, scale: 0.65, opacity: 0 }}
        animate={{
          x: 0,
          y: 0,
          rotate: index % 2 ? 2 : -2,
          rotateY: faceUp ? 0 : 180,
          scale: 1,
          opacity: 1,
        }}
        transition={{ type: 'spring', stiffness: 120, damping: 15 }}
      >
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
          <Face card={card} />
        </div>
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
          <Back />
        </div>
      </motion.div>
    </div>
  )
}

function Face({ card }: { card: PCard }) {
  return (
    <div
      className={cx(
        'relative h-full w-full overflow-hidden rounded-xl border-2 bg-[#ffffff] shadow-lg',
        card.red ? 'text-casino-red' : 'text-[#13244a]',
      )}
      style={{ borderColor: 'rgba(19,36,74,0.18)' }}
    >
      <div className="absolute left-1.5 top-1 flex flex-col items-center text-sm font-bold leading-none sm:text-base">
        {card.rank}
        <span className="text-[11px] sm:text-sm">{card.suit}</span>
      </div>
      <div className="absolute inset-0 flex items-center justify-center text-3xl sm:text-4xl">
        {card.suit}
      </div>
      <div className="absolute bottom-1 right-1.5 flex rotate-180 flex-col items-center text-sm font-bold leading-none sm:text-base">
        {card.rank}
        <span className="text-[11px] sm:text-sm">{card.suit}</span>
      </div>
    </div>
  )
}

function Back() {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-xl border-2 border-coin-400 shadow-lg"
      style={{ background: 'repeating-linear-gradient(45deg, #b82a3a 0 8px, #8c1c2b 8px 16px)' }}
    >
      <div className="flex h-[84%] w-[76%] items-center justify-center rounded-lg border-2 border-coin-300/80 bg-[#ffffff1a]">
        <span className="font-display text-lg font-bold text-coin-300">S</span>
      </div>
    </div>
  )
}

/** The dealing shoe: a stack of card backs that riffles when reshuffling. */
function Shoe({ count, shuffling }: { count: number; shuffling: boolean }) {
  const layers = Math.max(1, Math.min(6, Math.ceil(count / 55)))
  return (
    <div>
      <div className="relative mx-auto h-16 w-11 sm:h-[4.5rem] sm:w-12">
        {Array.from({ length: layers }, (_, i) => (
          <motion.div
            key={i}
            className="absolute left-0 top-0 h-full w-full"
            style={{ zIndex: i }}
            animate={
              shuffling
                ? { x: [0, i % 2 ? 22 : -22, 0], y: [i * -2, i * -2 - 6, i * -2], rotate: [0, i % 2 ? 12 : -12, 0] }
                : { x: 0, y: i * -2, rotate: 0 }
            }
            transition={{ duration: 0.5, repeat: shuffling ? 2 : 0, delay: i * 0.05 }}
          >
            <Back />
          </motion.div>
        ))}
      </div>
      <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#ffffffb3]">
        {count} cards
      </div>
    </div>
  )
}

function ResultBanner({ result }: { result: NonNullable<Round['result']> }) {
  const win = result.profit > 0
  const push = result.profit === 0
  const big = result.kind === 'blackjack'
  return (
    <motion.div
      initial={{ scale: 0.2, rotate: -10, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      exit={{ scale: 0.6, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 13 }}
      className={cx(
        'rounded-2xl border-2 px-5 py-2 text-center shadow-2xl',
        big
          ? 'border-coin-300 bg-[#13244a] text-coin-300'
          : win
            ? 'border-[#bbf7d0] bg-[#15803d] text-[#ffffff]'
            : push
              ? 'border-[#ffffff80] bg-[#475569] text-[#ffffff]'
              : 'border-[#fecaca] bg-casino-red text-[#ffffff]',
      )}
    >
      <motion.div
        animate={big ? { scale: [1, 1.12, 1] } : undefined}
        transition={{ repeat: big ? 3 : 0, duration: 0.6 }}
        className="font-display text-xl font-bold sm:text-2xl"
      >
        {result.text}
      </motion.div>
      {!push && <div className="font-mono text-sm font-semibold">{signedCredits(result.profit)}</div>}
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Mathematics
// ---------------------------------------------------------------------------
function Maths() {
  const bustRows = [12, 13, 14, 15, 16, 17, 18, 19, 20].map((t) => ({
    t,
    p: hardBustProbability(t),
  }))
  const upRows = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1].map((u) => ({
    u,
    bust: dealerDistribution(u)[5],
  }))
  return (
    <MathPanel>
      <p>
        Blackjack is the one table where your <em>decisions</em> change the expected value. The deck
        has memory (cards leave the shoe), and you choose whether to hit, stand or double — so skill
        can shrink the house edge, though never remove it.
      </p>
      <KeyFacts
        items={[
          { k: 'Shoe', v: '6 decks · 312 cards' },
          { k: 'Natural 21', v: '8⁄169 ≈ 4.7%' },
          { k: 'House edge', v: '≈ 1% with best play' },
        ]}
      />

      <h4 className="font-semibold text-white">Chance of a natural blackjack</h4>
      <p>
        You need an ace and a ten-value card (10, J, Q, K), in either order. Ten-values are 4⁄13 of
        the deck, aces 1⁄13:
      </p>
      <Formula>P(natural) = 2 × (1⁄13) × (4⁄13) = 8⁄169 ≈ 4.73%</Formula>
      <p>A natural pays 3:2, which is worth +0.0710 per ₹1 bet on its own: 0.0473 × 1.5.</p>

      <h4 className="font-semibold text-white">The bust table</h4>
      <p>
        If you hold a hard total <em>t</em> and take one card, you bust whenever the card is larger
        than 21 − <em>t</em>. Because a ten-value card is four times as common as any other, the
        danger rises quickly:
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] text-left text-xs">
          <thead className="text-white/45">
            <tr>
              <th className="py-1">Your hard total</th>
              <th className="py-1">P(bust on a hit)</th>
              <th className="py-1">Bar</th>
            </tr>
          </thead>
          <tbody className="font-mono text-white/75">
            {bustRows.map((r) => (
              <tr key={r.t} className="border-t border-white/5">
                <td className="py-1.5">{r.t}</td>
                <td className="py-1.5">{pct(r.p, 1)}</td>
                <td className="py-1.5">
                  <div className="h-2 w-full max-w-[160px] rounded-full bg-ink-600">
                    <div className="h-2 rounded-full bg-casino-red" style={{ width: `${r.p * 100}%` }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="font-semibold text-white">Why the dealer’s up-card matters</h4>
      <p>
        The dealer must hit below 17, so a weak up-card (4, 5, 6) is likely to bust, while a 10 or
        ace is strong. That is why the correct play depends on what the dealer shows, not only on your
        own hand:
      </p>
      <div className="grid grid-cols-5 gap-1.5 text-center text-xs sm:grid-cols-10">
        {upRows.map((r) => (
          <div key={r.u} className="rounded-lg border border-white/10 bg-ink-700/50 px-1 py-1.5">
            <div className="label-muted !text-[10px]">{r.u === 1 ? 'A' : r.u}</div>
            <div className="font-mono text-white">{pct(r.bust, 0)}</div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-white/45">
        Probability the dealer busts for each up-card (infinite-deck model).
      </p>

      <h4 className="font-semibold text-white">Expected value of an action</h4>
      <p>
        The hint button computes, for your exact hand and the dealer’s up-card, the expected profit of
        each option by recursion over every card that could come next:
      </p>
      <Formula>EV(hit) = Σ P(card c) × EV(best play from the new hand)</Formula>
      <p>
        Doubling is allowed on your first two cards: you stake twice as much for exactly one more
        card, so it is only worth it when your hand is strong against the dealer’s weakness — e.g. a
        hard 11 against a 6.
      </p>
      <p className="text-[11px] text-white/45">
        Rules here: 6 decks, dealer stands on all 17, blackjack pays 3:2, double on any two cards,
        no splitting, insurance or surrender. The hints use an infinite-deck model, so they match the
        real shoe closely but not perfectly.
      </p>
    </MathPanel>
  )
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------
type SimResult = {
  rows: Array<{ id: StrategyId; average: number }>
  data: Array<Record<string, number>>
  hands: number
}

function Simulate() {
  const [hands, setHands] = useState(10000)
  const [res, setRes] = useState<SimResult | null>(null)
  const [running, setRunning] = useState(false)

  function run() {
    setRunning(true)
    window.setTimeout(() => {
      const runs = STRATEGIES.map((s) => ({ id: s.id, ...simulateStrategy(s.id, hands) }))
      const data = runs[0].points.map((p, i) => {
        const row: Record<string, number> = { trials: p.trials }
        runs.forEach((r) => (row[r.id] = r.points[i].value))
        return row
      })
      setRes({ rows: runs.map((r) => ({ id: r.id, average: r.average })), data, hands })
      setRunning(false)
    }, 30)
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">Skill vs. the house</h3>
        <p className="mb-4 text-sm text-white/55">
          Four players flat-bet ₹1 per hand on the same rules, each following a different strategy.
          Same game, same shoe size — only the decisions differ. Watch how far apart they end up.
        </p>
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {STRATEGIES.map((s) => (
            <div key={s.id} className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-ink-700/50 p-2.5">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} />
              <div>
                <div className="text-sm font-semibold text-white">{s.name}</div>
                <div className="text-xs text-white/50">{s.blurb}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[1000, 10000, 50000].map((v) => (
            <button
              key={v}
              onClick={() => setHands(v)}
              className={cx(
                'rounded-lg border px-3 py-2 text-sm font-semibold',
                hands === v
                  ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                  : 'border-white/10 bg-ink-700/60 text-white/60',
              )}
            >
              {v.toLocaleString('en-IN')}
            </button>
          ))}
          <Button className="ml-auto" onClick={run} disabled={running}>
            <RefreshCw size={15} className={running ? 'animate-spin' : ''} /> Deal {hands.toLocaleString('en-IN')} hands each
          </Button>
        </div>
      </Card>

      {res && (
        <>
          <Card className="p-5">
            <h4 className="mb-3 font-display text-base font-semibold text-white">
              Average return per ₹1 staked · {res.hands.toLocaleString('en-IN')} hands
            </h4>
            <div className="space-y-2">
              {STRATEGIES.map((s) => {
                const avg = res.rows.find((r) => r.id === s.id)!.average
                return (
                  <div key={s.id} className="flex items-center gap-3 text-sm">
                    <span className="w-32 shrink-0 font-semibold text-white/80 sm:w-40">{s.name}</span>
                    <div className="relative h-3 flex-1 rounded-full bg-ink-600">
                      <div className="absolute left-1/2 top-0 h-3 w-px bg-white/30" />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(50, Math.abs(avg) * 250)}%` }}
                        transition={{ type: 'spring', stiffness: 80, damping: 16 }}
                        className="absolute top-0 h-3 rounded-full"
                        style={{
                          background: s.color,
                          [avg < 0 ? 'right' : 'left']: '50%',
                        }}
                      />
                    </div>
                    <span className={cx('w-16 text-right font-mono text-xs', avg < 0 ? 'text-red-300' : 'text-emerald-300')}>
                      {pct(avg, 2)}
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-white/45">
              Every strategy loses on average — but the careless ones lose several times faster than
              basic strategy. Small samples are noisy; run 50,000 hands for a steadier picture.
            </p>
          </Card>

          <Card className="p-5">
            <h4 className="mb-3 font-display text-base font-semibold text-white">
              Running average return
            </h4>
            <div className="h-72 w-full">
              <ResponsiveContainer>
                <LineChart data={res.data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                  <CartesianGrid stroke="rgba(19,36,74,0.1)" vertical={false} />
                  <XAxis
                    dataKey="trials"
                    scale="log"
                    domain={['auto', 'auto']}
                    type="number"
                    tick={{ fontSize: 11, fill: 'rgba(19,36,74,0.6)' }}
                    stroke="rgba(19,36,74,0.1)"
                    tickFormatter={(v) => Number(v).toLocaleString('en-IN')}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'rgba(19,36,74,0.6)' }}
                    stroke="rgba(19,36,74,0.1)"
                    tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                    width={48}
                  />
                  <Tooltip
                    contentStyle={{ background: '#ffffff', border: '1px solid rgba(19,36,74,0.2)', borderRadius: 10, fontSize: 12 }}
                    formatter={(v: number, name: string) => [
                      `${(v * 100).toFixed(2)}%`,
                      STRATEGIES.find((s) => s.id === name)?.name ?? name,
                    ]}
                    labelFormatter={(l) => `after ${Number(l).toLocaleString('en-IN')} hands`}
                  />
                  <ReferenceLine y={0} stroke="#13244a" strokeDasharray="5 4" />
                  <Legend formatter={(v) => STRATEGIES.find((s) => s.id === v)?.name ?? v} />
                  {STRATEGIES.map((s) => (
                    <Line
                      key={s.id}
                      type="monotone"
                      dataKey={s.id}
                      stroke={s.color}
                      strokeWidth={s.id === 'basic' ? 3 : 2}
                      dot={false}
                      isAnimationActive
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-center text-xs text-white/40">
              The dashed line is break-even. Lines start jagged and settle — the Law of Large Numbers.
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
