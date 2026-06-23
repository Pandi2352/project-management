import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:7000';
const SCREENSHOT_DIR = path.resolve('./screenshots');

// Ensure screenshots directory exists
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  console.log(`Created directory: ${SCREENSHOT_DIR}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1440, height: 900 }
  });

  const page = await browser.newPage();
  
  // Helper to click elements containing specific text
  const clickByText = async (selector, text) => {
    return page.evaluate((sel, txt) => {
      const el = [...document.querySelectorAll(sel)].find(
        (e) => (e.textContent || '').trim().toLowerCase() === txt.trim().toLowerCase()
      );
      if (el) {
        el.click();
        return true;
      }
      return false;
    }, selector, text);
  };

  try {
    // 1. Capture Login Page
    console.log('1. Capturing login page...');
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('input[type="email"]');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login.png') });
    console.log('Login screenshot saved.');

    // 2. Perform Login
    console.log('Logging in...');
    await page.type('input[type="email"]', 'admin@sprintiq.com');
    await page.type('input[type="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await sleep(3000); // wait for dashboard redirect / initial loading

    // 3. Capture Dashboard Page
    console.log('3. Capturing Dashboard...');
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle2' });
    await sleep(2500); // wait for dashboard components and chart animations to finish
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard.png') });
    console.log('Dashboard screenshot saved.');

    // 4. Capture Analytics Page
    console.log('4. Capturing Analytics...');
    await page.goto(`${BASE}/analytics`, { waitUntil: 'networkidle2' });
    await sleep(3000); // wait for apexcharts / charts animation
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analytics.png') });
    console.log('Analytics screenshot saved.');

    // 5. Capture Projects List Page
    console.log('5. Capturing Projects List...');
    await page.goto(`${BASE}/projects`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'projects.png') });
    console.log('Projects list screenshot saved.');

    // Click the first project to enter the project details workspace
    console.log('Navigating to first project details...');
    const hasRow = await page.evaluate(() => {
      const r = document.querySelector('tbody tr');
      if (r) {
        r.click();
        return true;
      }
      return false;
    });
    
    if (hasRow) {
      await sleep(2500); // wait for board view to load (board is default tab)

      // 6. Capture Project Board (Kanban)
      console.log('6. Capturing Kanban Board...');
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'project-board.png') });
      console.log('Kanban Board screenshot saved.');

      // 7. Click & Capture Project Backlog Tab
      console.log('7. Navigating to Backlog tab...');
      const clickedBacklog = await clickByText('button', 'Backlog');
      console.log('Clicked Backlog tab:', clickedBacklog);
      await sleep(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'project-backlog.png') });
      console.log('Project Backlog screenshot saved.');

      // 8. Click & Capture Project Bugs Tab
      console.log('8. Navigating to Bugs tab...');
      const clickedBugs = await clickByText('button', 'Bugs');
      console.log('Clicked Bugs tab:', clickedBugs);
      await sleep(1500);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'project-bugs.png') });
      console.log('Project Bugs screenshot saved.');
    } else {
      console.warn('No projects found to click for detailed tracking views.');
    }

    // 9. Capture Teams Page
    console.log('9. Capturing Teams...');
    await page.goto(`${BASE}/teams`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'teams.png') });
    console.log('Teams screenshot saved.');

    // 10. Capture Users Page
    console.log('10. Capturing Users...');
    await page.goto(`${BASE}/users`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'users.png') });
    console.log('Users screenshot saved.');

    // 11. Capture Roles Page
    console.log('11. Capturing Roles...');
    await page.goto(`${BASE}/roles`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'roles.png') });
    console.log('Roles screenshot saved.');

    // 12. Capture Contacts Page
    console.log('12. Capturing Contacts...');
    await page.goto(`${BASE}/contacts`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'contacts.png') });
    console.log('Contacts screenshot saved.');

    // 13. Capture Kudos Page
    console.log('13. Capturing Kudos...');
    await page.goto(`${BASE}/kudos`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'kudos.png') });
    console.log('Kudos screenshot saved.');

    // 14. Capture Tech Talk Page
    console.log('14. Capturing Tech Talk...');
    await page.goto(`${BASE}/tech-talk`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'tech-talk.png') });
    console.log('Tech Talk screenshot saved.');

    // 15. Capture Profile Page
    console.log('15. Capturing Profile...');
    await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'profile.png') });
    console.log('Profile screenshot saved.');

    // 16. Capture Settings Page
    console.log('16. Capturing Settings...');
    await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle2' });
    await sleep(2000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'settings.png') });
    console.log('Settings screenshot saved.');

  } catch (error) {
    console.error('An error occurred during capture:', error);
  } finally {
    console.log('Closing browser...');
    await browser.close();
    console.log('Done!');
  }
}

main();
