import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { RefreshCw, DoorClosed } from 'lucide-react'
import type { Nav } from '../../../lib/nav'
import { GAMES } from '../../../data/games'
import { randInt } from '../../../lib/rng'
import { useGameStore } from '../../../store/useGameStore'
import { credits, pct } from '../../../lib/format'
import { Button, Card, Pill } from '../../ui/primitives'
import { BetControl } from '../../shared/BetControl'
import { GameLayout } from '../../shared/GameLayout'
import { MathPanel, Formula, KeyFacts } from '../../shared/MathPanel'
import { TwoLineChart } from '../../shared/Charts'

const META = GAMES.find((g) => g.id === 'montyhall')!

type Phase = 'choose' | 'decide' | 'done'

/** Choose which goat door the host opens, following the correct rules. */
function hostReveal(car: number, picked: number): number {
  const options = [0, 1, 2].filter((d) => d !== picked && d !== car)
  return options[randInt(options.length)]
}

export function MontyHall({ nav }: { nav: Nav }) {
  return (
    <GameLayout nav={nav} meta={META} play={<Play />} maths={<Maths />} simulate={<Simulate />} />
  )
}

function Play() {
  const { balance, settle, recordMontyHall } = useGameStore((s) => ({
    balance: s.balance,
    settle: s.settle,
    recordMontyHall: s.recordMontyHall,
  }))
  const mh = useGameStore((s) => s.stats.montyHall)

  const [stake, setStake] = useState(100)
  const [phase, setPhase] = useState<Phase>('choose')
  const [car, setCar] = useState(() => randInt(3))
  const [picked, setPicked] = useState<number | null>(null)
  const [revealed, setRevealed] = useState<number | null>(null)
  const [finalDoor, setFinalDoor] = useState<number | null>(null)
  const [won, setWon] = useState(false)
  const [lastChoice, setLastChoice] = useState<'stay' | 'switch' | null>(null)

  const canBet = balance >= META.minBet

  function pick(door: number) {
    if (phase !== 'choose' || !canBet) return
    const rev = hostReveal(car, door)
    setPicked(door)
    setRevealed(rev)
    setPhase('decide')
  }

  function decide(choice: 'stay' | 'switch') {
    if (phase !== 'decide' || picked === null || revealed === null) return
    const other = [0, 1, 2].find((d) => d !== picked && d !== revealed)!
    const final = choice === 'stay' ? picked : other
    const didWin = final === car
    setFinalDoor(final)
    setWon(didWin)
    setLastChoice(choice)
    recordMontyHall(choice, didWin)
    settle({
      game: 'montyhall',
      label: 'Monty Hall',
      detail: `${choice === 'switch' ? 'Switched' : 'Stayed'} · ${didWin ? 'found the car' : 'got a goat'}`,
      stake,
      profit: didWin ? stake : -stake,
    })
    setPhase('done')
  }

  function again() {
    setCar(randInt(3))
    setPicked(null)
    setRevealed(null)
    setFinalDoor(null)
    setWon(false)
    setLastChoice(null)
    setPhase('choose')
  }

  const switchWr = mh.switchPlays ? mh.switchWins / mh.switchPlays : 0
  const stayWr = mh.stayPlays ? mh.stayWins / mh.stayPlays : 0

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <Card felt className="p-5 sm:p-7">
        <div className="mb-4 text-center">
          <p className="font-display text-lg text-white/80">
            {phase === 'choose' && (canBet ? 'Pick a door — one hides the car.' : 'Not enough balance. Reset your account to keep playing.')}
            {phase === 'decide' && 'The host opened a goat. Do you stay or switch?'}
            {phase === 'done' && (won ? '🎉 You won the car!' : 'A goat. Better luck next round.')}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-5">
          {[0, 1, 2].map((d) => {
            const isOpen =
              (phase === 'decide' && d === revealed) || phase === 'done'
            const isPicked = picked === d
            const isFinal = finalDoor === d
            const hasCar = car === d
            return (
              <Door
                key={d}
                index={d}
                open={isOpen}
                hasCar={hasCar}
                picked={isPicked}
                finalWinner={phase === 'done' && isFinal}
                selectable={phase === 'choose' && canBet}
                dimmed={phase === 'decide' && d === revealed}
                onClick={() => pick(d)}
              />
            )
          })}
        </div>

        <div className="mt-6">
          {phase === 'decide' && (
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button size="lg" variant="ghost" onClick={() => decide('stay')} className="sm:w-48">
                <DoorClosed size={16} /> Stay with door {picked! + 1}
              </Button>
              <Button size="lg" onClick={() => decide('switch')} className="sm:w-48">
                <RefreshCw size={16} /> Switch doors
              </Button>
            </div>
          )}
          {phase === 'done' && (
            <div className="flex flex-col items-center gap-3">
              <Pill tone={won ? 'good' : 'bad'}>
                {lastChoice === 'switch' ? 'Switched' : 'Stayed'} · {won ? `+${credits(stake)}` : `-${credits(stake)}`}
              </Pill>
              <Button size="lg" onClick={again}>
                <RefreshCw size={16} /> Play again
              </Button>
            </div>
          )}
          {phase === 'choose' && (
            <p className="text-center text-xs text-white/40">
              Tip: the mathematically best strategy is to <span className="text-gold-400">switch</span>.
              Try both and watch your stats below.
            </p>
          )}
        </div>
      </Card>

      <div className="space-y-4">
        <BetControl
          value={stake}
          onChange={setStake}
          min={META.minBet}
          max={META.maxBet}
          balance={balance}
          disabled={phase !== 'choose'}
        />
        <Card className="p-4">
          <h4 className="label-muted mb-2">Your decisions</h4>
          <div className="space-y-2 text-sm">
            <Row label="Stayed" wins={mh.stayWins} plays={mh.stayPlays} wr={stayWr} theory="33%" />
            <Row
              label="Switched"
              wins={mh.switchWins}
              plays={mh.switchPlays}
              wr={switchWr}
              theory="67%"
              gold
            />
          </div>
          <p className="mt-3 text-[11px] leading-snug text-white/40">
            Over many rounds, switching should win about twice as often as staying.
          </p>
        </Card>
      </div>
    </div>
  )
}

function Row({
  label,
  wins,
  plays,
  wr,
  theory,
  gold,
}: {
  label: string
  wins: number
  plays: number
  wr: number
  theory: string
  gold?: boolean
}) {
  return (
    <div className={`rounded-lg border px-3 py-2 ${gold ? 'border-gold-600/30 bg-gold-600/10' : 'border-white/10 bg-ink-700/50'}`}>
      <div className="flex items-center justify-between">
        <span className={gold ? 'font-semibold text-gold-300' : 'text-white/80'}>{label}</span>
        <span className="font-mono text-white/70">
          {wins}/{plays}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between text-[11px] text-white/40">
        <span>win rate {plays ? pct(wr, 0) : '—'}</span>
        <span>theory {theory}</span>
      </div>
    </div>
  )
}

function Door({
  index,
  open,
  hasCar,
  picked,
  finalWinner,
  selectable,
  dimmed,
  onClick,
}: {
  index: number
  open: boolean
  hasCar: boolean
  picked: boolean
  finalWinner: boolean
  selectable: boolean
  dimmed: boolean
  onClick: () => void
}) {
  return (
    <motion.button
      whileHover={selectable ? { y: -6 } : undefined}
      whileTap={selectable ? { scale: 0.97 } : undefined}
      onClick={onClick}
      disabled={!selectable}
      className={`relative aspect-[2/3] overflow-hidden rounded-xl border-2 transition-colors ${
        finalWinner
          ? 'border-gold-500 shadow-glow'
          : picked
            ? 'border-gold-600/70'
            : 'border-white/15'
      } ${dimmed ? 'opacity-60' : ''} ${selectable ? 'cursor-pointer hover:border-gold-500' : 'cursor-default'}`}
      style={{
        background: open
          ? hasCar
            ? 'radial-gradient(circle at 50% 35%, #f6dde0, #ffffff)'
            : 'radial-gradient(circle at 50% 35%, #e3eaf5, #ffffff)'
          : 'linear-gradient(160deg, #eef3fb 0%, #d3def0 100%)',
      }}
    >
      {open ? (
        <motion.div
          initial={{ rotateY: 90, opacity: 0 }}
          animate={{ rotateY: 0, opacity: 1 }}
          className="flex h-full flex-col items-center justify-center gap-2"
        >
          {hasCar ? (
            <motion.span className="text-6xl" animate={{ x: [-6, 6, -6], rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 1 }}>🚗</motion.span>
          ) : (
            <motion.span className="text-6xl" animate={{ y: [0, -14, 0] }} transition={{ repeat: Infinity, duration: 0.7 }}>🐐</motion.span>
          )}
          <span className="text-xs font-semibold text-white/50">
            {hasCar ? 'CAR' : 'GOAT'}
          </span>
        </motion.div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-1">
          <span className="font-display text-4xl font-bold text-gold-500/90">{index + 1}</span>
          <span className="text-xs text-white/40">{picked ? 'your pick' : 'tap to pick'}</span>
        </div>
      )}
      {picked && !open && (
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-gold-sheen px-2 py-0.5 text-[10px] font-bold text-ink-900">
          PICKED
        </span>
      )}
    </motion.button>
  )
}

// ---------- Mathematics ----------
function Maths() {
  return (
    <MathPanel>
      <p>
        You choose one of three doors. Behind one is a car; behind the other two, goats. The host —
        who <em>knows</em> where the car is — then opens a different door, always revealing a goat,
        and offers you the chance to switch.
      </p>

      <KeyFacts
        items={[
          { k: 'P(win | stay)', v: '1⁄3 ≈ 33.3%' },
          { k: 'P(win | switch)', v: '2⁄3 ≈ 66.7%' },
          { k: 'Payout', v: '1 : 1 (even money)' },
        ]}
      />

      <h4 className="font-semibold text-white">Why staying wins only 1⁄3</h4>
      <p>
        Your first pick is made with no information: there are three equally likely doors, so your
        chosen door hides the car with probability 1⁄3. The host opening a goat door does nothing to
        change the door you already locked in — it stays at 1⁄3.
      </p>

      <h4 className="font-semibold text-white">Why switching wins 2⁄3</h4>
      <p>
        The car is behind your door (1⁄3) or behind one of the other two (2⁄3). When it is in the
        other pair, the host is <em>forced</em> to open the goat among them, leaving the car behind
        the single remaining door. So switching wins exactly whenever your first pick was wrong —
        which is 2⁄3 of the time.
      </p>
      <Formula>P(switch wins) = 1 − P(first pick correct) = 1 − 1⁄3 = 2⁄3</Formula>

      <h4 className="font-semibold text-white">The host’s information is the key</h4>
      <p>
        The host’s choice is not random — it is conditioned on where the car is. That injected
        information is what makes the two unopened doors unequal. Expected value of a {credits(100)}{' '}
        bet: staying returns on average {credits(66.7)} (a {credits(-33.3)} loss), while switching
        returns {credits(133.3)} (a {credits(33.3)} gain). Switching is the only +EV casino game on
        the floor — enjoy it.
      </p>
    </MathPanel>
  )
}

// ---------- Simulation ----------
function simulateMonty(n: number) {
  let stayWins = 0
  let switchWins = 0
  const points: Array<{ trials: number; stay: number; switch: number }> = []
  const marks = sampleMarks(n)
  for (let i = 1; i <= n; i++) {
    const car = randInt(3)
    const picked = randInt(3)
    // staying wins iff first pick is the car
    if (picked === car) stayWins++
    else switchWins++ // switching wins iff first pick was wrong
    if (marks.has(i)) {
      points.push({ trials: i, stay: stayWins / i, switch: switchWins / i })
    }
  }
  return { stayWins, switchWins, points }
}

function sampleMarks(n: number): Set<number> {
  const marks = new Set<number>()
  const count = 60
  for (let i = 1; i <= count; i++) {
    marks.add(Math.max(1, Math.round((n * i) / count)))
  }
  marks.add(n)
  return marks
}

function Simulate() {
  const [n, setN] = useState(1000)
  const [result, setResult] = useState<ReturnType<typeof simulateMonty> | null>(null)
  const [running, setRunning] = useState(false)

  function run() {
    setRunning(true)
    // let the button state paint before the (fast) synchronous run
    setTimeout(() => {
      setResult(simulateMonty(n))
      setRunning(false)
    }, 20)
  }

  const chartData = useMemo(() => result?.points ?? [], [result])

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="mb-1 font-display text-lg font-semibold text-white">
          Simulate the two strategies
        </h3>
        <p className="mb-4 text-sm text-white/55">
          Play out thousands of games where a virtual player always stays versus always switches.
          Watch each win rate converge on its theoretical value.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {[100, 1000, 10000, 100000].map((v) => (
            <button
              key={v}
              onClick={() => setN(v)}
              className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                n === v
                  ? 'border-gold-600/60 bg-gold-600/15 text-gold-300'
                  : 'border-white/10 bg-ink-700/60 text-white/60'
              }`}
            >
              {v.toLocaleString('en-IN')}
            </button>
          ))}
          <Button onClick={run} disabled={running} className="ml-auto">
            <RefreshCw size={15} className={running ? 'animate-spin' : ''} />
            Simulate {n.toLocaleString('en-IN')} games
          </Button>
        </div>
      </Card>

      {result && (
        <Card className="p-5">
          <div className="mb-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-ink-700/60 p-3 text-center">
              <div className="label-muted">Always stay</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">
                {pct(result.stayWins / n, 1)}
              </div>
              <div className="text-[11px] text-white/40">theory 33.3%</div>
            </div>
            <div className="rounded-xl border border-gold-600/30 bg-gold-600/10 p-3 text-center">
              <div className="label-muted text-gold-500/80">Always switch</div>
              <div className="mt-1 font-mono text-2xl font-bold text-gold-300">
                {pct(result.switchWins / n, 1)}
              </div>
              <div className="text-[11px] text-gold-500/70">theory 66.7%</div>
            </div>
          </div>
          <TwoLineChart
            data={chartData}
            keys={[
              { key: 'switch', name: 'Switch', color: '#8c1c2b' },
              { key: 'stay', name: 'Stay', color: '#1d6f8f' },
            ]}
          />
          <p className="mt-3 text-center text-xs text-white/40">
            Law of Large Numbers in action: the more games played, the closer the experimental win
            rates hug the 1⁄3 and 2⁄3 lines.
          </p>
        </Card>
      )}
    </div>
  )
}
