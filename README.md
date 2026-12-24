# PlacementPal 🎟️

[![CI](https://github.com/abhigupta639415/PlacementPal/actions/workflows/ci.yml/badge.svg)](https://github.com/abhigupta639415/PlacementPal/actions/workflows/ci.yml)
![Stack](https://img.shields.io/badge/stack-MERN-101A2E)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Track an entire campus placement season in one place.**

PlacementPal is a tracker for final-year students going through campus placements: every company you're
applying to, which round it's in, what's coming up, how one offer's CTC actually compares to another's
take-home pay, and whether you kept up your DSA practice today.

Built with the **MERN** stack (MongoDB, Express, React, Node.js).

<p align="center">
  <img src="docs/screenshots/board.png" width="600" alt="Pipeline board with companies in Wishlist, Applied, Online test and Interviews columns" />
</p>
<p align="center">
  <img src="docs/screenshots/compare.png" width="290" alt="Offer comparison table showing CTC, PF, tax and monthly in-hand for Zomato" />
  <img src="docs/screenshots/practice.png" width="290" alt="DSA practice streak counters and a weeks-by-days heatmap" />
  <img src="docs/screenshots/upcoming.png" width="290" alt="Upcoming rounds list grouped by day" />
</p>

## Features

- **A pipeline board.** Every application sits in one of seven stages — Wishlist, Applied, Online test,
  Interviews, HR round, Offer, Closed — so you can see your whole season at a glance.
- **Rounds and deadlines**, each with its own date and a one-click **.ics** download to add it to your phone's
  calendar.
- **An upcoming view**, soonest first, grouped by day, so nothing sneaks up on you.
- **Offer comparison**: paste a CTC the way students actually write it — `"12 LPA"`, `"18.5L"`, `"1.2cr"` — and
  see basic pay, PF, gratuity, income tax and **monthly in-hand** side by side with any other offer.
- **A real new-regime tax calculator** (FY 2026-27 slabs, the ₹75,000 standard deduction, the Section 87A rebate
  with marginal relief, 4% cess, and the EPF wage ceiling raised to ₹25,000/month from 17 Sept 2026) — not a
  rough multiplier.
- **A DSA practice streak**, with a current/longest streak, total problems solved, and a GitHub-style heatmap
  so a day you haven't logged yet doesn't break your streak.
- **Your data only.** Every application and practice entry is scoped to your account; signing in as someone
  else shows an empty board, never your data (this is covered by both the API tests and the end-to-end test).

## How the tax calculator works

CTC isn't what reaches your bank account. [`shared/salary.js`](shared/salary.js) breaks an offer down the way
an HR letter actually pays out:

1. **Fixed vs. variable vs. joining bonus** are taxed separately — variable pay and a joining bonus are taxed
   at your *marginal* rate in year one, not as if they arrived every month.
2. **Basic pay** (a percentage of fixed, Labour-Codes-style) decides PF: 12% from you and 12% from your
   employer, capped at ₹25,000/month basic unless you choose "full basic".
3. **Gratuity** (4.81% of basic) and **employer PF** sit inside CTC but never reach your salary account.
4. **Income tax** runs the new-regime slabs, the standard deduction, the ₹60,000 rebate below ₹12L taxable
   income, marginal relief just above it, and 4% cess — then professional tax and your own PF contribution
   come off what's left.
5. Every figure is **rounded once**, and totals (like a year's take-home) are built from those already-rounded
   figures, so the numbers you'd add up by hand match what the app shows.

[`shared/shared.test.js`](shared/shared.test.js) checks this against real published FY 2026-27 examples — a
₹15L salary should land at exactly ₹97,500 tax, and it does.

## Tech stack

| Layer | Choice |
| --- | --- |
| Shared logic | Plain JS — tax maths, pipeline stages, streaks, `.ics` generation — used by both client and server |
| Backend | Node.js, Express 5, MongoDB (Mongoose) or an in-memory store, Zod validation |
| Auth | Signed httpOnly session cookie (JWT), bcrypt password hashing — no third-party auth service |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router |
| Tests | `node:test` + Supertest (API), Vitest (client), Puppeteer + headless Chrome (end-to-end) |

## Running it locally

```bash
npm install
npm run dev:server   # API on :5050 (in-memory store — no database needed)
npm run dev:client   # app on :5174
```

Open http://localhost:5174 and create an account.

To use a real database instead of the in-memory store, copy `server/.env.example` to `server/.env` and set
`MONGODB_URI` to a MongoDB connection string (a free [Atlas](https://www.mongodb.com/atlas) cluster works).

## Testing

```bash
npm test           # shared tax/stage/streak logic, the API, and a client unit test
npm run build      # the app must still build
npm run test:e2e   # two people in headless Chrome: sign up, build a pipeline, compare, never see each other's data
```

## Project structure

```
shared/     Tax maths, pipeline stages, DSA streaks, .ics generation — no dependencies, used by client & server
server/     Express API: auth, applications, practice log, Mongo/in-memory store
client/     React app: board, upcoming, practice, compare
e2e/        End-to-end test against the real built app
```

## Deploying

The included [`render.yaml`](render.yaml) deploys this as one [Render](https://render.com) web service: it
builds the client and runs the API, which serves the built app itself. Add a `MONGODB_URI` environment
variable in the Render dashboard to use a real database — `JWT_SECRET` is generated for you.

## License

MIT — see [LICENSE](LICENSE).
