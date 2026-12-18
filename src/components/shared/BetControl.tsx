import { Minus, Plus, Coins } from 'lucide-react'
import { credits } from '../../lib/format'
import { cx } from '../ui/primitives'

const QUICK = [50, 100, 500, 1000]

export function BetControl({
  value,
  onChange,
  min,
  max,
  balance,
  disabled,
}: {
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  balance: number
  disabled?: boolean
}) {
  const ceiling = Math.min(max, balance)
  const clamp = (v: number) => Math.max(min, Math.min(ceiling, Math.round(v)))

  const step = value < 500 ? 50 : value < 2000 ? 100 : 500

  return (
    <div className={cx('rounded-xl border border-white/10 bg-ink-700/60 p-3', disabled && 'opacity-50')}>
      <div className="mb-2 flex items-center justify-between">
        <span className="label-muted flex items-center gap-1.5">
          <Coins size={13} className="text-gold-500" /> Your bet
        </span>
        <span className="text-[11px] text-white/40">
          {min}–{max.toLocaleString('en-IN')} · max here {credits(ceiling)}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled || value <= min}
          onClick={() => onChange(clamp(value - step))}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-ink-600 text-white/80 hover:bg-ink-500 disabled:opacity-30"
          aria-label="Decrease bet"
        >
          <Minus size={16} />
        </button>

        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-gold-500">
            ₹
          </span>
          <input
            type="number"
            inputMode="numeric"
            value={value}
            disabled={disabled}
            min={min}
            max={ceiling}
            onChange={(e) => onChange(clamp(Number(e.target.value) || min))}
            className="w-full rounded-lg border border-white/10 bg-ink-800 py-2.5 pl-7 pr-3 text-center font-mono text-lg font-semibold text-white outline-none focus:border-gold-600/60"
          />
        </div>

        <button
          type="button"
          disabled={disabled || value >= ceiling}
          onClick={() => onChange(clamp(value + step))}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-ink-600 text-white/80 hover:bg-ink-500 disabled:opacity-30"
          aria-label="Increase bet"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.filter((q) => q <= ceiling).map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onClick={() => onChange(clamp(q))}
            className={cx(
              'rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors',
              value === q
                ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                : 'border-white/10 bg-ink-600/70 text-white/60 hover:text-white',
            )}
          >
            {q}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(clamp(Math.floor(ceiling / 2)))}
          className="rounded-md border border-white/10 bg-ink-600/70 px-2.5 py-1 text-xs font-semibold text-white/60 hover:text-white"
        >
          ½
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(clamp(ceiling))}
          className="rounded-md border border-white/10 bg-ink-600/70 px-2.5 py-1 text-xs font-semibold text-white/60 hover:text-white"
        >
          Max
        </button>
      </div>
    </div>
  )
}
