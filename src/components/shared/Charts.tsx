import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const AXIS = { fontSize: 11, fill: 'rgba(19,36,74,0.6)' }
const GRID = 'rgba(19,36,74,0.1)'

const tooltipStyle = {
  background: '#ffffff',
  border: '1px solid rgba(19,36,74,0.2)',
  borderRadius: 10,
  fontSize: 12,
  color: '#13244a',
}

/** Convergence chart: experimental value approaching a theoretical reference line. */
export function ConvergenceChart({
  data,
  theoretical,
  yLabel,
  domain,
}: {
  data: Array<{ trials: number; value: number }>
  theoretical: number
  yLabel?: string
  domain?: [number, number]
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <defs>
            <linearGradient id="conv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8c1c2b" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#8c1c2b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="trials"
            scale="log"
            domain={['auto', 'auto']}
            tick={AXIS}
            tickFormatter={(v) => v.toLocaleString('en-IN')}
            stroke={GRID}
          />
          <YAxis
            tick={AXIS}
            domain={domain ?? ['auto', 'auto']}
            stroke={GRID}
            width={48}
            label={
              yLabel
                ? { value: yLabel, angle: -90, position: 'insideLeft', style: AXIS }
                : undefined
            }
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: number) => [Number(v).toFixed(4), 'Experimental']}
            labelFormatter={(l) => `${Number(l).toLocaleString('en-IN')} trials`}
          />
          <ReferenceLine
            y={theoretical}
            stroke="#1d6f8f"
            strokeDasharray="5 4"
            label={{ value: `theory ${theoretical.toFixed(3)}`, fill: '#1d6f8f', fontSize: 11, position: 'right' }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#8c1c2b"
            strokeWidth={2}
            fill="url(#conv)"
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export interface DistBar {
  label: string
  theoretical: number
  experimental?: number
  highlight?: boolean
}

/** Theoretical vs experimental bars (probability distribution). */
export function DistributionChart({
  data,
  showExperimental,
}: {
  data: DistBar[]
  showExperimental?: boolean
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} stroke={GRID} />
          <YAxis
            tick={AXIS}
            stroke={GRID}
            width={44}
            tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: number, n) => [`${(v * 100).toFixed(2)}%`, n as string]}
          />
          {showExperimental && <Legend wrapperStyle={{ fontSize: 11 }} />}
          <Bar dataKey="theoretical" name="Theoretical" radius={[3, 3, 0, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.highlight ? '#8c1c2b' : '#9db2d6'} />
            ))}
          </Bar>
          {showExperimental && (
            <Bar
              dataKey="experimental"
              name="Experimental"
              fill="#8c1c2b"
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Simple two-series comparison line (used for Monty Hall simulation). */
export function TwoLineChart({
  data,
  keys,
}: {
  data: Array<Record<string, number>>
  keys: Array<{ key: string; name: string; color: string }>
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="trials"
            tick={AXIS}
            stroke={GRID}
            tickFormatter={(v) => v.toLocaleString('en-IN')}
          />
          <YAxis
            tick={AXIS}
            stroke={GRID}
            width={44}
            domain={[0, 1]}
            tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v: number, n) => [`${(v * 100).toFixed(1)}%`, n as string]}
            labelFormatter={(l) => `${Number(l).toLocaleString('en-IN')} games`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {keys.map((k) => (
            <Line
              key={k.key}
              type="monotone"
              dataKey={k.key}
              name={k.name}
              stroke={k.color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
