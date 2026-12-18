# 🎲 Probability Casino — *Where Mathematics Meets Luck*

A premium, fully-playable educational casino built for a University **National
Mathematics Day** celebration. Players enter a nickname, receive ₹10,000 in
**virtual credits**, and play five probability games — learning the mathematics
(probability, expected value, conditional probability, the house edge, the Law
of Large Numbers) behind every outcome.

No real money. No sign-up. No backend required. Everything runs in the browser.

---

## ✨ What's inside

**Five fully-functional games**, each with its own polished interface, working
gameplay + animations, virtual betting from a shared wallet, correct probability
and payout maths, game history, a *The Mathematics Behind the Game* section, and
a **Simulate** tab that pits theory against experiment:

1. **Monty Hall Challenge** — pick, watch a goat revealed, stay or switch; tracks
   your stay/switch win rates and simulates up to 100,000 games.
2. **European Roulette** — a spinning single-zero wheel, full inside/outside bet
   board, correct payouts, and a 2.70% house edge demonstrated by simulation.
3. **Dice Arena** — two dice, **fair (zero-edge) payouts**, the 2–12 distribution
   visualised live, experimental vs theoretical.
4. **Card Probability** — a 52-card deck drawn *without replacement*; odds and
   payouts update live as the deck depletes (conditional probability in action).
5. **Lucky Reels (Slots)** — three weighted reels with a **fully transparent
   paytable**, exact RTP ≈ 91.8% computed from the symbol weights.

**Supporting features**

- **Probability Lab** — coin-toss & streak experiments, dice, Monty Hall, the
  birthday paradox, Buffon's needle, and π-by-random-points, each running
  100 / 1,000 / 10,000 / 100,000 trials with live convergence charts and
  absolute-error readouts.
- **The Mathematician** — a built-in, offline "AI dealer" that explains your
  results and probability concepts using your real game stats, and sets scored
  probability challenges for bonus credits. It never decides outcomes or moves
  the wallet (except a fixed bonus for a correct challenge) — all game logic is
  deterministic application code.
- **Player wallet, statistics & history**, a **device-local leaderboard**,
  **reset account**, probability facts, house rules, and a responsive layout for
  desktop, tablet and mobile.

> **Mathematical integrity:** outcomes use cryptographically-seeded fair
> randomness (`crypto.getRandomValues`), probabilities are never changed based on
> a player's balance or streak, and theoretical vs experimental results are
> always shown separately. The core maths is unit-checked (see *Verifying the
> maths* below).

---

## 🧰 Tech stack

- **React 18 + TypeScript** (strict)
- **Vite 5** (dev server + build)
- **Tailwind CSS 3** for the premium casino styling
- **Framer Motion** for animations
- **Recharts** for the simulation/convergence charts
- **Zustand** (with `persist`) — wallet, stats, history and leaderboard are saved
  to `localStorage`, so sessions survive page refreshes

No server, no database, no API keys — see `.env.example` (nothing is required).

---

## 🚀 Run it locally

**Prerequisites:** [Node.js](https://nodejs.org) 18 or newer (tested on Node 22)
and npm.

```bash
# 1. install dependencies
npm install

# 2. start the dev server (hot-reload)
npm run dev
#   → open the printed URL, e.g. http://localhost:5173

# 3. build an optimised production bundle
npm run build
#   → output lands in dist/

# 4. preview the production build locally
npm run preview
#   → serves dist/ at http://localhost:4173
```

`npm run typecheck` runs the TypeScript compiler with no emit if you want to
verify types.

---

## 🌐 Deploy it publicly (for the event)

The app is a pure static site — the contents of `dist/` can be hosted anywhere.
The Vite `base` is set to `./` (relative paths), so it also works from a
sub-folder.

**Option A — Netlify / Vercel / Cloudflare Pages (easiest)**

- Connect the repo (or drag-and-drop the `dist/` folder onto
  [app.netlify.com/drop](https://app.netlify.com/drop)).
- Build command: `npm run build` · Publish directory: `dist`.
- You'll get a public HTTPS URL instantly.

**Option B — GitHub Pages**

```bash
npm run build
npx gh-pages -d dist          # or commit dist/ to a gh-pages branch
```

**Option C — any static host / LAN kiosk**

```bash
npm run build
npx serve dist                # or copy dist/ to any web server's root
```

> For a single-laptop stall, `npm run preview` on the venue Wi-Fi is enough —
> other devices on the same network can reach it at `http://<laptop-ip>:4173`.

---

## 📱 Generate a QR code for the deployed app

Once you have the public URL (e.g. `https://probability-casino.netlify.app`):

- **No install:** paste the URL into any QR generator such as
  [qr-code-generator.com](https://www.qr-code-generator.com) or
  [qrcode.tec-it.com](https://qrcode.tec-it.com) and download the PNG/SVG.
- **Command line:**
  ```bash
  npx qrcode "https://your-deployed-url" -o probability-casino-qr.png
  ```
- **Node/script:** `npm i qrcode` then `qrcode.toFile(...)`.

Print the QR on the event poster. Visitors scan → enter a nickname → get ₹10,000
virtual credits → play. (Each device keeps its own wallet and leaderboard.)

---

## 🗂️ Project structure

```
probability-casino/
├─ index.html                 # app shell + Google Fonts
├─ src/
│  ├─ main.tsx                # React entry
│  ├─ App.tsx                 # view routing (no router dep — simple + robust)
│  ├─ index.css               # Tailwind + casino design system
│  ├─ store/useGameStore.ts   # wallet, stats, history, leaderboard (persisted)
│  ├─ lib/
│  │  ├─ rng.ts               # crypto-seeded fair randomness
│  │  ├─ probability.ts       # shared maths (combinatorics, birthday, cards)
│  │  ├─ format.ts            # ₹ credit formatting
│  │  ├─ types.ts             # shared types
│  │  └─ nav.ts               # view type
│  ├─ data/games.ts           # game catalogue + probability facts
│  └─ components/
│     ├─ Welcome.tsx          # nickname / start screen
│     ├─ layout/              # Header, PageHeader
│     ├─ dashboard/           # Lobby, StatsPage, LeaderboardPage, RulesPage
│     ├─ shared/              # BetControl, MathPanel, Charts, GameLayout
│     ├─ games/
│     │  ├─ montyhall/  roulette/  dice/  cards/  slots/
│     ├─ lab/                 # Probability Lab + experiments.ts
│     └─ dealer/              # The Mathematician + engine.ts
└─ .env.example               # documents (optional) config — none required
```

---

## 🔧 Optional configuration

Copy `.env.example` to `.env` to tweak (both optional):

| Variable                 | Default | Meaning                         |
| ------------------------ | ------- | ------------------------------- |
| `VITE_STARTING_BALANCE`  | `10000` | Starting virtual credit balance |
| `VITE_CURRENCY_LABEL`    | `credits` | Label for the virtual currency |

---

## 🧮 Verifying the maths

The payout, probability and expected-value formulas are the heart of the
project, so they're written as pure, testable functions in
`src/lib/probability.ts` and each game's `logic.ts`. Key invariants that hold:

- Two dice: 36 combinations, P(7) = 6/36, fair payouts → EV ≈ 0.
- European roulette: every bet type has EV = −1/37 ≈ **−2.70%** (the single zero).
- Slots: RTP computed directly from symbol weights = **91.82%** (house edge 8.18%).
- Birthday paradox: P(shared | 23 people) ≈ **50.7%**.
- Monty Hall: switching wins **2/3**, staying **1/3**.

---

## 📜 License / usage

Built as an educational project for a National Mathematics Day event. Uses only
virtual credits — there is no real-money gambling anywhere in the application.
Enjoy, and may the Law of Large Numbers be ever in your favour. 🎓

---

## 🏫 SESTECH edition — stalls, new games & free live leaderboard

- **Light theme** in the SESTECH colours (white · navy · maroon); change colours in
  `tailwind.config.js` only. The SESTECH logo is `public/logo.jpeg`.
- **7 stalls / games:** Monty Hall (1), Roulette (2), Dice (3), Cards (4), Slots (5),
  **Plinko** (6, binomial / Galton board) and **Mini Lottery** (7, hypergeometric).
  Print one QR per stall that opens a game directly: `https://<your-site>/?game=plinko`
  (ids: `montyhall roulette dice cards slots plinko lottery`).
- **Shared live leaderboard — 100% free.** Uses Firebase Firestore on the free *Spark*
  plan (no credit card). Without keys the app still works with a device-local board.

### Turn on the live leaderboard (≈5 minutes)
1. <https://console.firebase.google.com> → *Add project* (turn Google Analytics off).
2. *Build → Firestore Database → Create database* (production mode, any region).
3. *Rules* tab → paste the contents of `firestore.rules` → *Publish*.
4. *Project settings → Your apps → Web (`</>`)* → register app → copy the config values.
5. Copy `.env.example` to `.env`, fill the four `VITE_FIREBASE_*` values, then
   `npm run build`. (On Netlify/Vercel add the same four variables in the site settings.)

**Staying inside the free quota** (50k reads / 20k writes per day): each player is one
small document, written at most once per 20 s; the board only listens to the top 10, only
while the leaderboard is open. Free hosting: Netlify, Vercel, Cloudflare Pages or Firebase Hosting.
