import { motion, type HTMLMotionProps } from 'framer-motion'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { sfx } from '../../lib/sound'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'gold' | 'ghost' | 'danger' | 'felt' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

export function Button({
  variant = 'gold',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonProps) {
  const base =
    'relative inline-flex items-center justify-center gap-2 rounded-2xl font-semibold tracking-wide transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed select-none'
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3.5 text-base',
  }
  const variants = {
    gold:
      'text-[#fff] bg-gold-sheen ring-2 ring-coin-400 shadow-[0_5px_0_#5e0f1c,0_10px_18px_-8px_rgba(122,22,38,0.6)] hover:brightness-110',
    outline:
      'text-gold-400 border border-gold-600/50 bg-gold-600/5 hover:bg-gold-600/15 hover:border-gold-500',
    ghost: 'text-white/80 border border-white/10 bg-white/5 hover:bg-white/10 hover:text-white',
    felt: 'text-white border border-gold-600/30 bg-felt-700 hover:bg-felt-600 hover:border-gold-600/50',
    danger:
      'text-[#fff] bg-gradient-to-br from-casino-red to-casino-redDark hover:brightness-110',
  }
  const { onClick, disabled } = rest
  return (
    <motion.button
      whileHover={disabled ? undefined : { scale: 1.05, y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.93, y: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 18 }}
      className={cx(base, sizes[size], variants[variant], className)}
      {...(rest as Omit<HTMLMotionProps<'button'>, 'ref'>)}
      onClick={(e) => {
        sfx('click')
        onClick?.(e)
      }}
    >
      {children}
    </motion.button>
  )
}

export function Card({
  children,
  className,
  felt,
}: {
  children: ReactNode
  className?: string
  felt?: boolean
}) {
  return <div className={cx(felt ? 'panel-felt' : 'panel', className)}>{children}</div>
}

export function Stat({
  label,
  value,
  tone = 'default',
  hint,
}: {
  label: string
  value: ReactNode
  tone?: 'default' | 'good' | 'bad' | 'gold'
  hint?: string
}) {
  const toneClass = {
    default: 'text-white',
    good: 'text-emerald-300',
    bad: 'text-red-300',
    gold: 'text-gold-400',
  }[tone]
  return (
    <div className="rounded-xl border border-white/10 bg-ink-700/60 px-3 py-2.5">
      <div className="label-muted">{label}</div>
      <div className={cx('mt-0.5 font-mono text-lg font-semibold leading-tight', toneClass)}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-white/35">{hint}</div>}
    </div>
  )
}

export function Pill({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode
  tone?: 'default' | 'gold' | 'good' | 'bad' | 'red'
  className?: string
}) {
  const tones = {
    default: 'bg-white/5 text-white/70 border-white/10',
    gold: 'bg-gold-600/10 text-gold-400 border-gold-600/30',
    good: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    bad: 'bg-red-500/10 text-red-300 border-red-500/30',
    red: 'bg-casino-red/15 text-red-200 border-casino-red/40',
  }
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function SectionTitle({
  kicker,
  title,
  className,
}: {
  kicker?: string
  title: string
  className?: string
}) {
  return (
    <div className={className}>
      {kicker && <div className="label-muted mb-1 text-gold-600/80">{kicker}</div>}
      <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
    </div>
  )
}

export function Modal({
  open,
  onClose,
  children,
  title,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  title?: string
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-white/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="panel relative z-10 w-full max-w-md p-5"
      >
        {title && (
          <h3 className="mb-3 font-display text-xl font-semibold text-gold-400">{title}</h3>
        )}
        {children}
      </motion.div>
    </div>
  )
}
