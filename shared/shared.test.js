import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  incomeTax,
  slabTax,
  breakdown,
  parseCtc,
  rupees,
  funnel,
  upcoming,
  streaks,
  heatmap,
  addDays,
  eventIcs,
} from './index.js';

test('new regime tax matches published FY 2026-27 examples', () => {
  // ₹12.75L salary: ₹75k standard deduction → ₹12L taxable → fully rebated
  assert.equal(incomeTax(12_75_000), 0);
  assert.equal(incomeTax(10_00_000), 0);
  // ₹15L salary → ₹14.25L taxable → 20,000 + 40,000 + 33,750 = 93,750 + 4% cess
  assert.equal(slabTax(14_25_000), 93_750);
  assert.equal(incomeTax(15_00_000), 97_500);
  // ₹30L salary → ₹29.25L taxable → 4,57,500 + cess
  assert.equal(incomeTax(30_00_000), 4_75_800);
});

test('marginal relief just above the ₹12 lakh rebate limit', () => {
  // ₹12.5L taxable: slab tax 67,500 but income above 12L is only 50,000 → tax 50,000 + cess
  assert.equal(incomeTax(13_25_000), 52_000);
  // Tax never jumps above the extra income earned
  for (let gross = 12_75_000; gross < 13_50_000; gross += 5_000) {
    const before = incomeTax(gross);
    assert.ok(before <= (gross - 12_75_000) * 1.04 + 1, `no cliff at ${gross}`);
  }
});

test('₹12 LPA fresher offer breaks down to monthly in-hand', () => {
  const b = breakdown({ ctc: 12_00_000, basicPct: 50, pfMode: 'capped' });
  assert.equal(b.basic, 6_00_000);
  assert.equal(b.employeePf, 36_000, 'capped at ₹25,000 × 12% = ₹3,000/month');
  assert.equal(b.gratuity, 28_860);
  assert.equal(b.incomeTax, 0);
  assert.equal(b.monthlyInHand, 91_395);
  assert.equal(b.pfSavedPerYear, 72_000);

  const full = breakdown({ ctc: 12_00_000, basicPct: 50, pfMode: 'full' });
  assert.equal(full.employeePf, 72_000);
  assert.equal(full.monthlyInHand, 85_395, 'more PF means less in hand each month');
});

test('variable pay and joining bonus are taxed at the margin, not monthly', () => {
  const b = breakdown({ ctc: 20_00_000, variable: 2_00_000, joiningBonus: 1_00_000 });
  assert.ok(b.variableInHand < 2_00_000 && b.variableInHand > 1_50_000);
  assert.ok(b.joiningInHand < 1_00_000 && b.joiningInHand > 60_000);
  assert.equal(b.fixed, 18_00_000);
  assert.ok(Math.abs(b.yearOneCash - (b.monthlyInHand * 12 + b.variableInHand + b.joiningInHand)) <= 1);
  assert.equal(b.highIncomeWarning, false);
  assert.equal(breakdown({ ctc: 60_00_000 }).highIncomeWarning, true);
});

test('bad inputs do not produce nonsense', () => {
  const b = breakdown({ ctc: 'abc', variable: -5 });
  assert.equal(b.ctc, 0);
  assert.equal(b.monthlyInHand, 0);
  assert.equal(breakdown({ ctc: 5_00_000, variable: 9_00_000 }).fixed, 0, 'variable capped at CTC');
});

test('parseCtc understands how students write packages', () => {
  assert.equal(parseCtc('12 LPA'), 12_00_000);
  assert.equal(parseCtc('12.5L'), 12_50_000);
  assert.equal(parseCtc('₹15,00,000'), 15_00_000);
  assert.equal(parseCtc('1.2cr'), 1_20_00_000);
  assert.equal(parseCtc('45k'), 45_000);
  assert.ok(Number.isNaN(parseCtc('lots')));
  assert.equal(rupees(1234567), '₹12,34,567');
  assert.equal(rupees(1250000, { short: true }), '₹12.5L');
  assert.equal(rupees(12000000, { short: true }), '₹1.2Cr');
});

test('funnel counts how far applications got, including closed ones', () => {
  const apps = [
    { stage: 'applied' },
    { stage: 'interview' },
    { stage: 'offer' },
    { stage: 'rejected', stageHistory: [{ stage: 'applied' }, { stage: 'oa' }, { stage: 'rejected' }] },
  ];
  assert.deepEqual(funnel(apps), { wishlist: 4, applied: 4, oa: 3, interview: 2, hr: 1, offer: 1 });
});

test('upcoming lists open events in the window, soonest first', () => {
  const now = new Date('2026-12-22T10:00:00Z');
  const apps = [
    { company: 'A', stage: 'oa', events: [{ id: 1, at: '2026-12-24T09:00:00Z' }, { id: 2, at: '2026-12-23T09:00:00Z', done: true }] },
    { company: 'B', stage: 'interview', events: [{ id: 3, at: '2026-12-22T15:00:00Z' }, { id: 4, at: '2027-02-01T09:00:00Z' }] },
    { company: 'C', stage: 'rejected', events: [{ id: 5, at: '2026-12-23T09:00:00Z' }] },
  ];
  assert.deepEqual(
    upcoming(apps, { from: now }).map((e) => e.id),
    [3, 1]
  );
});

test('streaks: today not logged yet does not break the streak', () => {
  const log = (dates) => dates.map((date) => ({ date, count: 2 }));
  const today = '2026-12-22';
  assert.deepEqual(streaks(log(['2026-12-20', '2026-12-21']), today), { current: 2, longest: 2, total: 4, activeDays: 2, doneToday: false });
  assert.equal(streaks(log(['2026-12-20', '2026-12-21', '2026-12-22']), today).current, 3);
  assert.equal(streaks(log(['2026-12-19', '2026-12-20']), today).current, 0, 'missed yesterday');
  assert.equal(streaks(log(['2026-01-01', '2026-01-02', '2026-01-03', '2026-12-22']), today).longest, 3);
  assert.equal(streaks([{ date: today, count: 0 }], today).current, 0, 'zero problems is not a day');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
});

test('heatmap is weeks × 7, Monday first, ending this week', () => {
  const grid = heatmap([{ date: '2026-12-22', count: 4 }], { weeks: 4, today: '2026-12-22' });
  assert.equal(grid.length, 4);
  assert.ok(grid.every((w) => w.length === 7));
  const last = grid.at(-1);
  assert.equal(last[0].date, '2026-12-21', '22 Dec 2026 is a Tuesday, so the week starts Monday 21st');
  assert.equal(last[1].level, 3);
  assert.equal(last[2].future, true);
});

test('calendar invite has a reminder and escapes text', () => {
  const ics = eventIcs({ id: 'x1', title: 'Google; OA, round 1', at: '2026-12-24T04:30:00Z', description: 'Line 1\nLine 2' });
  assert.match(ics, /DTSTART:20261224T043000Z/);
  assert.match(ics, /DTEND:20261224T053000Z/);
  assert.match(ics, /SUMMARY:Google\\; OA\\, round 1/);
  assert.match(ics, /DESCRIPTION:Line 1\\nLine 2/);
  assert.match(ics, /TRIGGER:-PT60M/);
  assert.ok(ics.includes('\r\n'));
});
