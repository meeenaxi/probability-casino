import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RotateCcw,
  LogOut,
  Pencil,
  Menu,
  X,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { Nav, View } from '../../lib/nav'
import { useGameStore, winRate } from '../../store/useGameStore'
import { credits } from '../../lib/format'
import { Button, Modal, cx } from '../ui/primitives'
import { Logo } from '../ui/Logo'
import { isMuted, onMuteChange, setMuted, sfx } from '../../lib/sound'

const NAV: Array<{ v: View; label: string; emoji: string }> = [
  { v: 'lobby', label: 'Lobby', emoji: '🎪' },
  { v: 'lab', label: 'Probability Lab', emoji: '🧪' },
  { v: 'dealer', label: 'The Mathematician', emoji: '🤖' },
  { v: 'leaderboard', label: 'Leaderboard', emoji: '🏆' },
  { v: 'stats', label: 'My Stats', emoji: '📊' },
  { v: 'rules', label: 'How to Play', emoji: '📖' },
]

export function Header({ nav }: { nav: Nav }) {
  const { nickname, balance, stats } = useGameStore((s) => ({
    nickname: s.nickname,
    balance: s.balance,
    stats: s.stats,
  }))
  const [menuOpen, setMenuOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [muted, setMutedState] = useState(isMuted())
  useEffect(() => onMuteChange(() => setMutedState(isMuted())), [])

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-900/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2.5 sm:px-5">
          {/* logo */}
          <button
            onClick={() => nav.go('lobby')}
            className="flex items-center gap-2.5"
            aria-label="Go to lobby"
          >
            <Logo size={40} />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="font-display text-base font-bold text-white">Probability</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-500">
                SESTECH Casino
              </span>
            </span>
          </button>

          {/* desktop nav */}
          <nav className="mx-2 hidden flex-1 items-center gap-1 lg:flex">
            {NAV.map(({ v, label, emoji }) => (
              <button
                key={v}
                onClick={() => { sfx('click'); nav.go(v) }}
                className={cx(
                  'flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors',
                  nav.view === v
                    ? 'bg-gold-600/15 text-gold-300'
                    : 'text-white/60 hover:bg-white/5 hover:text-white',
                )}
              >
                <span className="text-base">{emoji}</span> {label}
              </button>
            ))}
          </nav>

          <div className="flex-1 lg:hidden" />

          {/* wallet */}
          <button
            onClick={() => nav.go('stats')}
            className="group flex items-center gap-2 rounded-2xl border-2 border-coin-400 bg-gradient-to-br from-[#fffbe6] to-[#ffffff] py-1.5 pl-2.5 pr-3.5"
          >
            <motion.span key={balance} initial={{ rotateY: 180, scale: 1.4 }} animate={{ rotateY: 0, scale: 1 }} className="text-xl">🪙</motion.span>
            <div className="flex flex-col items-end leading-none">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
                {nickname}
              </span>
              <motion.span
                key={balance}
                initial={{ scale: 1.15, color: '#8c1c2b' }}
                animate={{ scale: 1, color: '#8c1c2b' }}
                className="font-mono text-base font-bold text-gold-400"
              >
                {credits(balance)}
              </motion.span>
            </div>
            <span className="hidden h-8 w-px bg-white/10 sm:block" />
            <span className="hidden text-right text-[10px] leading-tight text-white/40 sm:block">
              win rate
              <br />
              <span className="font-mono text-white/70">
                {(winRate(stats) * 100).toFixed(0)}%
              </span>
            </span>
          </button>

          <button
            onClick={() => { setMuted(!muted); if (muted) sfx('coin') }}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-ink-800 text-white/80 hover:bg-ink-700"
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            title={muted ? 'Sound off' : 'Sound on'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* menu button */}
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-ink-800 text-white/80 hover:bg-ink-700"
            aria-label="Menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* mobile / dropdown menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-white/10 bg-ink-900/95"
            >
              <div className="mx-auto max-w-6xl px-3 py-3 sm:px-5">
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:hidden">
                  {NAV.map(({ v, label, emoji }) => (
                    <button
                      key={v}
                      onClick={() => {
                        nav.go(v)
                        setMenuOpen(false)
                      }}
                      className={cx(
                        'flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium',
                        nav.view === v
                          ? 'bg-gold-600/15 text-gold-300'
                          : 'bg-white/5 text-white/70',
                      )}
                    >
                      <span className="text-lg">{emoji}</span> {label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-2 border-t border-white/10 pt-3 lg:border-0 lg:pt-0">
                  <Button variant="ghost" size="sm" onClick={() => { setRenameOpen(true); setMenuOpen(false) }}>
                    <Pencil size={14} /> Rename
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => { setResetOpen(true); setMenuOpen(false) }}>
                    <RotateCcw size={14} /> Reset account
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setMenuOpen(false); useGameStore.getState().logout() }}>
                    <LogOut size={14} /> New player
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <ResetModal open={resetOpen} onClose={() => setResetOpen(false)} />
      <RenameModal open={renameOpen} onClose={() => setRenameOpen(false)} />
    </>
  )
}

function ResetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reset = useGameStore((s) => s.resetAccount)
  return (
    <Modal open={open} onClose={onClose} title="Reset casino account?">
      <p className="text-sm text-white/70">
        This restores your balance to {credits(10000)} and clears your statistics and game history.
        Your nickname stays the same. This cannot be undone.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            reset()
            onClose()
          }}
        >
          <RotateCcw size={15} /> Reset now
        </Button>
      </div>
    </Modal>
  )
}

function RenameModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { nickname, rename } = useGameStore((s) => ({ nickname: s.nickname, rename: s.rename }))
  const [val, setVal] = useState(nickname ?? '')
  return (
    <Modal open={open} onClose={onClose} title="Change nickname">
      <input
        value={val}
        onChange={(e) => setVal(e.target.value)}
        maxLength={18}
        className="w-full rounded-xl border border-white/15 bg-ink-900/70 px-4 py-3 text-white outline-none focus:border-gold-600/60"
      />
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            if (val.trim()) rename(val)
            onClose()
          }}
        >
          Save
        </Button>
      </div>
    </Modal>
  )
}
