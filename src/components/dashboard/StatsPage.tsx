import { useMemo } from 'react'
import {
  Trophy,
  TrendingUp,
  TrendingDown,
  Flame,
  Target,
  Wallet,
  Gamepad2,
} from 'lucide-react'
import type { Nav } from '../../lib/nav'
import { GAMES } from '../../data/games'
import { useGameStore, winRate, streakLabel } from '../../store/useGameStore'
import { credits, signedCredits, pct } from '../../lib/format'
import { Card, Stat, Pill } from '../ui/primitives'
import { PageHeader } from '../layout/PageHeader'

export function StatsPage({ nav }: { nav: Nav }) {
  const { balance, stats, history } = useGameStore((s) => ({
    balance: s.balance,
    stats: s.stats,
    history: s.history,
  }))

  const wr = winRate(stats)

  const perGame = useMemo(
    () => GAMES.map((g) => ({ meta: g, s: stats.perGame[g.id] })),
    [stats],
  )

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-5">
      <PageHeader
        nav={nav}
        kicker="Your profile"
        title="Gaming Statistics"
        subtitle="Everything the casino knows about your play — stored only on this device."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="Balance" value={credits(balance)} tone="gold" />
        <Stat
          label="Net profit / loss"
          value={signedCredits(stats.netProfitLoss)}
          tone={stats.netProfitLoss >= 0 ? 'good' : 'bad'}
        />
        <Stat label="Games played" value={stats.gamesPlayed} />
        <Stat label="Win rate" value={pct(wr, 1)} />
        <Stat label="Games won" value={stats.gamesWon} tone="good" />
        <Stat label="Games lost" value={stats.gamesLost} tone="bad" />
        <Stat label="Biggest win" value={signedCredits(stats.biggestWin)} tone="good" />
        <Stat label="Biggest loss" value={signedCredits(stats.biggestLoss)} tone="bad" />
      </div>

      <Card className="mt-4 flex flex-wrap items-center gap-4 p-4">
        <span className="flex items-center gap-2 text-sm text-white/70">
          <Flame size={16} className={stats.streak >= 0 ? 'text-emerald-400' : 'text-red-400'} />
          {streakLabel(stats.streak)}
        </span>
        <span className="flex items-center gap-2 text-sm text-white/70">
          <Wallet size={16} className="text-gold-500" /> Total wagered{' '}
          <span className="font-mono text-white">{credits(stats.totalWagered)}</span>
        </span>
        <span className="flex items-center gap-2 text-sm text-white/70">
          <Target size={16} className="text-gold-500" /> Return{' '}
          <span className="font-mono text-white">
            {stats.totalWagered > 0
              ? pct((stats.totalWagered + stats.netProfitLoss) / stats.totalWagered - 1, 2)
              : '—'}
          </span>
        </span>
      </Card>

      {/* Monty Hall decisions */}
      <MontyHallBreakdown />

      {/* per-game */}
      <h3 className="mb-3 mt-7 flex items-center gap-2 font-display text-xl font-semibold text-white">
        <Gamepad2 size={18} className="text-gold-500" /> By game
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-white/45">
              <th className="px-3 py-2 font-medium">Game</th>
              <th className="px-3 py-2 text-right font-medium">Played</th>
              <th className="px-3 py-2 text-right font-medium">Won</th>
              <th className="px-3 py-2 text-right font-medium">Win %</th>
              <th className="px-3 py-2 text-right font-medium">Wagered</th>
              <th className="px-3 py-2 text-right font-medium">Net</th>
            </tr>
          </thead>
          <tbody>
            {perGame.map(({ meta, s }) => {
              const decided = s.won + s.lost
              return (
                <tr key={meta.id} className="border-t border-white/5">
                  <td className="px-3 py-2.5 font-medium text-white">{meta.name}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-white/70">{s.played}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-white/70">{s.won}</td>
                  <td className="px-3 py-2.5 text-right font-mono text-white/70">
                    {decided > 0 ? pct(s.won / decided, 0) : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-white/70">
                    {credits(s.wagered)}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono font-semibold ${
                      s.net > 0 ? 'text-emerald-300' : s.net < 0 ? 'text-red-300' : 'text-white/60'
                    }`}
                  >
                    {signedCredits(s.net)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* history */}
      <h3 className="mb-3 mt-7 font-display text-xl font-semibold text-white">Recent history</h3>
      {history.length === 0 ? (
        <Card className="p-6 text-center text-sm text-white/40">
          No plays yet. Your last 250 rounds will appear here.
        </Card>
      ) : (
        <Card className="divide-y divide-white/5 overflow-hidden">
          {history.slice(0, 40).map((h) => (
            <div key={h.id} className="flex items-center gap-3 px-4 py-2.5">
              <Pill tone={h.outcome === 'win' ? 'good' : h.outcome === 'loss' ? 'bad' : 'default'}>
                {h.outcome === 'win' ? (
                  <TrendingUp size={11} />
                ) : h.outcome === 'loss' ? (
                  <TrendingDown size={11} />
                ) : (
                  <Trophy size={11} />
                )}
                {h.label}
              </Pill>
              <span className="flex-1 truncate text-xs text-white/50">{h.detail}</span>
              <span
                className={`font-mono text-sm font-semibold ${
                  h.profit > 0 ? 'text-emerald-300' : h.profit < 0 ? 'text-red-300' : 'text-white/60'
                }`}
              >
                {signedCredits(h.profit)}
              </span>
              <span className="hidden w-24 text-right font-mono text-xs text-white/40 sm:block">
                {credits(h.balanceAfter)}
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

function MontyHallBreakdown() {
  const mh = useGameStore((s) => s.stats.montyHall)
  if (mh.stayPlays + mh.switchPlays === 0) return null
  const stayWr = mh.stayPlays ? mh.stayWins / mh.stayPlays : 0
  const switchWr = mh.switchPlays ? mh.switchWins / mh.switchPlays : 0
  return (
    <Card className="mt-4 p-4">
      <h3 className="mb-3 font-display text-base font-semibold text-gold-300">
        Your Monty Hall decisions
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/10 bg-ink-700/60 p-3">
          <div className="label-muted">Stayed</div>
          <div className="mt-1 font-mono text-lg text-white">
            {mh.stayWins}/{mh.stayPlays} won
          </div>
          <div className="text-xs text-white/40">
            {pct(stayWr, 0)} · theory 33%
          </div>
        </div>
        <div className="rounded-xl border border-gold-600/30 bg-gold-600/10 p-3">
          <div className="label-muted text-gold-500/80">Switched</div>
          <div className="mt-1 font-mono text-lg text-gold-300">
            {mh.switchWins}/{mh.switchPlays} won
          </div>
          <div className="text-xs text-gold-500/70">
            {pct(switchWr, 0)} · theory 67%
          </div>
        </div>
      </div>
    </Card>
  )
}
