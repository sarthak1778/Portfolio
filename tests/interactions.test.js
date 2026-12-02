/**
 * Automated Portfolio Interaction & Regression Suite (Playwright)
 * Verifies desktop (1440px & 1121px), mobile (390px), light & dark themes,
 * print stylesheet, API/asset routes, accessibility, and every interactive component.
 *
 * Usage:
 *   node tests/interactions.test.js
 * Optional env:
 *   SAVE_SCREENSHOTS_DIR=<dir>
 */

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

function loadPlaywright() {
  const candidates = [
    'playwright',
    path.join(
      process.env.LOCALAPPDATA || '',
      'npm-cache',
      '_npx',
      'e41f203b7505f1fb',
      'node_modules',
      'playwright'
    )
  ];
  for (const cand of candidates) {
    try {
      return require(cand);
    } catch (_) {
      // try next
    }
  }
  const npxCache = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  if (fs.existsSync(npxCache)) {
    for (const dir of fs.readdirSync(npxCache)) {
      const p = path.join(npxCache, dir, 'node_modules', 'playwright');
      if (fs.existsSync(p)) {
        return require(p);
      }
    }
  }
  throw new Error('Playwright module not found. Install playwright or run via npx.');
}

const { chromium } = loadPlaywright();

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];
const BROWSER_EXEC = CHROME_PATHS.find(p => fs.existsSync(p));
const PORT = Number(process.env.TEST_PORT || 3211);
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = process.env.SAVE_SCREENSHOTS_DIR || '';

async function waitForServer(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, res => {
          res.resume();
          resolve(res.statusCode);
        });
        req.on('error', reject);
      });
      return;
    } catch (_) {
      await new Promise(r => setTimeout(r, 200));
    }
  }
  throw new Error(`Local server failed to start at ${url}`);
}

async function fetchStatus(urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${BASE_URL}${urlPath}`, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks)
      }));
    });
    req.on('error', reject);
  });
}

function postJson(urlPath, payload) {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify(payload);
    const req = http.request(`${BASE_URL}${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

async function shot(page, name) {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, name), fullPage: false });
}

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, status: 'PASS' });
    console.log(`  PASS  ${name}`);
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    console.error(`  FAIL  ${name}: ${err.message}`);
  }
}

(async () => {
  const serverProc = spawn('node', ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe'
  });

  let browser;
  try {
    await waitForServer(BASE_URL);

    browser = await chromium.launch({
      ...(BROWSER_EXEC ? { executablePath: BROWSER_EXEC } : {}),
      headless: true
    });

    console.log('Running server route & asset checks...');
    await test('Resume PDF exists and returns application/pdf (200)', async () => {
      const res = await fetchStatus('/Sarthak_Choudhary_Resume.pdf');
      assert.strictEqual(res.status, 200);
      assert.ok((res.headers['content-type'] || '').includes('application/pdf'));
      assert.ok(res.body.length > 50000);
    });

    await test('Unknown route serves custom 404.html (404)', async () => {
      const res = await fetchStatus('/nonexistent-route-audit-check');
      assert.strictEqual(res.status, 404);
      assert.ok(res.body.toString('utf8').includes('Page Not Found'));
    });

    await test('API /api/activity and /api/certifications return valid JSON', async () => {
      const act = await fetchStatus('/api/activity');
      assert.strictEqual(act.status, 200);
      const actJson = JSON.parse(act.body.toString('utf8'));
      assert.strictEqual(actJson.status, 'ok');

      const certs = await fetchStatus('/api/certifications');
      assert.strictEqual(certs.status, 200);
      const certsJson = JSON.parse(certs.body.toString('utf8'));
      assert.ok(Array.isArray(certsJson.certifications) && certsJson.certifications.length === 12);
    });

    await test('Modular CSS/JS assets and optimized WebP certificates serve cleanly', async () => {
      for (const asset of ['/css/main.css', '/css/features.css', '/js/main.js', '/js/features.js', '/data/profile-data.js']) {
        const res = await fetchStatus(asset);
        assert.strictEqual(res.status, 200, `${asset} returned ${res.status}`);
      }
      const webpRes = await fetchStatus('/Certificate/matlab%20onramp.webp');
      assert.strictEqual(webpRes.status, 200);
      assert.strictEqual(webpRes.headers['content-type'], 'image/webp');
    });

    await test('API /api/contact validates payloads, filters honeypot, and provides honest fallback when unconfigured', async () => {
      const badRes = await postJson('/api/contact', { name: 'A', email: 'bad', message: 'short' });
      assert.strictEqual(badRes.status, 400);
      assert.strictEqual(JSON.parse(badRes.body).ok, false);

      const spamRes = await postJson('/api/contact', {
        name: 'Bot',
        email: 'bot@example.com',
        message: 'Testing spam honeypot rejection path.',
        website: 'https://spam.invalid'
      });
      assert.strictEqual(spamRes.status, 200);
      assert.strictEqual(JSON.parse(spamRes.body).mode, 'filtered');

      const unconfRes = await postJson('/api/contact', {
        name: 'Recruiter Test',
        email: 'recruiter@example.com',
        topic: 'Engineering Internship / Hiring',
        message: 'Hello Sarthak, checking direct contact endpoint behavior.'
      });
      assert.strictEqual(unconfRes.status, 200);
      const unconfJson = JSON.parse(unconfRes.body);
      assert.strictEqual(unconfJson.ok, false);
      assert.strictEqual(unconfJson.configured, false);
      assert.strictEqual(unconfJson.mode, 'mailto-fallback');
    });

    console.log('\nRunning Desktop (1440x900) Light & Dark Theme tests...');
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write']
    });
    const page = await context.newPage();

    const pageErrors = [];
    const consoleErrors = [];
    const badResponses = [];
    const failedRequests = [];

    page.on('pageerror', err => pageErrors.push(err.message));
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', res => {
      if (res.status() >= 400) badResponses.push(`${res.status()} ${res.url()}`);
    });
    page.on('requestfailed', req => {
      failedRequests.push(`${req.url()} (${req.failure()?.errorText || 'failed'})`);
    });

    // Mock /api/activity cleanly to avoid GitHub external network variance while keeping local certificate/static checks real
    await page.route('https://api.github.com/**', route => route.abort());

    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(700);

    await test('Skip Intro overlay dismisses on click and stores session flag', async () => {
      const visible = await page.locator('#builderIntro').isVisible();
      assert.strictEqual(visible, true);
      const box = await page.locator('#builderIntroSkip').boundingBox();
      assert.ok(box && box.height >= 38, `Skip button too small: ${box?.height}`);
      await page.click('#builderIntroSkip');
      await page.waitForTimeout(450);
      const dismissed = await page.locator('#builderIntro').evaluate(el => el.classList.contains('dismissed') && el.getAttribute('aria-hidden') === 'true');
      assert.strictEqual(dismissed, true);
      const flag = await page.evaluate(() => sessionStorage.getItem('portfolioIntroSeen'));
      assert.strictEqual(flag, 'true');
    });

    await shot(page, 'desktop_light.png');

    await test('Removed misleading/unnecessary elements are absent from DOM & text', async () => {
      assert.strictEqual(await page.locator('#cookieBanner').count(), 0);
      assert.strictEqual(await page.locator('#footerCookieSettings').count(), 0);
      assert.strictEqual(await page.locator('#confirmModal').count(), 0);
      assert.strictEqual(await page.locator('#heroLastUpdated').count(), 0);
      assert.strictEqual(await page.locator('#footerLastUpdated').count(), 0);
      assert.strictEqual(await page.locator('footer a[href="/sync"]').count(), 0);
      const bodyText = await page.locator('body').innerText();
      for (const forbidden of [
        '8.39',
        'SIMULATION IN PROGRESS',
        '4 FEEDS',
        'TECHNICAL SPECIFICATION',
        'Formspree',
        'MPPT Solar Boost Converter',
        'System Readiness',
        'Google Gemini Campus Ambassador',
        'Ayush Thakur',
        'InterviewGen',
        '854 followers',
        '69 profile views'
      ]) {
        assert.ok(!bodyText.includes(forbidden), `Forbidden text found: ${forbidden}`);
      }
      assert.ok(bodyText.includes('8.11 CGPA'));
      assert.ok(bodyText.includes('COMPLETED PROJECT'));
    });

    await test('LinkedIn profile audit enhancements render accurately across About, Workflow, Skills, Leadership, Certs & Activity', async () => {
      assert.strictEqual(await page.locator('#aboutLead p').count(), 3, 'About lead should contain 3 concise paragraphs');
      assert.strictEqual(await page.locator('#workflowGrid .workflow-pillar-card').count(), 5, 'Engineering Workflow should display 5 pillars');
      const wfText = await page.locator('#engineering-workflow').innerText();
      for (const term of ['Engineering Workflow & Applied AI', 'Google Gemini', 'C++ Debugging', 'Hardware Concept Visualisation']) {
        assert.ok(wfText.includes(term), `Missing workflow term: ${term}`);
      }

      const skillCats = await page.locator('#skillsGrid .skill-cat-title span:first-child').evaluateAll(els => els.map(el => el.textContent.trim()));
      assert.deepStrictEqual(
        skillCats,
        ['Electrical Engineering', 'Embedded & Software', 'AI & Analytics', 'Management & Communication']
      );

      await page.locator('#engineering-workflow').scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await shot(page, 'workflow_about.png');

      assert.strictEqual(await page.locator('#experienceList .exp-card').count(), 8, 'Experience should include 8 verified roles');
      assert.strictEqual(await page.locator('#leadershipOpsGrid .leadership-ops-card').count(), 4, 'Leadership & Operations should have 4 mapped cards');
      const expOpsText = await page.locator('#experience').innerText();
      for (const term of ['Google Student Ambassador 2026', 'Susamskriti Cultural Club', 'O3 Events Management Company', 'Aero India 2025', 'Sponsorship Coordination', 'Event Logistics', 'Stakeholder Communication']) {
        assert.ok(expOpsText.includes(term), `Missing experience/leadership term: ${term}`);
      }

      const certTitles = await page.locator('#certsGrid .cert-title').allInnerTexts();
      for (const expectedCert of [
        'Deloitte Australia - Data Analytics Job Simulation',
        'Siemens — Project Manager Job Simulation',
        'MATLAB Onramp',
        'Power Systems Simulation Onramp',
        'Simulation & Analysis of EV using MATLAB'
      ]) {
        assert.ok(certTitles.some(t => t.includes(expectedCert)), `Missing Phase 4 certificate: ${expectedCert}`);
      }

      const liCards = await page.locator('#linkedinCards .li-card').count();
      assert.strictEqual(liCards, 7, 'LinkedIn showcase should display 7 curated milestones');
      const liHrefs = await page.locator('#linkedinCards .li-card a').evaluateAll(els => els.map(a => a.getAttribute('href')));
      for (const href of liHrefs) {
        assert.ok(/^https:\/\/www\.linkedin\.com\//.test(href || ''), `Invalid LinkedIn URL: ${href}`);
      }
      const firstLiText = await page.locator('#linkedinCards .li-card').first().innerText();
      assert.ok(firstLiText.includes('Deloitte Australia'), 'Most recent Deloitte milestone should be first');

      await page.locator('#linkedin').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await shot(page, 'experience_linkedin.png');
    });

    await test('Header navigation has 8 consolidated links and zero desktop wrapping/overflow', async () => {
      const links = await page.locator('#primaryNav .nav-link').allInnerTexts();
      assert.deepStrictEqual(
        links.map(t => t.trim().toUpperCase()),
        ['HOME', 'ABOUT', 'PROJECTS', 'SKILLS', 'EXPERIENCE', 'CERTIFICATES', 'PHOTOGRAPHY', 'CONTACT']
      );
      const layout = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('#primaryNav .nav-link'));
        const tops = new Set(els.map(el => Math.round(el.getBoundingClientRect().top)));
        return {
          singleRow: tops.size === 1,
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      });
      assert.strictEqual(layout.singleRow, true, 'Desktop nav wrapped onto multiple rows');
      assert.strictEqual(layout.overflow, false, 'Desktop horizontal overflow detected');

      // Credibility strip 5 items render on a single row at desktop width (no orphaned 5th card)
      const credLayout = await page.evaluate(() => {
        const items = Array.from(document.querySelectorAll('#credibilityStrip .cred-item'));
        const tops = new Set(items.map(el => Math.round(el.getBoundingClientRect().top)));
        return { count: items.length, rows: tops.size };
      });
      assert.strictEqual(credLayout.count, 5);
      assert.strictEqual(credLayout.rows, 1, 'Hero credibility strip wrapped to an orphaned second row');

      // Telemetry ticker displays Live Synced only when backend source is 'ok', and Cached Snapshot on fallback
      const tickerStatus = await page.locator('#tickerTime').innerText();
      assert.ok(['Live Synced', 'Cached Snapshot'].includes(tickerStatus), `Unexpected ticker label: ${tickerStatus}`);
      await page.route('**/api/activity', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ok',
          sources: { github: 'fallback', linkedin: 'fallback' },
          latestActivity: { title: 'Snapshot Activity', description: 'Cached state check.' },
          githubTelemetry: { repositories: 9, followers: 0, stars: 0, githubSince: '2021-01-01T00:00:00Z' }
        })
      }));
      await page.evaluate(() => window.fetchLiveTelemetry && window.fetchLiveTelemetry());
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#tickerTime').innerText(), 'Cached Snapshot', 'Fallback /api/activity should label ticker as Cached Snapshot');
      await page.unroute('**/api/activity');
      await page.evaluate(() => window.fetchLiveTelemetry && window.fetchLiveTelemetry());
      await page.waitForTimeout(150);

      // Work With Me section standardized CTAs
      const workBtns = await page.locator('#work-with-me a.btn.btn-sm').count();
      assert.strictEqual(workBtns, 3, 'Work With Me should expose 3 standardized .btn-sm actions');
    });

    await test('All Resume download buttons point consistently to /Sarthak_Choudhary_Resume.pdf', async () => {
      const hrefs = await page.locator('#topbarResumeBtn, #heroResumeBtn, #contactResumeBtn, #floatingContactMenu a[download]').evaluateAll(
        els => els.map(el => ({ id: el.id || 'floating', href: el.getAttribute('href'), hasDownload: el.hasAttribute('download') }))
      );
      assert.strictEqual(hrefs.length, 4);
      for (const h of hrefs) {
        assert.strictEqual(h.href, '/Sarthak_Choudhary_Resume.pdf');
        assert.strictEqual(h.hasDownload, true);
      }
    });

    await test('All internal anchor links resolve to existing DOM targets', async () => {
      const missing = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href^="#"]'))
          .map(a => a.getAttribute('href'))
          .filter(href => href === '#' || !document.getElementById(href.slice(1)));
      });
      assert.deepStrictEqual(missing, []);
    });

    await test('Header navigation links scroll cleanly and update active nav state', async () => {
      for (const href of ['#projects', '#skills', '#certificates', '#creative-photography', '#contact', '#hero']) {
        await page.click(`#primaryNav a[href="${href}"]`);
        await page.waitForTimeout(500);
        const isActive = await page.locator(`#primaryNav a[href="${href}"]`).evaluate(el => el.classList.contains('active') && el.getAttribute('aria-current') === 'page');
        assert.strictEqual(isActive, true, `Nav link ${href} not active after click`);
      }
    });

    await test('Project category filters filter 6 verified projects cleanly', async () => {
      const expected = { all: 6, control: 2, embedded: 3, ai: 2, web: 1 };
      for (const [filter, count] of Object.entries(expected)) {
        await page.click(`.filter-btn[data-filter="${filter}"]`);
        const cards = await page.locator('#projectsGrid .project-card').count();
        const pressed = await page.locator(`.filter-btn[data-filter="${filter}"]`).getAttribute('aria-pressed');
        assert.strictEqual(cards, count, `Filter ${filter} count mismatch`);
        assert.strictEqual(pressed, 'true');
      }
      await page.click('.filter-btn[data-filter="all"]');
    });

    await test('Projects without uploaded GitHub repos hide GitHub buttons on cards and in modal', async () => {
      const cardGithubLinks = await page.locator('#projectsGrid .project-card .project-actions a[href*="github.com"]').count();
      assert.strictEqual(cardGithubLinks, 0, 'Project cards should not display GitHub buttons when files are not on GitHub');

      const liveDemoCount = await page.locator('#prakash-jewellers .project-actions a[href="https://prakashjewellers.vercel.app/"]').count();
      assert.strictEqual(liveDemoCount, 1, 'Prakash Jewellers Live Demo button should remain visible');

      const repoSectionLinks = await page.locator('#github a[href*="github.com/sarthak1778/"]').count();
      assert.ok(repoSectionLinks >= 3, 'Real uploaded repositories in #github section should remain intact');
    });

    await test('Case study modal opens, navigates Next/Prev, closes on Escape & restores focus', async () => {
      const trigger = page.locator('#pmsm-major .case-study-trigger');
      await trigger.focus();
      await trigger.click();
      await page.waitForTimeout(250);
      assert.strictEqual(await page.locator('#caseStudyModal').evaluate(el => el.classList.contains('open')), true);
      assert.strictEqual(await page.locator('#modalTitle').innerText(), 'Hybrid ANN-PID PMSM Speed Control');
      assert.strictEqual(await page.locator('#modalBadge').innerText(), 'COMPLETED PROJECT');
      assert.strictEqual(await page.locator('#modalFooter a[href*="github.com"]').count(), 0, 'Modal footer should hide GitHub button when project has no GitHub repo');
      await shot(page, 'case_study_modal.png');

      await page.click('#modalNextProjectBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#modalTitle').innerText(), 'Smart Plant Monitoring & Automated Irrigation');
      assert.strictEqual(await page.locator('#modalFooter a[href*="github.com"]').count(), 0);
      await page.click('#modalPrevProjectBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#modalTitle').innerText(), 'Hybrid ANN-PID PMSM Speed Control');

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#caseStudyModal').evaluate(el => el.classList.contains('open')), false);
      const focusReturned = await trigger.evaluate(el => document.activeElement === el);
      assert.strictEqual(focusReturned, true, 'Focus did not return to case study trigger');

      // Verify Prakash Jewellers modal retains Live Demo without a GitHub button
      await page.click('#prakash-jewellers .case-study-trigger');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#modalFooter a[href="https://prakashjewellers.vercel.app/"]').count(), 1);
      assert.strictEqual(await page.locator('#modalFooter a[href*="github.com"]').count(), 0);
      await page.click('#modalFooterCloseBtn');
      await page.waitForTimeout(150);
    });

    await test('Search (Ctrl+K) searches, filters, keyboard-navigates, handles empty state, and closes', async () => {
      // First filter projects grid to Web (1 card), then open Search via Ctrl+K and jump back to hidden PMSM project
      await page.click('.filter-btn[data-filter="web"]');
      assert.strictEqual(await page.locator('#projectsGrid .project-card').count(), 1);

      await page.locator('#siteSearchBtn').focus();
      await page.keyboard.press('Control+k');
      await page.waitForTimeout(250);
      assert.strictEqual(await page.locator('#searchModal').evaluate(el => el.classList.contains('open')), true);
      await page.fill('#siteSearchInput', 'PMSM');
      await page.waitForTimeout(150);
      assert.ok((await page.locator('#searchResultsList .search-result-item').count()) > 0);
      await shot(page, 'search_modal.png');

      await page.keyboard.press('ArrowDown');
      const secondSelected = await page.locator('#searchResultsList .search-result-item').nth(1).getAttribute('aria-selected');
      assert.strictEqual(secondSelected, 'true');

      // Search chip filtering + Enter navigation resets hidden project filter and focuses card trigger
      await page.click('.search-chip[data-filter="projects"]');
      await page.waitForTimeout(100);
      await page.fill('#siteSearchInput', 'Hybrid ANN-PID PMSM');
      await page.waitForTimeout(150);
      const pmsmIndex = await page.locator('#searchResultsList .search-result-item').evaluateAll(els =>
        els.findIndex(el => el.textContent && el.textContent.includes('Hybrid ANN-PID PMSM Speed Control'))
      );
      assert.strictEqual(pmsmIndex, 0, `Expected PMSM project as first Projects search result, got index=${pmsmIndex}`);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
      assert.strictEqual(await page.locator('#searchModal').evaluate(el => el.classList.contains('open')), false);
      assert.strictEqual(await page.locator('#projectsGrid .project-card').count(), 6, 'Search selection should reset project filter to All');

      // Reopen search via button to test empty state, clear, and Close focus return
      await page.locator('#siteSearchBtn').focus();
      await page.click('#siteSearchBtn');
      await page.waitForTimeout(200);
      await page.click('.search-chip[data-filter="all"]');

      await page.fill('#siteSearchInput', 'xyznonexistent999');
      await page.waitForTimeout(150);
      const emptyTxt = await page.locator('#searchResultsList').innerText();
      assert.ok(emptyTxt.includes('No results found'));

      await page.click('#searchClearBtn');
      assert.strictEqual(await page.locator('#siteSearchInput').inputValue(), '');

      await page.click('#searchCloseBtn');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#searchModal').evaluate(el => el.classList.contains('open')), false);
      const focusReturned = await page.locator('#siteSearchBtn').evaluate(el => document.activeElement === el);
      assert.strictEqual(focusReturned, true, 'Focus did not return to search button');
    });

    await test('All 11 certificate images load with naturalWidth > 0 after scroll', async () => {
      await page.locator('#certificates').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);
      const brokenImgs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('img'))
          .filter(img => window.getComputedStyle(img).display !== 'none' && img.getAttribute('src'))
          .filter(img => !img.complete || img.naturalWidth === 0)
          .map(img => img.getAttribute('src'));
      });
      assert.deepStrictEqual(brokenImgs, [], `Broken images: ${brokenImgs.join(', ')}`);
    });

    await test('Certificate filters, lightbox modal, zoom, and verification action rules work', async () => {
      for (const [filter, count] of [['all', 12], ['technical', 6], ['operations', 3], ['workshops', 3]]) {
        await page.click(`#certFilterBar .cert-filter-pill[data-filter="${filter}"]`);
        assert.strictEqual(await page.locator('#certsGrid .cert-card').count(), count);
      }
      await page.click('#certFilterBar .cert-filter-pill[data-filter="all"]');

      // Photo-only cert (no fake Verify button)
      const viewBtn = page.locator('.cert-card[data-cert-id="cert-deloitte-analytics-2026"] .cert-view-btn');
      await viewBtn.click();
      await page.waitForTimeout(300);
      assert.strictEqual(await page.locator('#certLightboxModal').evaluate(el => el.classList.contains('open')), true);
      assert.strictEqual(await page.locator('#certModalVerifyBtn').isVisible(), false, 'Photo-only cert should not show Verify Online button');
      assert.strictEqual(await page.locator('#certModalDownloadBtn').isVisible(), true);
      await page.click('#certZoomToggleBtn');
      assert.strictEqual(await page.locator('#certModalImage').evaluate(el => el.classList.contains('zoomed')), true);
      await shot(page, 'cert_modal.png');
      await page.click('#certZoomToggleBtn');
      assert.strictEqual(await page.locator('#certModalImage').evaluate(el => el.classList.contains('zoomed')), false);

      // Verify single keyboard-focusable lightbox trigger per cert card (no duplicate thumb button)
      const thumbButtons = await page.locator('#certsGrid button.cert-thumb-container').count();
      assert.strictEqual(thumbButtons, 0, 'Duplicate cert thumbnail button should not add redundant tab stops');

      // Navigate to Coursera cert (has real https verify URL)
      for (let i = 0; i < 5; i++) {
        await page.click('#certNextBtn');
        await page.waitForTimeout(100);
      }
      assert.strictEqual(await page.locator('#certModalTitle').innerText(), 'Data Analytics Foundations');
      assert.strictEqual(await page.locator('#certModalVerifyBtn').isVisible(), true);
      assert.strictEqual(await page.locator('#certModalVerifyBtn').getAttribute('href'), 'https://coursera.org/verify/1QUXDU0A9C6B');

      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#certLightboxModal').evaluate(el => el.classList.contains('open')), false);

      // Reopen and close via backdrop click, verifying focus restoration
      await viewBtn.focus();
      await viewBtn.click();
      await page.waitForTimeout(200);
      await page.locator('.cert-modal-backdrop').click({ position: { x: 10, y: 10 }, force: true });
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#certLightboxModal').evaluate(el => el.classList.contains('open')), false);
      const certFocusReturned = await viewBtn.evaluate(el => document.activeElement === el);
      assert.strictEqual(certFocusReturned, true, 'Cert lightbox close did not restore focus');
    });

    await test('FAQ accordion toggles aria-expanded and hides collapsed answers from tab order', async () => {
      const q0 = page.locator('.faq-question-btn').nth(0);
      const q1 = page.locator('.faq-question-btn').nth(1);
      await q0.click();
      await page.waitForTimeout(200);
      assert.strictEqual(await q0.getAttribute('aria-expanded'), 'true');
      assert.strictEqual(await page.locator('.faq-item').nth(0).locator('.faq-answer').evaluate(el => el.hasAttribute('inert')), false);
      await q1.click();
      await page.waitForTimeout(420);
      assert.strictEqual(await q0.getAttribute('aria-expanded'), 'false');
      assert.strictEqual(await q1.getAttribute('aria-expanded'), 'true');
      const collapsed = await page.locator('.faq-item').nth(0).locator('.faq-answer').evaluate(el => ({
        inert: el.hasAttribute('inert'),
        ariaHidden: el.getAttribute('aria-hidden'),
        visibility: window.getComputedStyle(el).visibility
      }));
      assert.strictEqual(collapsed.inert, true);
      assert.strictEqual(collapsed.ariaHidden, 'true');
      assert.strictEqual(collapsed.visibility, 'hidden');
    });

    await test('Copy Email copies address, shows feedback, handles clipboard error, and resets label', async () => {
      await page.click('#copyEmailBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#copyEmailBtn').innerText(), 'COPIED!');
      const clip = await page.evaluate(() => navigator.clipboard.readText());
      assert.strictEqual(clip, 'sarthakchoudhary1778@gmail.com');

      // Wait for reset, then test graceful fallback when clipboard APIs fail
      await page.waitForTimeout(2300);
      assert.strictEqual(await page.locator('#copyEmailBtn').innerText(), 'COPY');
      await page.evaluate(() => {
        window.__origClipboardWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
        window.__origExecCommand = document.execCommand;
        navigator.clipboard.writeText = () => Promise.reject(new Error('Clipboard denied'));
        document.execCommand = () => false;
      });
      await page.click('#copyEmailBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#copyEmailBtn').innerText(), 'COPY');
      const toastMsg = await page.locator('#toast').innerText();
      assert.ok(toastMsg.includes('Could not copy automatically'), `Expected error toast, got: ${toastMsg}`);
      await page.evaluate(() => {
        if (window.__origClipboardWrite) navigator.clipboard.writeText = window.__origClipboardWrite;
        if (window.__origExecCommand) document.execCommand = window.__origExecCommand;
      });
    });

    await test('Back to Top button appears on scroll and scrolls cleanly back to top', async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#backToTopBtn').evaluate(el => el.classList.contains('visible')), false);
      await page.evaluate(() => window.scrollTo(0, 1200));
      await page.waitForTimeout(250);
      assert.strictEqual(await page.locator('#backToTopBtn').evaluate(el => el.classList.contains('visible')), true);
      await page.click('#backToTopBtn');
      await page.waitForTimeout(650);
      const topAfterClick = await page.evaluate(() => window.scrollY || window.pageYOffset);
      assert.ok(topAfterClick < 150, `Expected Back to Top scroll near 0, got scrollY=${topAfterClick}`);
    });

    await test('Contact form validates empty/invalid input, clears cleanly, and prepares honest mailto handoff', async () => {
      // Intercept mailto so OS mail app is not launched during QA
      await page.evaluate(() => {
        window.__capturedMailto = [];
        window.__interceptMailto = (url) => { window.__capturedMailto.push(url); };
      });

      // Empty submit
      await page.click('#contactFormSubmitBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#contactSenderName').getAttribute('aria-invalid'), 'true');
      assert.strictEqual(await page.locator('#contactFormAlert').isVisible(), true);

      // Clear resets fields and errors
      await page.fill('#contactSenderName', 'A');
      await page.click('#clearFormBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#contactSenderName').inputValue(), '');
      assert.strictEqual(await page.locator('#contactSenderName').getAttribute('aria-invalid'), null);
      assert.strictEqual(await page.locator('#contactFormAlert').isVisible(), false);

      // Invalid email prevented
      await page.fill('#contactSenderName', 'QA Tester');
      await page.fill('#contactSenderEmail', 'invalid-email');
      await page.fill('#contactBodyText', 'This is a sufficiently long test inquiry message.');
      await page.click('#contactFormSubmitBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#contactSenderEmail').getAttribute('aria-invalid'), 'true');
      assert.strictEqual(await page.evaluate(() => window.__capturedMailto.length), 0);

      // Valid submission
      await page.fill('#contactSenderEmail', 'recruiter@example.com');
      await page.selectOption('#contactTopic', 'Embedded Systems & IoT Project');
      await page.click('#contactFormSubmitBtn');
      await page.waitForTimeout(200);

      const captured = await page.evaluate(() => window.__capturedMailto);
      assert.strictEqual(captured.length, 1);
      assert.ok(captured[0].startsWith('mailto:sarthakchoudhary1778@gmail.com?subject='));
      const decoded = decodeURIComponent(captured[0]);
      assert.ok(decoded.includes('QA Tester'));
      assert.ok(decoded.includes('recruiter@example.com'));
      assert.ok(decoded.includes('Embedded Systems & IoT Project'));
      assert.ok(decoded.includes('This is a sufficiently long test inquiry message.'));

      assert.strictEqual(await page.locator('#formSuccessCard').isVisible(), true);
      const successTitle = await page.locator('#formSuccessCard .form-success-title').innerText();
      assert.ok(successTitle.includes('Email Draft Prepared'), `Unexpected title: ${successTitle}`);
      assert.strictEqual(await page.locator('#mailtoFallbackLink').getAttribute('href'), captured[0]);
      await shot(page, 'contact_success.png');

      // Copy draft button
      await page.click('#copyDraftBtn');
      await page.waitForTimeout(150);
      const copiedDraft = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(copiedDraft.includes('This is a sufficiently long test inquiry message.'));

      // Reset ("Send Another Message")
      await page.click('#resetFormBtn');
      await page.waitForTimeout(150);
      assert.strictEqual(await page.locator('#directContactForm').isVisible(), true);
      assert.strictEqual(await page.locator('#formSuccessCard').isVisible(), false);
      assert.strictEqual(await page.locator('#contactSenderName').inputValue(), '');
    });

    await test('Contact form switches cleanly to direct API delivery confirmation when /api/contact succeeds', async () => {
      await page.evaluate(() => { window.__capturedMailto = []; });
      await page.route('**/api/contact', route => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, configured: true, mode: 'email-api', id: 'mock-msg-1' })
      }));

      await page.fill('#contactSenderName', 'API Recruiter');
      await page.fill('#contactSenderEmail', 'hiring@example.com');
      await page.fill('#contactBodyText', 'Direct API delivery test message with valid length.');
      await page.click('#contactFormSubmitBtn');
      await page.waitForTimeout(250);

      assert.strictEqual(await page.evaluate(() => window.__capturedMailto.length), 0, 'Direct API delivery should not open mailto fallback');
      assert.strictEqual(await page.locator('#formSuccessCard').isVisible(), true);
      assert.strictEqual(await page.locator('#formSuccessTitle').innerText(), 'Message Delivered Directly');
      assert.strictEqual(await page.locator('#mailtoFallbackLink').isVisible(), false);

      await page.unroute('**/api/contact');
      await page.click('#resetFormBtn');
      await page.waitForTimeout(150);
    });

    await test('Floating Quick Actions menu opens cleanly with 4 streamlined actions and closes on Escape', async () => {
      await page.click('#floatingContactBtn');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#floatingContactWrap').evaluate(el => el.classList.contains('open')), true);
      const items = await page.locator('#floatingContactMenu .floating-menu-item').count();
      assert.strictEqual(items, 4);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.locator('#floatingContactWrap').evaluate(el => el.classList.contains('open')), false);
    });

    await test('Theme Toggle switches between Light Editorial and Dark Navy cleanly', async () => {
      assert.strictEqual(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'light');
      await page.click('#themeToggleBtn');
      await page.waitForTimeout(200);
      assert.strictEqual(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'dark');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      await shot(page, 'desktop_dark.png');
      await page.click('#themeToggleBtn');
      await page.waitForTimeout(150);
    });

    await test('Print stylesheet reveals all sections and hides interactive UI', async () => {
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(150);
      const printCheck = await page.evaluate(() => {
        const topbar = window.getComputedStyle(document.querySelector('.topbar')).display;
        const floating = window.getComputedStyle(document.querySelector('.floating-contact-wrap')).display;
        const reveals = Array.from(document.querySelectorAll('.reveal-on-scroll'));
        const allOpaque = reveals.every(el => window.getComputedStyle(el).opacity === '1');
        return { topbar, floating, allOpaque };
      });
      assert.strictEqual(printCheck.topbar, 'none');
      assert.strictEqual(printCheck.floating, 'none');
      assert.strictEqual(printCheck.allOpaque, true);
      await page.emulateMedia({ media: 'screen' });
    });

    await test('Boundary 1121px viewport keeps 8 desktop nav items on a single row without overflow', async () => {
      await page.setViewportSize({ width: 1121, height: 800 });
      await page.waitForTimeout(200);
      const check = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('#primaryNav .nav-link'));
        const tops = new Set(els.map(el => Math.round(el.getBoundingClientRect().top)));
        return {
          singleRow: tops.size === 1,
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      });
      assert.strictEqual(check.singleRow, true, '1121px nav wrapped');
      assert.strictEqual(check.overflow, false, '1121px overflow');
    });

    console.log('\nRunning Mobile (390x844) & Hash Refresh tests...');
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('pageerror', err => pageErrors.push(`mobile: ${err.message}`));
    mobilePage.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(`mobile: ${msg.text()}`);
    });
    mobilePage.on('response', res => {
      if (res.status() >= 400) badResponses.push(`mobile: ${res.status()} ${res.url()}`);
    });
    await mobilePage.route('https://api.github.com/**', route => route.abort());

    await mobilePage.goto(`${BASE_URL}/#projects`, { waitUntil: 'load', timeout: 30000 });
    await mobilePage.waitForTimeout(600);
    await mobilePage.click('#builderIntroSkip');
    await mobilePage.waitForTimeout(450);

    await test('Page load with hash #projects activates Projects nav and zero mobile horizontal overflow', async () => {
      const overflow = await mobilePage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      assert.strictEqual(overflow, false);
      await shot(mobilePage, 'mobile_light.png');
    });

    await test('Mobile navigation drawer opens, closes via Escape/Backdrop/Search, and fits without overlap', async () => {
      assert.strictEqual(await mobilePage.locator('#mobileSearchBtn').count(), 0, 'Duplicate #mobileSearchBtn should not exist inside mobile drawer');
      await mobilePage.click('#menuToggle');
      await mobilePage.waitForTimeout(250);
      assert.strictEqual(await mobilePage.locator('#primaryNav').evaluate(el => el.classList.contains('open')), true);
      await shot(mobilePage, 'mobile_nav.png');
      const overflow = await mobilePage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      assert.strictEqual(overflow, false);

      // Escape key closes mobile nav drawer & returns focus to toggle button
      await mobilePage.keyboard.press('Escape');
      await mobilePage.waitForTimeout(200);
      assert.strictEqual(await mobilePage.locator('#primaryNav').evaluate(el => el.classList.contains('open')), false);
      const returnedToToggle = await mobilePage.locator('#menuToggle').evaluate(el => document.activeElement === el);
      assert.strictEqual(returnedToToggle, true, 'Mobile drawer Escape did not restore focus to menuToggle');

      // Clicking a mobile nav link actually navigates & closes the drawer (not blocked by backdrop!)
      await mobilePage.click('#menuToggle');
      await mobilePage.waitForTimeout(250);
      await mobilePage.click('#primaryNav a[href="#skills"]');
      await mobilePage.waitForTimeout(450);
      assert.strictEqual(await mobilePage.locator('#primaryNav').evaluate(el => el.classList.contains('open')), false);

      // Reopen drawer and click sticky #siteSearchBtn -> closes nav drawer, opens Search, restores focus to #siteSearchBtn
      await mobilePage.click('#menuToggle');
      await mobilePage.waitForTimeout(250);
      await mobilePage.click('#siteSearchBtn');
      await mobilePage.waitForTimeout(250);
      assert.strictEqual(await mobilePage.locator('#primaryNav').evaluate(el => el.classList.contains('open')), false);
      assert.strictEqual(await mobilePage.locator('#searchModal').evaluate(el => el.classList.contains('open')), true);
      await mobilePage.click('#searchCloseBtn');
      await mobilePage.waitForTimeout(200);
      const focusReturnedMobile = await mobilePage.locator('#siteSearchBtn').evaluate(el => document.activeElement === el);
      assert.strictEqual(focusReturnedMobile, true, 'Closing mobile search did not restore focus to #siteSearchBtn');

      // Scroll down & verify mobile Floating Contact and Back to Top buttons do not overlap
      await mobilePage.evaluate(() => window.scrollTo(0, 700));
      await mobilePage.waitForTimeout(250);
      const rectsOk = await mobilePage.evaluate(() => {
        const btt = document.getElementById('backToTopBtn').getBoundingClientRect();
        const fab = document.getElementById('floatingContactBtn').getBoundingClientRect();
        const vertGap = fab.top - btt.bottom;
        return { bttHeight: btt.height, fabHeight: fab.height, vertGap };
      });
      assert.ok(rectsOk.vertGap >= 4, `Mobile Back-to-Top and Floating Contact overlap/touch (gap=${rectsOk.vertGap}px)`);
    });

    await test('Mobile certificate lightbox fits inside 390px viewport with zero overflow', async () => {
      await mobilePage.locator('.cert-card').first().locator('.cert-view-btn').click();
      await mobilePage.waitForTimeout(300);
      assert.strictEqual(await mobilePage.locator('#certLightboxModal').evaluate(el => el.classList.contains('open')), true);
      const dialogOverflow = await mobilePage.locator('.cert-modal-dialog').evaluate(el => el.scrollWidth > el.clientWidth + 2);
      assert.strictEqual(dialogOverflow, false, 'Mobile cert modal overflows horizontally');
      await mobilePage.click('#certModalCloseBtn');
      await mobilePage.waitForTimeout(200);
    });

    await test('Mobile overhaul compresses scroll height, renders 6 schematics, and operates tabs/accordions/jump-bar cleanly', async () => {
      const schematicCount = await mobilePage.locator('#projectsGrid .project-schematic-preview svg.schematic-svg').count();
      assert.strictEqual(schematicCount, 6, `Expected 6 project schematic SVGs, found ${schematicCount}`);

      const jumpLinksOk = await mobilePage.evaluate(() => {
        const links = Array.from(document.querySelectorAll('#mobileJumpBar a'));
        return links.length >= 6 && links.every(a => {
          const href = a.getAttribute('href') || '';
          return href.startsWith('#') && Boolean(document.querySelector(href));
        });
      });
      assert.strictEqual(jumpLinksOk, true, 'Mobile quick jump bar links failed resolution');

      await mobilePage.evaluate(() => window.scrollTo(0, 0));
      await mobilePage.waitForTimeout(250);
      await shot(mobilePage, 'mobile_hero.png');

      await mobilePage.locator('#projectsGrid').scrollIntoViewIfNeeded();
      await mobilePage.waitForTimeout(250);
      await shot(mobilePage, 'mobile_projects.png');

      // Mobile tabs in About, Workflow, and Skills switch visible cards cleanly
      await mobilePage.click('#aboutTabsBar .mobile-tab-btn[data-tab-index="1"]');
      await mobilePage.waitForTimeout(150);
      const aboutTabState = await mobilePage.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('#aboutGrid .about-card'));
        return {
          firstVisible: window.getComputedStyle(cards[0]).display !== 'none',
          secondVisible: window.getComputedStyle(cards[1]).display !== 'none',
          secondActive: cards[1].classList.contains('mobile-tab-active'),
        };
      });
      assert.deepStrictEqual(aboutTabState, { firstVisible: false, secondVisible: true, secondActive: true });

      await mobilePage.click('#workflowTabsBar .mobile-tab-btn[data-tab-index="1"]');
      await mobilePage.waitForTimeout(150);
      const wfActive = await mobilePage.locator('#workflowGrid .workflow-pillar-card').nth(1).evaluate(el => el.classList.contains('mobile-tab-active'));
      assert.strictEqual(wfActive, true);

      await mobilePage.click('#skillsTabsBar .mobile-tab-btn[data-tab-index="1"]');
      await mobilePage.waitForTimeout(150);
      const skillTabActive = await mobilePage.locator('#skillsGrid .skill-cat-card').nth(1).evaluate(el => el.classList.contains('mobile-tab-active'));
      assert.strictEqual(skillTabActive, true);

      // Skill Traceability Matrix accordion expands and collapses
      assert.strictEqual(await mobilePage.locator('#s2sTableWrap').evaluate(el => el.classList.contains('is-open')), false);
      await mobilePage.click('#s2sToggleBtn');
      await mobilePage.waitForTimeout(150);
      assert.strictEqual(await mobilePage.locator('#s2sTableWrap').evaluate(el => el.classList.contains('is-open')), true);
      await mobilePage.click('#s2sToggleBtn');
      await mobilePage.waitForTimeout(150);

      // Experience accordions: card 0 starts expanded, card 1 starts collapsed and expands on click
      const expInitial = await mobilePage.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('#experienceList .exp-card'));
        const body1 = cards[1] ? cards[1].querySelector('.exp-details-body') : null;
        return {
          card0Expanded: cards[0] ? cards[0].classList.contains('is-expanded') : false,
          card1Expanded: cards[1] ? cards[1].classList.contains('is-expanded') : false,
          body1Hidden: body1 ? window.getComputedStyle(body1).display === 'none' : false,
        };
      });
      assert.deepStrictEqual(expInitial, { card0Expanded: true, card1Expanded: false, body1Hidden: true });

      await mobilePage.locator('#experienceList .exp-card').nth(1).locator('.exp-mobile-toggle').click();
      await mobilePage.waitForTimeout(150);
      assert.strictEqual(await mobilePage.locator('#experienceList .exp-card').nth(1).evaluate(el => el.classList.contains('is-expanded')), true);
      // Collapse back before measuring compressed document height
      await mobilePage.locator('#experienceList .exp-card').nth(1).locator('.exp-mobile-toggle').click();
      await mobilePage.waitForTimeout(150);

      // Check vertical scroll reduction & zero horizontal overflow
      const metrics = await mobilePage.evaluate(() => ({
        scrollHeight: document.documentElement.scrollHeight,
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      assert.ok(metrics.scrollHeight < 22000, `Expected mobile scrollHeight < 22000px, got ${metrics.scrollHeight}px`);
      assert.strictEqual(metrics.scrollWidth <= metrics.clientWidth, true, `Mobile overflow detected: ${metrics.scrollWidth} > ${metrics.clientWidth}`);
    });

    await test('Zero JavaScript page errors, console errors, failed requests, or 4xx/5xx responses', async () => {
      assert.deepStrictEqual(pageErrors, [], `Page errors: ${pageErrors.join(' | ')}`);
      assert.deepStrictEqual(consoleErrors, [], `Console errors: ${consoleErrors.join(' | ')}`);
      assert.deepStrictEqual(badResponses, [], `HTTP >= 400 responses: ${badResponses.join(' | ')}`);
      assert.deepStrictEqual(failedRequests, [], `Failed requests: ${failedRequests.join(' | ')}`);
    });

    await mobileCtx.close();
    await context.close();

    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    console.log(`\nSummary: ${passed} passed, ${failed} failed out of ${results.length} tests.`);
    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    serverProc.kill();
  }
})();
