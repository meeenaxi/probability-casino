export type GameId = 'montyhall' | 'roulette' | 'dice' | 'cards' | 'slots' | 'plinko' | 'lottery' | 'blackjack'

export type Outcome = 'win' | 'loss' | 'push'

export interface GameMeta {
  id: GameId
  name: string
  tagline: string
  description: string
  minBet: number
  maxBet: number
  difficulty: 'Easy' | 'Medium' | 'Hard'
  edgeLabel: string
  accent: string // accent colour used for the card icon
  stall: number
  emoji: string // physical stall number at the event
}

export interface HistoryEntry {
  id: string
  game: GameId | 'challenge'
  label: string
  detail: string
  stake: number
  profit: number // net change applied to balance (negative on loss)
  outcome: Outcome
  balanceAfter: number
  ts: number
}

export interface PerGameStat {
  played: number
  won: number
  lost: number
  net: number
  wagered: number
}

export interface MontyHallStat {
  stayPlays: number
  stayWins: number
  switchPlays: number
  switchWins: number
}

export interface LeaderboardRow {
  id: string
  nickname: string
  balance: number
  games: number
  won: number
  net: number
  updatedAt: number
}

export interface Stats {
  gamesPlayed: number
  gamesWon: number
  gamesLost: number
  netProfitLoss: number
  biggestWin: number
  biggestLoss: number // stored as a negative number (most negative)
  streak: number // >0 win streak, <0 loss streak
  totalWagered: number
  perGame: Record<GameId, PerGameStat>
  montyHall: MontyHallStat
}
