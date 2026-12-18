import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sparkles, ArrowRight, ShieldCheck } from 'lucide-react'
import { useGameStore, STARTING } from '../store/useGameStore'
import { credits } from '../lib/format'
import { Button } from './ui/primitives'
import { Logo } from './ui/Logo'

const SUGGESTIONS = ['AceOfSpades', 'BayesianBandit', 'LuckyLambda', 'SigmaRoller', 'PiHunter']

export function Welcome() {
  const startPlayer = useGameStore((s) => s.startPlayer)
  const [name, setName] = useState('')

  const submit = () => {
    const clean = name.trim()
    if (!clean) return
    startPlayer(clean)
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* ambient chips */}
      <FloatingDecor />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-lg"
      >
        <div className="mb-6 text-center">
          <Logo size={104} className="mx-auto mb-4 shadow-lg" />
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold-600/30 bg-gold-600/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            <Sparkles size={13} /> National Mathematics Day
          </div>
          <div className="mb-1 flex justify-center gap-3 text-4xl">
            {['🎲', '🃏', '🎰', '🎡', '🪙'].map((e, i) => (
              <span key={i} className="inline-block animate-bouncy" style={{ animationDelay: `${i * 0.25}s` }}>
                {e}
              </span>
            ))}
          </div>
          <h1 className="font-display text-5xl font-bold leading-none sm:text-6xl">
            <span className="text-gold-400">Probability</span>
            <br />
            <span className="text-white">Casino</span>
          </h1>
          <p className="mt-4 font-display text-lg italic text-white/60">
            Where Mathematics Meets Luck ✨
          </p>
        </div>

        <div className="panel-felt p-6 shadow-xl">
          <label className="label-muted mb-2 block">Choose your player nickname</label>
          <div className="flex gap-2">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              maxLength={18}
              placeholder="e.g. BayesianBandit"
              className="flex-1 rounded-xl border border-white/15 bg-ink-900/70 px-4 py-3 text-white outline-none placeholder:text-white/25 focus:border-gold-600/60"
            />
            <Button size="lg" onClick={submit} disabled={!name.trim()} className="shrink-0">
              Enter <ArrowRight size={16} />
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => setName(s)}
                className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-white/55 hover:text-gold-300"
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl border border-gold-600/20 bg-ink-900/50 px-3 py-3">
              <div className="label-muted">Starting balance</div>
              <div className="mt-1 font-mono text-xl font-bold text-gold-400">
                {credits(STARTING)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-ink-900/50 px-3 py-3">
              <div className="label-muted">To register</div>
              <div className="mt-1 text-sm font-semibold text-white/80">
                Nothing — just a name
              </div>
            </div>
          </div>
        </div>

        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-white/40">
          <ShieldCheck size={14} className="text-emerald-400/70" />
          Virtual credits only. No real money, no deposits, no sign-up. Your score appears on the
          live event leaderboard.
        </p>
      </motion.div>
    </div>
  )
}

function FloatingDecor() {
  const chips = [
    { c: '#b01f2f', x: '8%', y: '18%', d: 0 },
    { c: '#13244a', x: '84%', y: '22%', d: 1.2 },
    { c: '#7a1626', x: '16%', y: '74%', d: 0.6 },
    { c: '#3c5a9a', x: '78%', y: '70%', d: 1.8 },
  ]
  return (
    <>
      {chips.map((chip, i) => (
        <motion.div
          key={i}
          className="pointer-events-none absolute hidden sm:block"
          style={{ left: chip.x, top: chip.y }}
          animate={{ y: [0, -14, 0], rotate: [0, 8, 0] }}
          transition={{ duration: 6, delay: chip.d, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChipGlyph color={chip.c} />
        </motion.div>
      ))}
    </>
  )
}

function ChipGlyph({ color }: { color: string }) {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" className="drop-shadow-xl">
      <circle cx="32" cy="32" r="30" fill={color} opacity="0.9" />
      <circle cx="32" cy="32" r="30" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="2" />
      <circle
        cx="32"
        cy="32"
        r="21"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeDasharray="6 7"
      />
      <circle cx="32" cy="32" r="12" fill="#000" opacity="0.18" />
    </svg>
  )
}
