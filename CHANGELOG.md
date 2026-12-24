# Changelog

## 0.1.0 — initial release

- Pipeline board across seven stages, with rounds/deadlines and `.ics` calendar downloads.
- Upcoming view, grouped by day.
- Offer comparison using a real new-regime (FY 2026-27) tax calculator — slabs, standard deduction,
  Section 87A rebate with marginal relief, cess, PF (with the ₹25,000 wage ceiling), and gratuity.
- DSA practice streaks and a weeks-by-days heatmap.
- Account-scoped data behind a signed session cookie; bcrypt-hashed passwords.
- API tests, a client unit test, and an end-to-end test (two people, headless Chrome) covering signup,
  the pipeline, offer comparison, practice logging, and data isolation between accounts.
