import { useEffect, useRef } from 'react'
import { WHEEL_ORDER, colorOf } from './logic'

const SIZE = 300
const C = SIZE / 2
const R_OUT = 142
const R_IN = 92
const SEG = 360 / WHEEL_ORDER.length

const COLORS: Record<string, string> = {
  red: '#c62332',
  black: '#14161c',
  green: '#1b7a4b',
}

// angle measured from top (12 o'clock), clockwise positive
function pointAt(angleDeg: number, r: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180
  return [C + r * Math.sin(a), C - r * Math.cos(a)]
}

function segmentPath(i: number): string {
  const start = i * SEG - SEG / 2
  const end = i * SEG + SEG / 2
  const [x1, y1] = pointAt(start, R_OUT)
  const [x2, y2] = pointAt(end, R_OUT)
  const [x3, y3] = pointAt(end, R_IN)
  const [x4, y4] = pointAt(start, R_IN)
  return `M ${x1} ${y1} A ${R_OUT} ${R_OUT} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${R_IN} ${R_IN} 0 0 0 ${x4} ${y4} Z`
}

export function RouletteWheel({
  rotation,
  spinning,
  onRest,
}: {
  rotation: number
  spinning: boolean
  onRest: () => void
}) {
  const gRef = useRef<SVGGElement>(null)
  const current = useRef(0)
  const onRestRef = useRef(onRest)
  onRestRef.current = onRest

  // Drive the rotation with requestAnimationFrame so it is independent of CSS
  // transitions (which the OS "reduce motion" setting can switch off).
  useEffect(() => {
    const el = gRef.current
    if (!el) return
    const apply = (deg: number) => {
      current.current = deg
      el.setAttribute('transform', `rotate(${deg} ${C} ${C})`)
    }
    if (!spinning) {
      apply(rotation)
      return
    }
    const from = current.current
    const to = rotation
    const DURATION = 4200
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / DURATION)
      const eased = 1 - Math.pow(1 - t, 4)
      apply(from + (to - from) * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
      else onRestRef.current()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [rotation, spinning])

  return (
    <div className="relative mx-auto" style={{ width: SIZE, maxWidth: '100%' }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full drop-shadow-2xl">
        <circle cx={C} cy={C} r={R_OUT + 8} fill="#eef3fb" stroke="#8c1c2b" strokeOpacity={0.45} strokeWidth={2} />
        <g ref={gRef}>
          {WHEEL_ORDER.map((n, i) => {
            const [tx, ty] = pointAt(i * SEG, (R_OUT + R_IN) / 2)
            return (
              <g key={n}>
                <path d={segmentPath(i)} fill={COLORS[colorOf(n)]} stroke="#000" strokeOpacity={0.4} strokeWidth={0.6} />
                <text
                  x={tx}
                  y={ty}
                  fill="#fff"
                  fontSize={10}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${i * SEG} ${tx} ${ty})`}
                >
                  {n}
                </text>
              </g>
            )
          })}
          <circle cx={C} cy={C} r={R_IN} fill="#13244a" stroke="#8c1c2b" strokeOpacity={0.3} strokeWidth={1.5} />
          <circle cx={C} cy={C} r={R_IN - 18} fill="none" stroke="#8c1c2b" strokeOpacity={0.15} strokeWidth={1} />
        </g>

        {/* hub */}
        <circle cx={C} cy={C} r={26} fill="url(#hub)" stroke="#8c1c2b" strokeOpacity={0.5} />
        <defs>
          <radialGradient id="hub" cx="50%" cy="35%">
            <stop offset="0%" stopColor="#c4505d" />
            <stop offset="60%" stopColor="#8c1c2b" />
            <stop offset="100%" stopColor="#5e0f1c" />
          </radialGradient>
        </defs>
        <text x={C} y={C} fill="#ffffff" fontSize={12} fontWeight={800} textAnchor="middle" dominantBaseline="central">
          37
        </text>
      </svg>

      {/* fixed pointer at top */}
      <div className="absolute left-1/2 top-[-2px] -translate-x-1/2">
        <svg width="26" height="22" viewBox="0 0 26 22">
          <polygon points="13,22 2,2 24,2" fill="#c4505d" stroke="#13244a" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  )
}
