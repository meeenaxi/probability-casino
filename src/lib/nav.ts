export type View =
  | 'lobby'
  | 'montyhall'
  | 'roulette'
  | 'dice'
  | 'cards'
  | 'slots'
  | 'plinko'
  | 'lottery'
  | 'lab'
  | 'dealer'
  | 'leaderboard'
  | 'stats'
  | 'rules'

export interface Nav {
  view: View
  go: (v: View) => void
}
