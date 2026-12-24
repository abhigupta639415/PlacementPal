// End-to-end test: the real built app, driven in headless Chrome.
//
//   npm run build && npm run test:e2e
//
// Needs Chrome or Chromium. Set CHROME_PATH if it isn't at /usr/bin/google-chrome.
// Set SCREENSHOTS=some/folder to save a screenshot after each major step.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.E2E_PORT) || 5098;
const BASE = `http://localhost:${PORT}`;
const SHOTS = process.env.SCREENSHOTS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!fs.existsSync(path.join(root, 'client/dist/index.html'))) {
  console.error('Build the app first: npm run build');
  process.exit(1);
}

// In-memory store, so the test needs no database.
const server = spawn('node', ['server/src/index.js'], {
  cwd: root,
  env: { ...process.env, PORT: String(PORT), MONGODB_URI: '', JWT_SECRET: 'e2e-test-secret' },
  stdio: 'ignore',
});
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(`${BASE}/api/health`)).ok) break;
  } catch {
    /* not up yet */
  }
  await sleep(100);
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

let passed = 0;
function check(cond, msg) {
  if (!cond) throw new Error(`✗ ${msg}`);
  passed++;
  console.log(`  ✓ ${msg}`);
}
async function person(name) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1100, height: 750 });
  page.on('pageerror', (e) => {
    throw new Error(`${name} hit a page error: ${e.message}`);
  });
  return page;
}
let shotN = 0;
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(path.join(root, 'e2e', SHOTS), { recursive: true });
  await page.screenshot({ path: path.join(root, 'e2e', SHOTS, `${String(++shotN).padStart(2, '0')}-${name}.png`) });
}
function setNativeValue(page, selector, value) {
  return page.evaluate(
    (sel, val) => {
      const el = document.querySelector(sel);
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    },
    selector,
    value,
  );
}
async function clickByText(page, tag, text) {
  const clicked = await page.evaluate(
    (tag, text) => {
      const el = [...document.querySelectorAll(tag)].find((e) => e.textContent.trim().includes(text));
      if (el) {
        el.click();
        return true;
      }
      return false;
    },
    tag,
    text,
  );
  if (!clicked) throw new Error(`Could not find ${tag} containing "${text}"`);
}
async function bodyText(page) {
  return page.evaluate(() => document.body.innerText);
}

try {
  console.log('Priya signs up and builds her pipeline');
  const priya = await person('Priya');
  await priya.goto(`${BASE}/signup`, { waitUntil: 'networkidle0' });
  const fields = await priya.$$('form input');
  await fields[0].type('Priya Sharma');
  await fields[1].type('priya@example.com');
  await fields[2].type('hunter2222');
  await shot(priya, 'signup-filled');
  await Promise.all([priya.waitForNavigation({ waitUntil: 'networkidle0' }), priya.click('form button[type=submit]')]);
  check(priya.url().endsWith('/board'), 'signup redirects to the board');
  await sleep(400); // let the board's own applications/practice fetch resolve
  await shot(priya, 'board-empty');
  check((await bodyText(priya)).includes('No applications yet'), 'empty board shows a nudge to add one');

  await clickByText(priya, 'button', 'Add application');
  await sleep(300);
  const sheetInputs = await priya.$$('form input');
  await sheetInputs[0].type('Google');
  await sheetInputs[1].type('SWE Intern');
  // Offer: CTC
  await priya.evaluate(() => {
    const label = [...document.querySelectorAll('span')].find((s) => s.textContent.trim() === 'CTC (₹/year)');
    const input = label.closest('label').querySelector('input');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, '1800000');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  // One interview event, tomorrow at 10am
  const tomorrow = new Date(Date.now() + 86_400_000);
  const pad = (n) => String(n).padStart(2, '0');
  const dtLocal = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T10:00`;
  await setNativeValue(priya, 'input[type=datetime-local]', dtLocal);
  await priya.evaluate(() => {
    // The icon-only "add event" button sits right after the datetime-local field.
    const dt = document.querySelector('input[type=datetime-local]');
    dt.closest('div').querySelector('button').click();
  });
  await sleep(200);
  await shot(priya, 'sheet-filled');
  check((await bodyText(priya)).includes('Interview'), 'the interview event appears in the sheet before saving');
  await clickByText(priya, 'button', 'Save');
  await sleep(500);
  check((await bodyText(priya)).includes('Google'), 'Google appears on the board after saving');
  await shot(priya, 'board-with-google');

  console.log('Reload keeps the session and the data');
  await priya.reload({ waitUntil: 'networkidle0' });
  check(priya.url().endsWith('/board'), 'still on the board after a reload (session persisted)');
  check((await bodyText(priya)).includes('Google'), 'Google still there after a reload');

  console.log('Upcoming shows the interview');
  await priya.goto(`${BASE}/upcoming`, { waitUntil: 'networkidle0' });
  const upcomingText = await bodyText(priya);
  check(upcomingText.includes('Google'), 'Upcoming lists the Google event');
  check(upcomingText.includes('Interview'), 'Upcoming labels it as an interview');
  await shot(priya, 'upcoming');

  console.log('Compare offers shows the Google offer with the right in-hand figure');
  await priya.goto(`${BASE}/compare`, { waitUntil: 'networkidle0' });
  await sleep(200);
  const compareText = await bodyText(priya);
  check(compareText.includes('Google'), 'Compare pre-fills the Google offer from the board');
  check(/Monthly in-hand/.test(compareText), 'Compare shows a monthly in-hand row');
  await shot(priya, 'compare');

  console.log('DSA practice: log today and see the streak');
  await priya.goto(`${BASE}/practice`, { waitUntil: 'networkidle0' });
  await clickByText(priya, 'button', 'Save today');
  await sleep(400);
  const practiceText = await bodyText(priya);
  check(/1d[\s\S]*Current streak/.test(practiceText), 'current streak reads 1 day after logging today');
  await shot(priya, 'practice');

  console.log('Rohan signs up separately and sees none of Priya\'s data');
  const rohan = await person('Rohan');
  await rohan.goto(`${BASE}/signup`, { waitUntil: 'networkidle0' });
  const rFields = await rohan.$$('form input');
  await rFields[0].type('Rohan Verma');
  await rFields[1].type('rohan@example.com');
  await rFields[2].type('hunter2222');
  await Promise.all([rohan.waitForNavigation({ waitUntil: 'networkidle0' }), rohan.click('form button[type=submit]')]);
  await sleep(400); // let the board's own applications/practice fetch resolve
  const rohanBoard = await bodyText(rohan);
  check(!rohanBoard.includes('Google'), "Rohan's board has none of Priya's companies");
  check(rohanBoard.includes('No applications yet'), "Rohan's board starts empty");
  await shot(rohan, 'rohan-empty-board');

  console.log('Signing out locks the board again');
  await priya.goto(`${BASE}/board`, { waitUntil: 'networkidle0' });
  await clickByText(priya, 'button', 'Sign out');
  await sleep(300);
  check(priya.url().endsWith('/login'), 'signing out returns to the login page');
  await priya.goto(`${BASE}/board`, { waitUntil: 'networkidle0' });
  check(priya.url().endsWith('/login'), 'visiting /board signed out redirects to /login');

  console.log(`\n${passed} checks passed.`);
} finally {
  await browser.close();
  server.kill();
}
