# SkillSwap: Peer Skill Exchange & Time-Credit Platform

**Roll No:** `2601070048`

SkillSwap is a zero-dependency, static front-end web application built with plain HTML, CSS, and vanilla JavaScript. Members exchange 30- or 60-minute peer mentoring sessions using time credits stored in `localStorage`, with strict ledger reconciliation and no sign-in required.

---

## Files & Architecture

| File | Responsibility |
| --- | --- |
| `index.html` | Semantic markup for all 4 views (`Marketplace`, `Wallet`, `My Sessions`, `Mentor Desk`), header controls, and accessible modals. |
| `style.css` | Mobile-first responsive CSS (`360px` to desktop), CSS variables, high contrast, and light/dark theme support. |
| `data.js` | Seed data generator (`SkillSwapData.createSeedData()`) building 5 demo members, 15 offers, and time-relative demo slots/bookings/ledger entries. |
| `store.js` | Single source of truth (`SkillSwapStore`) containing all business rules, validation order, ledger-computed balances, and `localStorage` persistence. |
| `app.js` | UI rendering, DOM event delegation, XSS escaping (`escapeHtml`), CSV export, and toast/modal feedback. Never mutates balances directly. |

---

## Features Completed

- **Header & Demo Switcher:** Always-visible `Roll No: 2601070048` badge, responsive top navigation with mobile hamburger menu, `"Acting as"` switcher across 5 demo members (`Aarav`, `Meera`, `Kabir`, `Sana`, `Rohan`) with live credit balance, `"Reset Demo"` confirmation dialog, and Dark Mode toggle.
- **Marketplace:** 15 seeded offers across 8 categories (`Programming`, `Design`, `Music`, `Languages`, `Maths`, `Photography`, `Fitness`, `Writing`), combined real-time search (title/mentor) + category filter + level filter + sorting (cost low/high, rating high/low), `"Your offer"` & `"Fully Booked"` badges, and an accessible Slot Picker modal.
- **Credit Wallet:** Live balance computed strictly as `startingCredits + sum(ledger amounts)`, reconciliation banner (`Starting 10 + (ledger) = balance`), newest-first transaction ledger table, and CSV export.
- **Booking Validation (`bookSlot` in `store.js`):** Validates in exact order—own offer, slot taken, past slot, max 3 active bookings, overlapping time intervals, and sufficient credits—and generates unique `"BK-..."` IDs.
- **My Sessions:** Learner bookings list with status badges (`Booked`, `Completed`, `Cancelled`), cancellation with confirmation and automatic refund rule (`>= 2h`: 100% refund; `< 2h`: `Math.floor(cost * 0.5)`), and one-time 1–5 star rating for completed sessions.
- **Mentor Desk:** `"Create Skill Offer"` form with inline validation and dynamic `datetime-local` slot rows, `"My Published Offers"` list, and `"Bookings on My Offers"` sorted ascending by start time with `"Mark Completed"` (blocked before start time; credits mentor only upon completion).
- **Optional Enhancements:** `"Recommended for you"` row based on previously booked categories, `"Top Mentors Leaderboard"` ranked by completed sessions & ratings, Wallet CSV export, and persistent Dark Mode toggle.

---

## AI Tools Used

- Built with AI coding assistance (Antigravity) for architecture structuring, vanilla JS state-store implementation, responsive CSS styling, and automated verification script authoring.

---

## Known Issues & Limitations

- Because persistence uses browser `localStorage`, state is local to the browser profile/device and resets if site data is cleared.
- Without a backend server, multi-user concurrency across separate browsers is simulated locally via the `"Acting as"` member switcher.
- All demo slots generated on startup/reset are relative to the user's current local clock (`Date.now()`).

---

## Deploying to GitHub Pages (Step-by-Step)

Because SkillSwap uses plain static files with no build step, it works immediately by opening `index.html` locally or hosting on GitHub Pages, Netlify, or Vercel.

1. **Create a GitHub repository** (e.g., `skillswap-platform`) on [github.com](https://github.com).
2. **Push the project files** (`index.html`, `style.css`, `data.js`, `store.js`, `app.js`, `README.md`) to the `main` branch:
   ```bash
   git init
   git add index.html style.css data.js store.js app.js README.md
   git commit -m "Initial SkillSwap release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/skillswap-platform.git
   git push -u origin main
   ```
3. **Enable GitHub Pages:**
   - Open your repository on GitHub and click **Settings** → **Pages**.
   - Under **Build and deployment → Source**, select **Deploy from a branch**.
   - Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. **Open your live app:**
   - Wait 1–2 minutes for deployment, then visit `https://<your-username>.github.io/skillswap-platform/`.
   - *(Netlify/Vercel alternative: drag-and-drop the project folder into Netlify Drop or import the GitHub repo in Vercel with no build command and output directory `.`.)*

---

## Self-Test Checklist

Click **Reset Demo** before running through these scenarios so timestamps match the fresh seed data:

- [ ] **Successful booking (balance 10 → 7 with a 3-credit session):** Acting as **Aarav** (10 credits), go to **Marketplace**, open **Figma Auto-Layout & Components** (cost 3, by Meera), and book an open slot. Balance updates to `7`, a `BK-...` confirmation toast appears, and Wallet shows `-3`.
- [ ] **Not enough credits:** Switch **Acting as** to **Meera** (starts with `1` credit). Try booking **Technical Writing & System Docs** (cost 5) or **Python Algorithms** (cost 4). Blocked with `"Not enough credits. You need X but have 1."`
- [ ] **Own offer:** Acting as **Aarav**, locate **JavaScript Async & Promises** (by Aarav) in Marketplace. It shows `"Your offer"` badge and booking is disabled (`store.bookSlot` also rejects `"You cannot book your own offer."`).
- [ ] **Taken slot:** Locate **Portrait Lighting Fundamentals** (by Rohan) in Marketplace. All 3 slots are booked, showing `"Fully Booked"` badge and disabled booking (`store.bookSlot` rejects `"This slot is no longer available."`).
- [ ] **4th booking blocked:** Acting as **Aarav**, book 3 non-overlapping open sessions (e.g., `o2` at +48h, `o13` at +15h, `o11` at +19h — or check **Meera** who starts with 3 active `Booked` sessions). Attempting a 4th booking is blocked with `"Booking limit reached: you can have at most 3 active bookings."`
- [ ] **Overlapping time blocked:** After **Reset Demo** as **Aarav**, book **Figma Auto-Layout & Components** (`o2`, 60 min) at the `+24h` slot, then attempt to book **Conversational Spanish Basics** (`o4`, 30 min) at its matching `+24h` slot (or **Linear Algebra Intuition** at `+24h30m`). Blocked with `"You already have a session that overlaps this time."`
- [ ] **Cancel 5h before (full refund):** Switch **Acting as** to **Meera**, go to **My Sessions**, and cancel **Japanese Hiragana Crash Course** (`BK-SEED-102`, starts in ~6 hours, cost 4). Confirm dialog and toast show a full refund of `4` credits, and Meera's Wallet increases by `+4`.
- [ ] **Cancel 1h before (cost 3 → refund 1):** Acting as **Meera** in **My Sessions**, cancel **Music Theory: Scales & Intervals** (`BK-SEED-101`, starts in ~1 hour, cost 3). Confirm dialog and toast show a 50% refund of `1` credit (`Math.floor(3 * 0.5) = 1`), and the slot becomes open again.
- [ ] **Cancel a Completed session blocked:** Acting as **Aarav** in **My Sessions**, verify **Acoustic Guitar Chord Progressions** (`BK-SEED-104`, status `Completed`) has no active Cancel option (`store.cancelBooking('BK-SEED-104', 'm1')` returns `"Completed sessions cannot be cancelled."`).
- [ ] **Mentor completes before start blocked:** Acting as **Aarav**, go to **Mentor Desk → Bookings on My Offers** and click **Mark Completed** on Rohan's future booking (`BK-SEED-106`, starts in ~20 hours). Blocked with `"Cannot complete a session before it starts."`
- [ ] **Mentor completes after start (wallet increases):** On **Aarav's Mentor Desk**, click **Mark Completed** on Meera's session (`BK-SEED-103`, started ~30 minutes ago, cost 2). Status changes to `Completed`, toast confirms `+2 credits earned`, and Aarav's header balance and Wallet increase by `+2`.
- [ ] **Rate twice blocked:** Acting as **Aarav** in **My Sessions**, click a star (e.g., `5★`) on the completed **Acoustic Guitar Chord Progressions** (`BK-SEED-104`). Marketplace average rating updates immediately. Click any star on the same session a second time → blocked with `"You have already rated this session."`
- [ ] **Create offer with no slot rejected:** In **Mentor Desk → Create Skill Offer**, enter a title, click **Remove** on the slot row so 0 slots remain, and submit. Rejected with inline error `"Please add at least one time slot."` (also test empty title & past slot).
- [ ] **Refresh keeps all data:** Perform a booking, cancellation, rating, or new offer creation, then reload the browser page (`F5` / `Cmd+R`). All changes, balances, ledger rows, and the selected `"Acting as"` member persist via `localStorage`.
