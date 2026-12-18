import type { HistoryEntry, Stats } from '../../lib/types'
import { randInt } from '../../lib/rng'
import { winRate } from '../../store/useGameStore'

export interface Challenge {
  q: string
  options: string[]
  correct: number
  explain: string
  reward: number
}

export interface DealerContext {
  nickname: string
  stats: Stats
  last: HistoryEntry | null
}

export interface DealerReply {
  text: string
  challenge?: Challenge
}

const GAME_NAMES: Record<string, string> = {
  montyhall: 'Monty Hall',
  roulette: 'Roulette',
  dice: 'Dice Arena',
  cards: 'Card Probability',
  slots: 'the slot machine',
  plinko: 'Plinko',
  lottery: 'the Lottery',
  blackjack: 'Blackjack',
  challenge: 'a challenge',
}

function has(text: string, ...words: string[]): boolean {
  const t = text.toLowerCase()
  return words.some((w) => t.includes(w))
}

export const QUICK_PROMPTS = [
  'Why did I lose?',
  'What were my chances?',
  'Why does switching work in Monty Hall?',
  'Is my strategy sound?',
  'Why does the house always win?',
  'Explain expected value',
  'What is conditional probability?',
  'Give me a challenge',
]

export function makeChallenge(): Challenge {
  const templates: Array<() => Challenge> = [
    () => {
      const combos: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 }
      const sum = 2 + randInt(11)
      const c = combos[sum]
      const correct = `${c}/36`
      const opts = new Set<string>([correct])
      while (opts.size < 4) {
        const d = 1 + randInt(6)
        opts.add(`${d}/36`)
      }
      const shuffled = [...opts].sort(() => (randInt(2) ? 1 : -1))
      return {
        q: `Rolling two fair dice, what is the probability the total is exactly ${sum}?`,
        options: shuffled,
        correct: shuffled.indexOf(correct),
        explain: `There are ${c} way(s) to make ${sum} out of 36 equally likely outcomes, so P = ${c}/36 ≈ ${((c / 36) * 100).toFixed(1)}%.`,
        reward: 200,
      }
    },
    () => {
      const k = 2 + randInt(4) // 2..5
      const correct = `1/${2 ** k}`
      const opts = new Set<string>([correct])
      while (opts.size < 4) opts.add(`1/${2 ** (1 + randInt(6))}`)
      const shuffled = [...opts].sort(() => (randInt(2) ? 1 : -1))
      return {
        q: `A fair coin is flipped ${k} times. What is the probability of getting ${k} heads in a row?`,
        options: shuffled,
        correct: shuffled.indexOf(correct),
        explain: `Each flip is independent with P(heads)=1/2, so P = (1/2)^${k} = 1/${2 ** k} ≈ ${((1 / 2 ** k) * 100).toFixed(2)}%.`,
        reward: 200,
      }
    },
    () => {
      const correct = '18/37'
      const shuffled = ['18/37', '1/2', '18/38', '19/37'].sort(() => (randInt(2) ? 1 : -1))
      return {
        q: 'On a European roulette wheel, what is the probability of landing on red?',
        options: shuffled,
        correct: shuffled.indexOf(correct),
        explain: 'There are 18 red numbers out of 37 pockets (1–36 plus a single zero), so P = 18/37 ≈ 48.6%.',
        reward: 200,
      }
    },
    () => {
      const correct = '2/3'
      const shuffled = ['2/3', '1/2', '1/3', '3/4'].sort(() => (randInt(2) ? 1 : -1))
      return {
        q: 'In the Monty Hall problem, what is your probability of winning if you always switch?',
        options: shuffled,
        correct: shuffled.indexOf(correct),
        explain: 'Switching wins whenever your first pick was wrong — which happens 2/3 of the time.',
        reward: 200,
      }
    },
    () => {
      const correct = '4/52'
      const shuffled = ['4/52', '1/52', '4/13', '13/52'].sort(() => (randInt(2) ? 1 : -1))
      return {
        q: 'Drawing one card from a full, shuffled 52-card deck, what is the probability it is an Ace?',
        options: shuffled,
        correct: shuffled.indexOf(correct),
        explain: 'There are 4 Aces among 52 cards, so P = 4/52 = 1/13 ≈ 7.7%.',
        reward: 200,
      }
    },
  ]
  return templates[randInt(templates.length)]()
}

export function respond(text: string, ctx: DealerContext): DealerReply {
  const { nickname, stats, last } = ctx
  const wr = winRate(stats)

  if (has(text, 'challenge', 'quiz', 'test me', 'question')) {
    return {
      text: `Let's test that brain, ${nickname}. Answer correctly and I'll slip ₹200 of virtual credits across the table.`,
      challenge: makeChallenge(),
    }
  }

  if (has(text, 'why did i lose', 'why do i lose', 'lost', 'losing', 'why did i win', 'why won', 'won')) {
    if (!last) {
      return { text: `You haven't played a round yet, ${nickname}. Take a seat at any table and then ask me to explain the result.` }
    }
    const g = GAME_NAMES[last.game] ?? last.game
    if (last.outcome === 'win') {
      return {
        text: `A fine result at ${g}! You won ${Math.abs(last.profit)} credits on "${last.detail}". Remember though — a single win is a sample of one. The underlying probabilities haven't changed, so savour it without reading a pattern into it.`,
      }
    }
    return {
      text: `Ah, ${g} had other plans — "${last.detail}" cost you ${Math.abs(last.profit)} credits. That outcome was simply one draw from the game's fixed probabilities. ${
        last.game === 'roulette' || last.game === 'slots'
          ? 'And remember, this game carries a built-in house edge, so losses will outweigh wins over time by design.'
          : 'This game pays fair odds, so over many rounds you should roughly break even — variance is what you felt just now.'
      }`,
    }
  }

  if (has(text, 'chance', 'odds', 'probability of winning', 'my chances')) {
    return {
      text: `Your chances depend entirely on the game and the bet. So far you've played ${stats.gamesPlayed} round(s) with a ${(wr * 100).toFixed(0)}% win rate. Even-money roulette wins 48.6% of the time; a single dice total like 7 hits 16.7%; a slots jackpot is under 0.01%. Each table publishes its exact probability in its "Mathematics" tab — want me to walk through one?`,
    }
  }

  if (has(text, 'monty', 'switch', 'three door', '3 door', 'stay or switch')) {
    const mh = stats.montyHall
    const note =
      mh.switchPlays + mh.stayPlays > 0
        ? ` Your own record: switching ${mh.switchWins}/${mh.switchPlays}, staying ${mh.stayWins}/${mh.stayPlays}.`
        : ''
    return {
      text: `The key is that the host knows where the car is and must open a goat. Your first pick is right only 1/3 of the time, so the car is behind one of the other two doors 2/3 of the time. When the host clears a goat from that pair, all of that 2/3 collapses onto the single remaining door. Switch, and you win 2/3 of the time.${note}`,
    }
  }

  if (has(text, 'strategy', 'strategic', 'system', 'should i bet', 'betting strategy', 'sound')) {
    const rouletteNet = stats.perGame.roulette.net + stats.perGame.slots.net
    return {
      text: `Here is the hard truth every mathematician will tell you: no betting pattern changes a game's expected value. Doubling after losses (the Martingale) just risks a huge loss for a tiny gain. Your +EV options here are the fair games — Dice and Cards — and the famously +EV choice of *switching* in Monty Hall. Roulette and slots will grind you down by their house edge no matter the system.${
        rouletteNet < 0 ? ` Your edge-games are already down ${Math.abs(rouletteNet)} credits — exactly as the maths predicts.` : ''
      }`,
    }
  }

  if (has(text, 'house', 'edge', 'advantage', 'rigged', 'fair')) {
    return {
      text: `The house edge is the gap between the true odds and the payout. In European roulette you win an even-money bet 18/37 of the time but get paid as if it were 18/36 — that mismatch is 1/37 ≈ 2.70%. Slots here return about 92%, keeping 8%. The games aren't rigged in the moment; the edge is baked into the payout table and the Law of Large Numbers does the rest.`,
    }
  }

  if (has(text, 'expected value', 'ev', 'average', 'long run')) {
    return {
      text: `Expected value is the long-run average outcome per bet: EV = Σ (probability × payoff). Bet ₹100 on red in roulette: EV = (18/37)(+100) + (19/37)(−100) = −₹2.70. It doesn't predict any single spin — it tells you what happens on average across thousands. Positive EV grows your bankroll; negative EV shrinks it. The Dice Arena is the rare EV ≈ 0 table.`,
    }
  }

  if (has(text, 'conditional', 'without replacement', 'depend', 'given that')) {
    return {
      text: `Conditional probability, P(A | B), is the chance of A once you know B has happened. The Card game is the clearest example: draw a card and don't replace it, and the deck changes. If 12 cards are gone and 40 remain, the probability the next is a heart is (hearts left)/40 — not 13/52. Every draw rewrites the odds for the next.`,
    }
  }

  if (has(text, 'gambler', 'due', 'streak', 'next time', 'memory', 'pattern')) {
    const s = stats.streak
    const streakTxt =
      s === 0
        ? ''
        : ` You're on a ${Math.abs(s)}-game ${s > 0 ? 'winning' : 'losing'} streak right now — tempting to read meaning into it, but `
    return {
      text: `That's the gambler's fallacy.${streakTxt}independent events have no memory. A roulette wheel that landed red five times is exactly as likely to land red again. Past outcomes never "owe" you a result — the probability resets to the same value every single time.`,
    }
  }

  if (has(text, 'law of large', 'converge', 'many trials', 'long term')) {
    return {
      text: `The Law of Large Numbers says that as you repeat an experiment, the experimental frequency converges on the true probability. It converges slowly and never promises short-term balance — it simply guarantees that over enough trials the average settles down. Visit the Probability Lab to watch it happen across 100 to 100,000 trials.`,
    }
  }

  if (has(text, 'hello', 'hi', 'hey', 'help', 'who are you', 'what can you')) {
    return {
      text: `Good evening, ${nickname}. I'm The Mathematician — part dealer, part professor. Ask me why a bet went the way it did, how any game's odds work, or for a probability challenge. I explain outcomes, I never change them: the cards and wheels run on honest, independent randomness.`,
    }
  }

  // fallback
  return {
    text: `Interesting question, ${nickname}. I'm at my sharpest on probability, expected value, the house edge, the Monty Hall problem, conditional probability and the gambler's fallacy. Try one of the quick prompts below, or ask me to explain your last result or set you a challenge.`,
  }
}
