import { BookOpen, Sparkles, ShieldCheck, Coins, Dice5 } from 'lucide-react'
import type { Nav } from '../../lib/nav'
import { GAMES } from '../../data/games'
import { Card } from '../ui/primitives'
import { PageHeader } from '../layout/PageHeader'

const HOUSE_FACTS: Array<{ q: string; a: string }> = [
  {
    q: 'Why is the Monty Hall problem so counter-intuitive?',
    a: 'Your first pick is right 1⁄3 of the time. The host, who knows where the car is, must open a goat door — concentrating the remaining 2⁄3 onto the single unopened door. Switching therefore wins twice as often as staying.',
  },
  {
    q: 'Why does roulette always favour the house?',
    a: 'Even-money bets pay 1:1, but the single green zero means you win only 18 of 37 numbers. That mismatch between true odds (18⁄37) and the payout is the 2.70% house edge — small per spin, relentless over thousands.',
  },
  {
    q: 'Why do random streaks happen?',
    a: 'In truly independent trials, long runs are expected, not surprising. In 100 coin flips a run of 6+ heads is more likely than not. A streak feels meaningful, but the coin has no memory.',
  },
  {
    q: 'Why are 23 people enough for a shared birthday?',
    a: 'With 23 people there are 253 possible pairs. Each pair has a small chance of matching, but across 253 of them the probability of at least one match climbs past 50%.',
  },
  {
    q: 'How is probability used in weather forecasting?',
    a: '“70% chance of rain” comes from ensemble models run many times with slightly different starting conditions. The fraction of runs that produce rain becomes the forecast probability — a real-world Monte Carlo method.',
  },
  {
    q: 'Where are Monte Carlo simulations used?',
    a: 'Pricing financial derivatives, estimating engineering tolerances, planning radiation therapy, rendering film graphics and testing AI systems all rely on running many random trials to approximate answers that are hard to compute exactly.',
  },
  {
    q: 'What is conditional probability?',
    a: 'It is the probability of an event given that another has already occurred, written P(A | B). In the card game, once cards leave the deck the denominator shrinks, so every subsequent probability is conditional on what you have already seen.',
  },
]

export function RulesPage({ nav }: { nav: Nav }) {
  return (
    <div className="mx-auto max-w-4xl px-3 py-6 sm:px-5">
      <PageHeader
        nav={nav}
        kicker="The House of Mathematics"
        title="How to Play & Why It Works"
        subtitle="A premium casino built to teach. Every game is mathematically honest — read on to see how."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <HowCard
          icon={Coins}
          title="1. Get your credits"
          body="Every player starts with ₹10,000 in virtual credits. No real money, no deposits, no sign-up — just a nickname."
        />
        <HowCard
          icon={Dice5}
          title="2. Place a bet & play"
          body="Choose a game, set your stake (you can never bet more than you hold), and play. Your wallet updates instantly."
        />
        <HowCard
          icon={Sparkles}
          title="3. Learn the maths"
          body="Each game shows the probability, the payout and the expected value behind your result. Then simulate thousands of rounds to see the theory hold."
        />
      </div>

      {/* house rules */}
      <Card className="mt-6 p-5">
        <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-gold-300">
          <ShieldCheck size={18} /> Casino rules
        </h3>
        <ul className="grid gap-2 text-sm text-white/70 sm:grid-cols-2">
          {[
            'All outcomes use cryptographically-seeded fair randomness.',
            'The casino never changes your odds based on your balance or your streak.',
            'You can never stake more than your available balance.',
            'Theoretical and experimental probabilities are always shown separately.',
            'Dice and Cards pay true mathematical odds; Roulette and Slots carry a stated house edge.',
            'Everything is stored locally — resetting your account wipes it clean.',
          ].map((r) => (
            <li key={r} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
              {r}
            </li>
          ))}
        </ul>
      </Card>

      {/* game quick reference */}
      <h3 className="mb-3 mt-7 font-display text-xl font-semibold text-white">Game quick reference</h3>
      <Card className="divide-y divide-white/5 overflow-hidden">
        {GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => nav.go(g.id)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5"
          >
            <div className="flex-1">
              <div className="font-medium text-white">{g.name}</div>
              <div className="text-xs text-white/50">{g.description}</div>
            </div>
            <span className="shrink-0 text-right text-[11px] text-gold-500/80">{g.edgeLabel}</span>
          </button>
        ))}
      </Card>

      {/* House of Mathematics Q&A */}
      <h3 className="mb-3 mt-7 flex items-center gap-2 font-display text-xl font-semibold text-white">
        <BookOpen size={18} className="text-gold-500" /> The House of Mathematics
      </h3>
      <div className="space-y-3">
        {HOUSE_FACTS.map((f) => (
          <Card key={f.q} className="p-4">
            <h4 className="font-display text-base font-semibold text-gold-300">{f.q}</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-white/70">{f.a}</p>
          </Card>
        ))}
      </div>

      <p className="mt-6 text-center text-sm text-white/40">
        Stuck on a concept? Ask{' '}
        <button onClick={() => nav.go('dealer')} className="font-semibold text-gold-400 underline">
          The Mathematician
        </button>{' '}
        — your in-house dealer and probability tutor.
      </p>
    </div>
  )
}

function HowCard({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Coins
  title: string
  body: string
}) {
  return (
    <Card className="p-4">
      <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-gold-600/10 text-gold-400">
        <Icon size={19} />
      </span>
      <h4 className="font-display text-base font-semibold text-white">{title}</h4>
      <p className="mt-1 text-sm leading-snug text-white/60">{body}</p>
    </Card>
  )
}
