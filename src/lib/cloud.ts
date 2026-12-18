// Optional FREE live leaderboard, backed by Firebase Firestore (Spark plan —
// no credit card, no billing account). If the VITE_FIREBASE_* variables are not
// set, everything here is a no-op and the app silently uses the local board.
//
// Quota design (Spark limits: 50,000 reads/day, 20,000 writes/day):
//  • Writes: one small document per player, pushed at most once every
//    PUSH_INTERVAL_MS (the latest state wins), so rapid play never spams writes.
//  • Reads: listeners only ever watch a small top-N query, and only while a
//    leaderboard view is mounted. Firestore bills just the docs that enter or
//    change inside that top-N window, not every player's update.
import type { LeaderboardRow } from './types'
import { useGameStore } from '../store/useGameStore'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
}

export const cloudEnabled = Boolean(config.apiKey && config.projectId && config.appId)

const COLLECTION = 'players'
const PUSH_INTERVAL_MS = 20_000

type Fs = typeof import('firebase/firestore')
let ready: Promise<{ fs: Fs; db: import('firebase/firestore').Firestore }> | null = null

function init() {
  if (!ready) {
    ready = (async () => {
      const [{ initializeApp }, fs] = await Promise.all([
        import('firebase/app'),
        import('firebase/firestore'),
      ])
      const app = initializeApp(config)
      return { fs, db: fs.getFirestore(app) }
    })()
  }
  return ready
}

type Row = Omit<LeaderboardRow, 'updatedAt'>

let lastPushed = ''
let timer: number | null = null
let lastPushAt = 0

async function pushNow(row: Row) {
  const { fs, db } = await init()
  await fs.setDoc(fs.doc(db, COLLECTION, row.id), { ...row, updatedAt: Date.now() })
}

function schedulePush(row: Row) {
  const key = JSON.stringify(row)
  if (key === lastPushed) return
  const run = () => {
    timer = null
    lastPushed = key
    lastPushAt = Date.now()
    pushNow(row).catch(() => {
      lastPushed = '' // retry on next change
    })
  }
  if (timer) window.clearTimeout(timer)
  const wait = Math.max(0, lastPushAt + PUSH_INTERVAL_MS - Date.now())
  timer = window.setTimeout(run, wait)
}

/** Mirror the signed-in player's score to the shared board. Call once at startup. */
export function startCloudSync() {
  if (!cloudEnabled) return
  const push = () => {
    const s = useGameStore.getState()
    if (!s.playerId || !s.nickname) return
    schedulePush({
      id: s.playerId,
      nickname: s.nickname,
      balance: s.balance,
      games: s.stats.gamesPlayed,
      won: s.stats.gamesWon,
      net: s.stats.netProfitLoss,
    })
  }
  useGameStore.subscribe(push)
  push()
}

/** Live top-N. Returns an unsubscribe function. */
export function subscribeTop(
  n: number,
  onRows: (rows: LeaderboardRow[]) => void,
  onError: () => void,
): () => void {
  let unsub: (() => void) | null = null
  let cancelled = false
  init()
    .then(({ fs, db }) => {
      if (cancelled) return
      const q = fs.query(fs.collection(db, COLLECTION), fs.orderBy('balance', 'desc'), fs.limit(n))
      unsub = fs.onSnapshot(
        q,
        (snap) => onRows(snap.docs.map((d) => d.data() as LeaderboardRow)),
        onError,
      )
    })
    .catch(onError)
  return () => {
    cancelled = true
    unsub?.()
  }
}

/** How many players have a strictly higher balance (rank = result + 1). */
export async function countAhead(balance: number): Promise<number> {
  const { fs, db } = await init()
  const q = fs.query(fs.collection(db, COLLECTION), fs.where('balance', '>', balance))
  const snap = await fs.getCountFromServer(q)
  return snap.data().count
}
