import { useEffect, useMemo, useState } from 'react'
import type { LeaderboardRow } from './types'
import { useGameStore } from '../store/useGameStore'
import { cloudEnabled, countAhead, subscribeTop } from './cloud'

/**
 * Leaderboard rows + the player's rank. Uses the shared live board when
 * Firebase is configured and reachable; otherwise falls back to this device's board.
 */
export function useLeaderboard(limit: number) {
  const local = useGameStore((s) => s.leaderboard)
  const playerId = useGameStore((s) => s.playerId)
  const balance = useGameStore((s) => s.balance)
  const [remote, setRemote] = useState<LeaderboardRow[] | null>(null)
  const [ahead, setAhead] = useState<number | null>(null)

  useEffect(() => {
    if (!cloudEnabled) return
    return subscribeTop(limit, setRemote, () => setRemote(null))
  }, [limit])

  // own rank, refreshed every 30 s (a cheap server-side count query)
  useEffect(() => {
    if (!cloudEnabled || remote === null) return
    let alive = true
    const load = () =>
      countAhead(balance)
        .then((c) => alive && setAhead(c))
        .catch(() => {})
    load()
    const t = window.setInterval(load, 30_000)
    return () => {
      alive = false
      window.clearInterval(t)
    }
  }, [remote === null, balance]) // eslint-disable-line react-hooks/exhaustive-deps

  const live = cloudEnabled && remote !== null
  const rows = useMemo(() => (live ? remote! : local.slice(0, limit)), [live, remote, local, limit])

  let myRank: number | null
  if (live) myRank = ahead !== null ? ahead + 1 : null
  else {
    const i = local.findIndex((r) => r.id === playerId)
    myRank = i >= 0 ? i + 1 : null
  }
  return { rows, myRank, live, playerId }
}
