# Contributing to PlacementPal

Thanks for helping! This guide is short on purpose.

## Run it locally

```bash
npm install
npm run dev:server   # API on :5050 (uses an in-memory store — no database needed)
npm run dev:client   # app on :5174
```

Open http://localhost:5174, sign up, and start adding companies.

## Before you open a pull request

```bash
npm test           # shared tax/stage/streak logic, API, and a client unit test
npm run build      # the app must still build
npm run test:e2e   # two people, headless Chrome: sign up, pipeline, compare, isolation
```

## Where things live

| You want to change… | Look in |
| --- | --- |
| CTC → in-hand tax math | `shared/salary.js` |
| Pipeline stages, funnel, upcoming events | `shared/stages.js` |
| DSA streaks and the heatmap | `shared/practice.js` |
| Calendar (.ics) invites | `shared/ics.js` |
| Auth (signup/login/session cookie) | `server/src/auth.js`, `server/src/routes/auth.js` |
| What the API accepts | `server/src/validation.js` |
| Applications/practice API | `server/src/routes/applications.js`, `server/src/routes/practice.js` |
| Screens | `client/src/pages/` |
| The add/edit application form | `client/src/components/ApplicationSheet.jsx` |

## Rules that keep the app correct

1. **Money is always a whole number of rupees.** `shared/salary.js` rounds once per figure and builds totals
   from those rounded figures, so the numbers a person adds up by hand match what the app shows.
2. **Every application and practice entry is scoped by `userId`** at the store layer, not just the route —
   `store.applications.get(userId, id)` returns `null` for someone else's application rather than throwing,
   so routes can treat "not found" and "not yours" the same way (a 404, not a 403, so you can't probe for ids).
3. **Stage changes append to `stageHistory`** (see `applicationsRouter`'s PATCH handler) — the funnel and any
   future analytics read that trail, so don't overwrite it with a plain field update.
4. New fields on an application or practice entry need a matching Zod schema in `server/src/validation.js`,
   or the server will reject them.

## Writing style for the UI

Plain, friendly English. Buttons say exactly what happens ("Save", "Add application"). Empty states say what
to do next instead of just "No data".

## Commit messages

Short and in the imperative: "Add offer comparison table", "Fix streak off-by-one". Reference the issue if
there is one: "Fixes #12".
