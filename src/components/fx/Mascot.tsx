import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { claimBurst, useFx, type FxKind } from '../../store/useFx'
import { PROBABILITY_FACTS } from '../../data/games'
import { sfx } from '../../lib/sound'

const LINES: Record<FxKind, string[]> = {
  win: ['Beautiful! 🎉', 'The maths is on your side! 📐', 'Cha-ching! 💰', 'Nice call! ✨'],
  big: ['WOW! Big win! 🌟', 'Statistically spectacular! 🤩', 'Look at those coins! 🪙'],
  jackpot: ['JACKPOT!!! 💰🎰🎉', 'Incredibly rare — enjoy it! 👑'],
  lose: [
    'Independent events have no memory 🧠',
    'Luck evens out… eventually 📈',
    'Shake it off — try again! 🍀',
    'The house edge is just maths, not magic 🎩',
  ],
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** Professor Pi — an emoji mascot who reacts to wins/losses and shares probability facts when tapped. */
export function Mascot() {
  const burst = useFx((s) => s.burst)
  const [msg, setMsg] = useState<string | null>(null)
  const [mood, setMood] = useState<FxKind | 'idle'>('idle')
  const timer = useRef<number | null>(null)

  const say = (text: string, m: FxKind | 'idle', ms = 4200) => {
    setMsg(text)
    setMood(m)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setMsg(null)
      setMood('idle')
    }, ms)
  }

  useEffect(() => {
    if (burst && claimBurst('mascot', burst.id)) say(pick(LINES[burst.kind]), burst.kind)
  }, [burst])

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current)
  }, [])

  const face = mood === 'lose' ? '🦉' : mood === 'jackpot' ? '🤩' : mood === 'big' ? '🥳' : mood === 'win' ? '😄' : '🦉'

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-end gap-2 sm:bottom-5 sm:left-5">
      <motion.button
        onClick={() => {
          sfx('coin')
          say(`Did you know? ${pick(PROBABILITY_FACTS)}`, 'idle', 7000)
        }}
        aria-label="Professor Pi — tap for a probability fact"
        className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] sm:h-14 sm:w-14 border-coin-400 bg-[#ffffff] text-3xl shadow-lg"
        animate={
          mood === 'lose'
            ? { rotate: [0, -10, 10, -6, 0] }
            : mood === 'idle'
              ? { y: [0, -4, 0] }
              : { y: [0, -18, 0, -10, 0], scale: [1, 1.15, 1] }
        }
        transition={{ duration: mood === 'idle' ? 3 : 0.8, repeat: mood === 'idle' ? Infinity : 0 }}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.9 }}
      >
        {face}
      </motion.button>
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6, x: -10 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="mb-3 max-w-[240px] rounded-2xl rounded-bl-sm border-2 border-candy-pink bg-[#ffffff] px-3 py-2 text-sm font-medium text-white shadow-lg"
          >
            <span className="mr-1 font-display text-xs font-bold uppercase tracking-wide text-gold-400">Prof. Pi</span>
            <br />
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
