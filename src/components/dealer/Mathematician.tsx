import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bot, Send, Sparkles, Check, X } from 'lucide-react'
import type { Nav } from '../../lib/nav'
import { useGameStore } from '../../store/useGameStore'
import { credits } from '../../lib/format'
import { Button, Card, cx } from '../ui/primitives'
import { PageHeader } from '../layout/PageHeader'
import { respond, QUICK_PROMPTS, type Challenge } from './engine'

interface Message {
  id: number
  role: 'dealer' | 'you'
  text: string
  challenge?: Challenge
  answered?: { picked: number; correct: boolean }
}

let msgId = 0

export function Mathematician({ nav }: { nav: Nav }) {
  const { nickname, stats, history, settle } = useGameStore((s) => ({
    nickname: s.nickname ?? 'Player',
    stats: s.stats,
    history: s.history,
    settle: s.settle,
  }))

  const [messages, setMessages] = useState<Message[]>(() => [
    {
      id: msgId++,
      role: 'dealer',
      text: `Welcome to my table, ${nickname ?? 'friend'}. I'm The Mathematician. Ask me why a bet went the way it did, how the odds work, or tap a prompt below — and if you're feeling sharp, ask me for a challenge.`,
    },
  ])
  const [input, setInput] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function ask(text: string) {
    const clean = text.trim()
    if (!clean) return
    const reply = respond(clean, { nickname, stats, last: history[0] ?? null })
    setMessages((m) => [
      ...m,
      { id: msgId++, role: 'you', text: clean },
      { id: msgId++, role: 'dealer', text: reply.text, challenge: reply.challenge },
    ])
    setInput('')
  }

  function answerChallenge(messageId: number, picked: number) {
    setMessages((m) =>
      m.map((msg) => {
        if (msg.id !== messageId || !msg.challenge || msg.answered) return msg
        const correct = picked === msg.challenge.correct
        if (correct) {
          settle({
            game: 'challenge',
            label: 'Challenge',
            detail: 'Correct answer bonus',
            stake: 0,
            profit: msg.challenge.reward,
          })
        }
        return { ...msg, answered: { picked, correct } }
      }),
    )
    // dealer follow-up
    setMessages((m) => {
      const msg = m.find((x) => x.id === messageId)
      if (!msg?.challenge) return m
      const correct = picked === msg.challenge.correct
      return [
        ...m,
        {
          id: msgId++,
          role: 'dealer',
          text: correct
            ? `Correct! ${msg.challenge.explain} ${credits(msg.challenge.reward)} added to your wallet — well earned.`
            : `Not quite. ${msg.challenge.explain} No credits this time, but the understanding is the real prize. Ask for another whenever you like.`,
        },
      ]
    })
  }

  return (
    <div className="mx-auto max-w-3xl px-3 py-6 sm:px-5">
      <PageHeader
        nav={nav}
        kicker="Your in-house tutor"
        title="The Mathematician"
        subtitle="A dealer who explains the odds but never changes them. Every game result is decided by fair code — I'm here to make the maths make sense."
      />

      <Card className="flex h-[62vh] min-h-[420px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m) => (
            <MessageRow key={m.id} msg={m} onAnswer={(picked) => answerChallenge(m.id, picked)} />
          ))}
          <div ref={endRef} />
        </div>

        {/* quick prompts */}
        <div className="border-t border-white/10 p-3">
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => ask(p)}
                className="shrink-0 rounded-full border border-white/10 bg-ink-700/60 px-3 py-1.5 text-xs text-white/65 hover:border-gold-600/40 hover:text-gold-300"
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && ask(input)}
              placeholder="Ask about odds, EV, the house edge…"
              className="flex-1 rounded-xl border border-white/15 bg-ink-900/70 px-4 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-gold-600/60"
            />
            <Button onClick={() => ask(input)} disabled={!input.trim()}>
              <Send size={15} />
            </Button>
          </div>
        </div>
      </Card>

      <p className="mt-3 text-center text-[11px] text-white/35">
        The Mathematician is a built-in, offline explanation engine — deterministic and private. It
        reads your game stats to tailor answers but never decides outcomes or moves credits (except a
        fixed bonus for a correct challenge).
      </p>
    </div>
  )
}

function MessageRow({ msg, onAnswer }: { msg: Message; onAnswer: (picked: number) => void }) {
  const isDealer = msg.role === 'dealer'
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cx('flex gap-2.5', isDealer ? '' : 'flex-row-reverse')}
    >
      {isDealer && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-sheen text-ink-900">
          <Bot size={16} />
        </span>
      )}
      <div className={cx('max-w-[85%]', isDealer ? '' : 'items-end')}>
        <div
          className={cx(
            'rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
            isDealer
              ? 'rounded-tl-sm border border-white/10 bg-ink-700/70 text-white/85'
              : 'rounded-tr-sm bg-gold-600/20 text-gold-100',
          )}
        >
          {msg.text}
        </div>

        {msg.challenge && (
          <div className="mt-2 rounded-2xl border border-gold-600/30 bg-ink-800/80 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gold-300">
              <Sparkles size={13} /> Probability Challenge · {credits(msg.challenge.reward)} bonus
            </div>
            <p className="mb-3 text-sm text-white/85">{msg.challenge.q}</p>
            <div className="grid grid-cols-2 gap-2">
              {msg.challenge.options.map((opt, i) => {
                const answered = msg.answered
                const isCorrect = i === msg.challenge!.correct
                const isPicked = answered?.picked === i
                return (
                  <button
                    key={i}
                    disabled={!!answered}
                    onClick={() => onAnswer(i)}
                    className={cx(
                      'flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-sm transition-colors',
                      !answered && 'border-white/15 bg-ink-700/60 text-white/80 hover:border-gold-500',
                      answered && isCorrect && 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200',
                      answered && isPicked && !isCorrect && 'border-red-500/60 bg-red-500/15 text-red-200',
                      answered && !isCorrect && !isPicked && 'border-white/10 bg-ink-700/40 text-white/40',
                    )}
                  >
                    {opt}
                    {answered && isCorrect && <Check size={15} />}
                    {answered && isPicked && !isCorrect && <X size={15} />}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
