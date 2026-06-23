import puppeteer from 'puppeteer-core';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:7000';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'], defaultViewport: { width: 1440, height: 950 } });
const page = await browser.newPage();
const clickByText = (sel, text) => page.evaluate((sel, text) => {
  const el = [...document.querySelectorAll(sel)].find((e) => (e.textContent || '').trim().includes(text));
  if (el) { el.click(); return true; } return false;
}, sel, text);

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' });
await page.waitForSelector('input[type="email"]');
await page.type('input[type="email"]', 'admin@sprintiq.com');
await page.type('input[type="password"]', 'Admin@123');
await page.click('button[type="submit"]');
await sleep(2500);
await page.goto(`${BASE}/projects`, { waitUntil: 'networkidle2' });
await sleep(1200);
await page.evaluate(() => { const r = document.querySelector('tbody tr'); if (r) r.click(); });
await sleep(2000);
await clickByText('button', 'Task Board');
await sleep(1500);

// hover first card and open its 3-dot menu
const firstCard = await page.$('h4');
const card = await page.evaluateHandle(() => document.querySelector('div.cursor-pointer.relative.group'));
await page.evaluate(() => {
  const c = document.querySelector('div.relative.group');
  if (c) c.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
});
await sleep(400);
// click the MoreHorizontal (kebab) button inside first card
const opened = await page.evaluate(() => {
  const card = document.querySelector('div.relative.group');
  if (!card) return false;
  const btns = [...card.querySelectorAll('button')];
  // the kebab is the last button in the hover overlay (title 'Actions')
  const kebab = btns.find((b) => b.getAttribute('title') === 'Actions');
  if (kebab) { kebab.click(); return true; }
  return false;
});
await sleep(600);
console.log('kebab opened:', opened);
await page.screenshot({ path: 'card-menu.png' });
await browser.close();
