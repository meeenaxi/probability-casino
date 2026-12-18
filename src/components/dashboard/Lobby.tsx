import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Dice5,
  Play,
  Trophy,
  Lightbulb,
  TrendingUp,
  TrendingDown,
  ArrowRight,
} from 'lucide-react'
import type { Nav, View } from '../../lib/nav'
import type { GameId, GameMeta } from '../../lib/types'
import { GAMES, PROBABILITY_FACTS } from '../../data/games'
import { useGameStore, winRate, streakLabel } from '../../store/useGameStore'
import { useLeaderboard } from '../../lib/useLeaderboard'
import { credits, signedCredits } from '../../lib/format'
import { Button, Card, Pill } from '../ui/primitives'

export function Lobby({ nav }: { nav: Nav }) {
  const { nickname, balance, stats, history } = useGameStore((s) => ({
    nickname: s.nickname,
    balance: s.balance,
    stats: s.stats,
    history: s.history,
  }))
  const { rows: boardRows, myRank: rank, playerId } = useLeaderboard(5)

  const fact = useMemo(
    () => PROBABILITY_FACTS[new Date().getDate() % PROBABILITY_FACTS.length],
    [],
  )

  const recent = useMemo(() => {
    const seen = new Set<string>()
    const out: GameId[] = []
    for (const h of history) {
      if (h.game !== 'challenge' && !seen.has(h.game)) {
        seen.add(h.game)
        out.push(h.game as GameId)
      }
      if (out.length >= 4) break
    }
    return out
  }, [history])

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-3 py-6 sm:px-5">
      {/* Banner */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel-felt relative overflow-hidden p-6 sm:p-9"
      >
        <Marquee />
        <div className="relative z-10 max-w-2xl">
          <Pill tone="gold" className="mb-3">
            <Lightbulb size={12} /> Welcome back, {nickname}
          </Pill>
          <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
            Welcome to <span className="text-gold-400">Probability</span> Casino
          </h1>
          <p className="mt-3 font-display text-lg italic text-white/70">
            Your luck is random. Your decisions are mathematical.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => nav.go('montyhall')}>
              <Play size={16} fill="currentColor" /> Start Playing
            </Button>
            <Button variant="outline" size="lg" onClick={() => nav.go('lab')}>
              Explore the Probability Lab
            </Button>
          </div>
        </div>

        {/* floating wallet badge */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 sm:absolute sm:bottom-9 sm:right-9 sm:mt-0 sm:w-72 sm:grid-cols-2">
          <MiniStat label="Balance" value={credits(balance)} tone="gold" />
          <MiniStat
            label="Net P / L"
            value={signedCredits(stats.netProfitLoss)}
            tone={stats.netProfitLoss >= 0 ? 'good' : 'bad'}
          />
        </div>
      </motion.section>

      {/* quick stat strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <QuickStat icon={Play} label="Games played" value={stats.gamesPlayed.toString()} />
        <QuickStat
          icon={TrendingUp}
          label="Win rate"
          value={`${(winRate(stats) * 100).toFixed(0)}%`}
        />
        <QuickStat icon={Trophy} label="Leaderboard" value={rank ? `#${rank}` : '—'} />
        <QuickStat
          icon={stats.streak >= 0 ? TrendingUp : TrendingDown}
          label="Streak"
          value={stats.streak === 0 ? '—' : `${Math.abs(stats.streak)} ${stats.streak > 0 ? 'W' : 'L'}`}
        />
      </section>

      {/* Game lobby */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <div className="label-muted text-gold-600/80">🎪 The Floor</div>
            <h2 className="font-display text-2xl font-bold text-white">Choose your game! 🎮</h2>
          </div>
          <span className="text-xs text-white/40">{GAMES.length} stalls · fair maths · virtual credits</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g, i) => (
            <GameCard key={g.id} game={g} delay={i * 0.05} onPlay={() => nav.go(g.id)} />
          ))}
          <LabCard onOpen={() => nav.go('lab')} />
        </div>
      </section>

      {/* lower grid: leaderboard preview + recent + fact */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              🏆 Live Leaderboard
            </h3>
            <button
              onClick={() => nav.go('leaderboard')}
              className="flex items-center gap-1 text-xs text-gold-400 hover:text-gold-300"
            >
              View all <ArrowRight size={13} />
            </button>
          </div>
          <LeaderboardMini rows={boardRows} playerId={playerId} />
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-base font-semibold text-gold-300">
              💡 Probability fact of the day
            </h3>
            <p className="text-sm leading-relaxed text-white/70">{fact}</p>
          </Card>

          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-base font-semibold text-white">
              🕹️ Recently played
            </h3>
            {recent.length === 0 ? (
              <p className="text-sm text-white/40">No games yet — pick one above to begin.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recent.map((id) => {
                  const g = GAMES.find((x) => x.id === id)!
                  return (
                    <button
                      key={id}
                      onClick={() => nav.go(id as View)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-ink-700/60 px-2.5 py-1.5 text-xs text-white/75 hover:border-gold-600/40"
                    >
                      <span className="text-base">{g.emoji}</span> {g.name.split(' ')[0]}
                    </button>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      </section>

      <p className="pb-4 text-center text-xs text-white/30">
        {streakLabel(stats.streak)} · All outcomes use cryptographically fair randomness · No real
        money is involved.
      </p>
    </div>
  )
}

/** Row of blinking bulbs — a carnival marquee border. */
function Marquee() {
  const bulbs = ['#ff7eb6', '#ffd95e', '#5ec8ff', '#5fe0b7', '#b69cff']
  return (
    <>
      {['top-1.5', 'bottom-1.5'].map((pos) => (
        <div key={pos} className={`pointer-events-none absolute inset-x-4 ${pos} flex justify-between`}>
          {Array.from({ length: 26 }, (_, i) => (
            <span
              key={i}
              className="h-2 w-2 animate-blink rounded-full"
              style={{ background: bulbs[i % bulbs.length], animationDelay: `${(i % 5) * 0.24}s`, boxShadow: `0 0 6px ${bulbs[i % bulbs.length]}` }}
            />
          ))}
        </div>
      ))}
    </>
  )
}

function GameCard({ game, onPlay, delay }: { game: GameMeta; onPlay: () => void; delay: number }) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 30, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: 'spring', stiffness: 260, damping: 18 }}
      whileHover={{ y: -8, rotate: -1.2, scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={onPlay}
      className="group relative overflow-hidden rounded-3xl border-2 p-5 text-left shadow-md"
      style={{ borderColor: `${game.accent}99`, background: `linear-gradient(160deg, ${game.accent}30 0%, #ffffff 62%)` }}
    >
      {/* striped awning */}
      <div
        className="absolute inset-x-0 top-0 h-2.5"
        style={{ background: `repeating-linear-gradient(90deg, ${game.accent} 0 14px, #fff 14px 28px)` }}
      />
      <div className="relative z-10 pt-1.5">
        <div className="mb-3 flex items-center justify-between">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white text-4xl shadow-md transition-transform group-hover:animate-wiggle"
            style={{ background: game.accent }}
          >
            {game.emoji}
          </span>
          <div className="flex flex-col items-end gap-1">
            <Pill tone="gold">🎪 Stall {game.stall}</Pill>
            <Pill tone="default">{game.difficulty}</Pill>
          </div>
        </div>
        <h3 className="font-display text-xl font-bold text-white">{game.name}</h3>
        <p className="mt-0.5 text-xs font-semibold text-gold-500/90">{game.tagline}</p>
        <p className="mt-2 text-sm leading-snug text-white/65">{game.description}</p>

        <div className="mt-4 flex items-center justify-between border-t border-dashed border-white/20 pt-3">
          <div className="text-[11px] text-white/55">
            🪙 Bet {game.minBet}–{game.maxBet.toLocaleString('en-IN')}
            <br />
            <span className="font-semibold text-gold-500/90">{game.edgeLabel}</span>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-gold-sheen px-4 py-2 text-xs font-bold text-ink-900 ring-2 ring-coin-400 transition-transform group-hover:scale-110">
            Play! <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </motion.button>
  )
}

function LabCard({ onOpen }: { onOpen: () => void }) {
  return (
    <motion.button
      whileHover={{ y: -4 }}
      onClick={onOpen}
      className="group relative overflow-hidden rounded-2xl border border-dashed border-gold-600/30 bg-gradient-to-br from-felt-800/60 to-ink-800/80 p-5 text-left"
    >
      <div className="relative z-10">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gold-600/10 text-gold-400">
          <Dice5 size={24} />
        </span>
        <h3 className="font-display text-xl font-semibold text-white">Probability Lab</h3>
        <p className="mt-0.5 text-xs italic text-gold-500/80">Where luck becomes a graph.</p>
        <p className="mt-2 text-sm leading-snug text-white/55">
          Run up to 100,000 trials of coins, dice, Monty Hall, the birthday paradox, Buffon’s needle
          and a π estimator. Watch theory and experiment converge.
        </p>
        <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-gold-400">
          Open the lab <ArrowRight size={13} />
        </span>
      </div>
    </motion.button>
  )
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'gold' | 'good' | 'bad'
}) {
  const toneClass = { gold: 'text-gold-400', good: 'text-emerald-300', bad: 'text-red-300' }[tone]
  return (
    <div className="rounded-xl border border-white/10 bg-ink-900/70 px-3 py-2.5 backdrop-blur">
      <div className="label-muted">{label}</div>
      <div className={`mt-0.5 font-mono text-lg font-bold ${toneClass}`}>{value}</div>
    </div>
  )
}

function QuickStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Play
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-800/70 px-4 py-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-gold-500">
        <Icon size={17} />
      </span>
      <div>
        <div className="label-muted">{label}</div>
        <div className="font-mono text-lg font-semibold text-white">{value}</div>
      </div>
    </div>
  )
}

function LeaderboardMini({
  rows,
  playerId,
}: {
  rows: ReturnType<typeof useGameStore.getState>['leaderboard']
  playerId: string | null
}) {
  if (rows.length === 0) {
    return <p className="py-4 text-sm text-white/40">Be the first to make the board — play a game!</p>
  }
  return (
    <div className="space-y-1.5">
      {rows.map((r, i) => (
        <div
          key={r.id}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 ${
            r.id === playerId ? 'bg-gold-600/10 ring-1 ring-gold-600/30' : 'bg-ink-700/40'
          }`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${
              i === 0
                ? 'bg-coin text-[#5e3a00]'
                : i === 1
                  ? 'bg-white/20 text-white'
                  : i === 2
                    ? 'bg-amber-700/40 text-amber-200'
                    : 'bg-white/5 text-white/50'
            }`}
          >
            {i === 0 ? '👑' : i + 1}
          </span>
          <span className="flex-1 truncate text-sm font-medium text-white">
            {r.nickname}
            {r.id === playerId && <span className="ml-1 text-[10px] text-gold-400">you</span>}
          </span>
          <span className="font-mono text-sm font-semibold text-gold-400">{credits(r.balance)}</span>
        </div>
      ))}
    </div>
  )
}
