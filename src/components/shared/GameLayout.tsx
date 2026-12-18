import { useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Nav } from '../../lib/nav'
import type { GameMeta } from '../../lib/types'
import { useGameStore } from '../../store/useGameStore'
import { credits } from '../../lib/format'
import { Pill, cx } from '../ui/primitives'
import { PageHeader } from '../layout/PageHeader'

type Tab = 'play' | 'maths' | 'simulate'

export function GameLayout({
  nav,
  meta,
  play,
  maths,
  simulate,
}: {
  nav: Nav
  meta: GameMeta
  play: ReactNode
  maths: ReactNode
  simulate: ReactNode
}) {
  const [tab, setTab] = useState<Tab>('play')
  const balance = useGameStore((s) => s.balance)

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'play', label: '🎮 Play' },
    { id: 'maths', label: '🧠 The Mathematics' },
    { id: 'simulate', label: '🧪 Simulate' },
  ]

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-5">
      <PageHeader
        nav={nav}
        kicker={meta.tagline}
        title={meta.name}
        emoji={meta.emoji}
        right={
          <div className="flex flex-col items-end gap-1.5">
            <Pill tone="gold">{meta.edgeLabel}</Pill>
            <span className="font-mono text-sm text-white/60">
              Balance <span className="text-gold-400">{credits(balance)}</span>
            </span>
          </div>
        }
      />

      <div className="mb-5 inline-flex rounded-full border-2 border-coin-400/60 bg-ink-800 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cx(
              'flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors sm:px-4',
              tab === t.id ? 'bg-gold-600/20 text-gold-300' : 'text-white/55 hover:text-white',
            )}
          >
            <span className="hidden sm:inline">{t.label}</span>
            <span className="sm:hidden">{t.id === 'maths' ? '🧠 Maths' : t.label}</span>
          </button>
        ))}
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {tab === 'play' && play}
        {tab === 'maths' && maths}
        {tab === 'simulate' && simulate}
      </motion.div>
    </div>
  )
}
