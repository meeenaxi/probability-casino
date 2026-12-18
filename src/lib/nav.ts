export type View =
  | 'lobby'
  | 'montyhall'
  | 'roulette'
  | 'dice'
  | 'cards'
  | 'slots'
  | 'plinko'
  | 'lottery'
  | 'blackjack'
  | 'lab'
  | 'dealer'
  | 'leaderboard'
  | 'stats'
  | 'rules'

export interface Nav {
  view: View
  go: (v: View) => void
}
