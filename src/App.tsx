import { useState } from 'react'
import type { Nav, View } from './lib/nav'
import { useGameStore } from './store/useGameStore'
import { BackgroundFX } from './components/fx/BackgroundFX'
import { FxLayer } from './components/fx/FxLayer'
import { Mascot } from './components/fx/Mascot'
import { GAMES } from './data/games'
import { Logo } from './components/ui/Logo'
import { Welcome } from './components/Welcome'
import { Header } from './components/layout/Header'
import { Lobby } from './components/dashboard/Lobby'
import { StatsPage } from './components/dashboard/StatsPage'
import { LeaderboardPage } from './components/dashboard/LeaderboardPage'
import { RulesPage } from './components/dashboard/RulesPage'
import { MontyHall } from './components/games/montyhall/MontyHall'
import { Roulette } from './components/games/roulette/Roulette'
import { Dice } from './components/games/dice/Dice'
import { Cards } from './components/games/cards/Cards'
import { Slots } from './components/games/slots/Slots'
import { Plinko } from './components/games/plinko/Plinko'
import { Lottery } from './components/games/lottery/Lottery'
import { Blackjack } from './components/games/blackjack/Blackjack'
import { ProbabilityLab } from './components/lab/ProbabilityLab'
import { Mathematician } from './components/dealer/Mathematician'

export default function App() {
  const nickname = useGameStore((s) => s.nickname)
  // Stall QR codes can deep-link straight to a game: https://site/?game=plinko
  const [view, setView] = useState<View>(() => {
    const g = new URLSearchParams(window.location.search).get('game')
    return g && GAMES.some((x) => x.id === g) ? (g as View) : 'lobby'
  })

  const nav: Nav = {
    view,
    go: (v) => {
      setView(v)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
  }

  if (!nickname)
    return (
      <>
        <BackgroundFX />
        <FxLayer />
        <Welcome />
      </>
    )

  return (
    <div className="min-h-screen">
      <BackgroundFX />
      <FxLayer />
      <Mascot />
      <Header nav={nav} />
      <main>
        {view === 'lobby' && <Lobby nav={nav} />}
        {view === 'montyhall' && <MontyHall nav={nav} />}
        {view === 'roulette' && <Roulette nav={nav} />}
        {view === 'dice' && <Dice nav={nav} />}
        {view === 'cards' && <Cards nav={nav} />}
        {view === 'slots' && <Slots nav={nav} />}
        {view === 'plinko' && <Plinko nav={nav} />}
        {view === 'lottery' && <Lottery nav={nav} />}
        {view === 'blackjack' && <Blackjack nav={nav} />}
        {view === 'lab' && <ProbabilityLab nav={nav} />}
        {view === 'dealer' && <Mathematician nav={nav} />}
        {view === 'leaderboard' && <LeaderboardPage nav={nav} />}
        {view === 'stats' && <StatsPage nav={nav} />}
        {view === 'rules' && <RulesPage nav={nav} />}
      </main>
      <footer className="mt-8 border-t border-white/10 bg-ink-800 py-6 text-center text-xs text-white/50">
        <Logo size={44} className="mx-auto mb-2" />
        <div className="font-semibold text-white/70">SESTECH · We Craft Future Technocrats</div>
        Probability Casino · National Mathematics Day · Virtual credits only, no real money.
      </footer>
    </div>
  )
}
