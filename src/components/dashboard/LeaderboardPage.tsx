import { useState } from 'react'
import { Trophy, Crown } from 'lucide-react'
import type { Nav } from '../../lib/nav'
import { useLeaderboard } from '../../lib/useLeaderboard'
import { credits, signedCredits, pct } from '../../lib/format'
import { Card, Pill } from '../ui/primitives'
import { PageHeader } from '../layout/PageHeader'

export function LeaderboardPage({ nav }: { nav: Nav }) {
  const [showAll, setShowAll] = useState(false)
  const { rows, myRank, live, playerId } = useLeaderboard(showAll ? 50 : 10)

  return (
    <div className="mx-auto max-w-4xl px-3 py-6 sm:px-5">
      <PageHeader
        nav={nav}
        kicker="Compete"
        title="Event Leaderboard"
        subtitle={live ? 'Live across every stall — ranked by virtual balance.' : 'Ranked by virtual balance on this device.'}
      />

      {rows.length === 0 ? (
        <Card className="p-8 text-center">
          <Trophy size={32} className="mx-auto mb-3 text-gold-500/50" />
          <p className="text-white/50">No players on the board yet. Play a game to claim #1.</p>
        </Card>
      ) : (
        <>
          {myRank !== null && (
            <Card className="mb-4 flex items-center justify-between p-4">
              <span className="text-sm text-white/60">Your current position</span>
              <span className="flex items-center gap-2">
                <Pill tone="gold">
                  <Crown size={12} /> Your rank #{myRank}
                </Pill>
              </span>
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-sm">
                <thead>
                  <tr className="bg-ink-900/60 text-left text-white/45">
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Player</th>
                    <th className="px-4 py-3 text-right font-medium">Balance</th>
                    <th className="px-4 py-3 text-right font-medium">Games</th>
                    <th className="px-4 py-3 text-right font-medium">Win %</th>
                    <th className="px-4 py-3 text-right font-medium">Net P / L</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const isMe = r.id === playerId
                    return (
                      <tr
                        key={r.id}
                        className={`border-t border-white/5 ${isMe ? 'bg-gold-600/10' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold ${
                              idx === 0
                                ? 'bg-coin text-[#5e3a00]'
                                : idx === 1
                                  ? 'bg-white/20 text-white'
                                  : idx === 2
                                    ? 'bg-amber-700/40 text-amber-200'
                                    : 'bg-white/5 text-white/50'
                            }`}
                          >
                            {idx === 0 ? '👑' : idx + 1}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-white">
                          {r.nickname}
                          {isMe && <span className="ml-2 text-[10px] text-gold-400">you</span>}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-gold-400">
                          {credits(r.balance)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-white/70">{r.games}</td>
                        <td className="px-4 py-3 text-right font-mono text-white/70">
                          {r.games > 0 ? pct(r.won / r.games, 0) : '—'}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-semibold ${
                            r.net > 0 ? 'text-emerald-300' : r.net < 0 ? 'text-red-300' : 'text-white/60'
                          }`}
                        >
                          {signedCredits(r.net)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {rows.length >= 10 && (
            <div className="mt-4 text-center">
              <button
                onClick={() => setShowAll((v) => !v)}
                className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70 hover:text-white"
              >
                {showAll ? 'Show top 10' : 'Show top 50'}
              </button>
            </div>
          )}
        </>
      )}

      <p className="mt-5 text-center text-xs text-white/30">
        {live
          ? '● Live leaderboard — scores sync from every device at the event (updates within ~20 seconds).'
          : 'Device-local leaderboard. The shared live board turns on when the organisers connect it.'}
      </p>
    </div>
  )
}
