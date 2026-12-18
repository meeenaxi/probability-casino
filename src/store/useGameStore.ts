import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  GameId,
  HistoryEntry,
  LeaderboardRow,
  Outcome,
  PerGameStat,
  Stats,
} from '../lib/types'
import { useFx } from './useFx'

const STARTING_BALANCE = (() => {
  const raw = import.meta.env.VITE_STARTING_BALANCE as string | undefined
  const n = raw ? parseInt(raw, 10) : NaN
  return Number.isFinite(n) && n > 0 ? n : 10000
})()

export const STARTING = STARTING_BALANCE

const GAME_IDS: GameId[] = ['montyhall', 'roulette', 'dice', 'cards', 'slots', 'plinko', 'lottery', 'blackjack']

function emptyPerGame(): Record<GameId, PerGameStat> {
  return GAME_IDS.reduce(
    (acc, id) => {
      acc[id] = { played: 0, won: 0, lost: 0, net: 0, wagered: 0 }
      return acc
    },
    {} as Record<GameId, PerGameStat>,
  )
}

function emptyStats(): Stats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    gamesLost: 0,
    netProfitLoss: 0,
    biggestWin: 0,
    biggestLoss: 0,
    streak: 0,
    totalWagered: 0,
    perGame: emptyPerGame(),
    montyHall: { stayPlays: 0, stayWins: 0, switchPlays: 0, switchWins: 0 },
  }
}

function makeId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  ).toUpperCase()
}

export interface SettleArgs {
  game: GameId | 'challenge'
  label: string
  detail: string
  stake: number
  /** Net change to the balance. Positive = win, negative = loss, 0 = push. */
  profit: number
}

interface GameState {
  playerId: string | null
  nickname: string | null
  createdAt: number | null
  balance: number
  stats: Stats
  history: HistoryEntry[]
  leaderboard: LeaderboardRow[]

  // derived selectors are computed in components; actions below:
  startPlayer: (nickname: string) => void
  settle: (args: SettleArgs) => HistoryEntry
  recordMontyHall: (choice: 'stay' | 'switch', won: boolean) => void
  resetAccount: () => void
  logout: () => void
  rename: (nickname: string) => void
}

function outcomeOf(profit: number): Outcome {
  if (profit > 0) return 'win'
  if (profit < 0) return 'loss'
  return 'push'
}

function syncLeaderboard(
  board: LeaderboardRow[],
  row: { id: string; nickname: string; balance: number; games: number; won: number; net: number },
): LeaderboardRow[] {
  const next = board.filter((r) => r.id !== row.id)
  next.push({ ...row, updatedAt: Date.now() })
  next.sort((a, b) => b.balance - a.balance || b.net - a.net)
  return next
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      playerId: null,
      nickname: null,
      createdAt: null,
      balance: STARTING_BALANCE,
      stats: emptyStats(),
      history: [],
      leaderboard: [],

      startPlayer: (nickname) => {
        const id = makeId()
        set({
          playerId: id,
          nickname: nickname.trim().slice(0, 18) || 'Player',
          createdAt: Date.now(),
          balance: STARTING_BALANCE,
          stats: emptyStats(),
          history: [],
        })
        set((s) => ({
          leaderboard: syncLeaderboard(s.leaderboard, {
            id,
            nickname: nickname.trim().slice(0, 18) || 'Player',
            balance: STARTING_BALANCE,
            games: 0,
            won: 0,
            net: 0,
          }),
        }))
      },

      settle: ({ game, label, detail, stake, profit }) => {
        const state = get()
        const outcome = outcomeOf(profit)
        const balanceAfter = Math.max(0, Math.round(state.balance + profit))

        const stats: Stats = JSON.parse(JSON.stringify(state.stats))
        stats.totalWagered += stake
        stats.netProfitLoss += profit

        // A 'challenge' bonus moves the wallet but is not a game round, so it
        // does not touch the games-played / win-rate / streak counters.
        if (game !== 'challenge') {
          stats.gamesPlayed += 1
          const pg = stats.perGame[game]
          pg.played += 1
          pg.wagered += stake
          pg.net += profit

          if (outcome === 'win') {
            stats.gamesWon += 1
            pg.won += 1
            stats.streak = stats.streak >= 0 ? stats.streak + 1 : 1
            if (profit > stats.biggestWin) stats.biggestWin = profit
          } else if (outcome === 'loss') {
            stats.gamesLost += 1
            pg.lost += 1
            stats.streak = stats.streak <= 0 ? stats.streak - 1 : -1
            if (profit < stats.biggestLoss) stats.biggestLoss = profit
          }
        }

        const entry: HistoryEntry = {
          id: makeId(),
          game,
          label,
          detail,
          stake,
          profit,
          outcome,
          balanceAfter,
          ts: Date.now(),
        }

        const history = [entry, ...state.history].slice(0, 250)

        const leaderboard = state.playerId
          ? syncLeaderboard(state.leaderboard, {
              id: state.playerId,
              nickname: state.nickname ?? 'Player',
              balance: balanceAfter,
              games: stats.gamesPlayed,
              won: stats.gamesWon,
              net: stats.netProfitLoss,
            })
          : state.leaderboard

        set({ balance: balanceAfter, stats, history, leaderboard })

        // celebrations: confetti / coins / sounds / mascot all key off this event
        if (profit > 0) {
          const ratio = stake > 0 ? profit / stake : 1
          useFx.getState().fire(ratio >= 9 ? 'jackpot' : ratio >= 2 ? 'big' : 'win', profit)
        } else if (profit < 0) {
          useFx.getState().fire('lose', profit)
        }
        return entry
      },

      recordMontyHall: (choice, won) => {
        set((s) => {
          const mh = { ...s.stats.montyHall }
          if (choice === 'stay') {
            mh.stayPlays += 1
            if (won) mh.stayWins += 1
          } else {
            mh.switchPlays += 1
            if (won) mh.switchWins += 1
          }
          return { stats: { ...s.stats, montyHall: mh } }
        })
      },

      resetAccount: () => {
        const s = get()
        set({ balance: STARTING_BALANCE, stats: emptyStats(), history: [] })
        if (s.playerId) {
          set((st) => ({
            leaderboard: syncLeaderboard(st.leaderboard, {
              id: s.playerId as string,
              nickname: s.nickname ?? 'Player',
              balance: STARTING_BALANCE,
              games: 0,
              won: 0,
              net: 0,
            }),
          }))
        }
      },

      logout: () => {
        set({
          playerId: null,
          nickname: null,
          createdAt: null,
          balance: STARTING_BALANCE,
          stats: emptyStats(),
          history: [],
        })
      },

      rename: (nickname) => {
        const clean = nickname.trim().slice(0, 18) || 'Player'
        set({ nickname: clean })
        const s = get()
        if (s.playerId) {
          set((st) => ({
            leaderboard: syncLeaderboard(st.leaderboard, {
              id: s.playerId as string,
              nickname: clean,
              balance: st.balance,
              games: st.stats.gamesPlayed,
              won: st.stats.gamesWon,
              net: st.stats.netProfitLoss,
            }),
          }))
        }
      },
    }),
    {
      name: 'probability-casino-v1',
      version: 3,
      // older saves lack stats for newer games (plinko, lottery, blackjack): fill them in so nothing crashes.
      migrate: (persisted: unknown) => {
        const p = persisted as Partial<GameState> | undefined
        if (p?.stats) p.stats.perGame = { ...emptyPerGame(), ...p.stats.perGame }
        return p as GameState
      },
    },
  ),
)

// ---- Convenience selectors (pure, used across the UI) ----

export function winRate(s: Stats): number {
  const decided = s.gamesWon + s.gamesLost
  return decided > 0 ? s.gamesWon / decided : 0
}

export function streakLabel(streak: number): string {
  if (streak === 0) return 'No streak'
  const kind = streak > 0 ? 'win' : 'loss'
  return `${Math.abs(streak)} ${kind}${Math.abs(streak) > 1 ? 's' : ''} in a row`
}
