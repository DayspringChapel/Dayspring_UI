// Local fixtures only; no broadcast, credentials or production data are changed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.DAYSPRING_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.DAYSPRING_SMOKE_ORIGIN || 'http://localhost:3000';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) throw new Error('Local website only');
const browser = await chromium.launch({ headless: true, executablePath: process.env.DAYSPRING_CHROMIUM });
try {
    for (const width of [390, 1280]) {
        const context = await browser.newContext({ viewport: { width, height: 950 } });
        let custom = 'Sunday celebration at Dayspring', automatic = true;
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            const json = value => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(value) });
            if (url.origin !== origin) return route.abort();
            if (url.pathname === '/api/livestream') return json({ livePageTitle: custom, youTubeAutoDetect: automatic, youTube: { active: true, url: 'https://youtu.be/abcdefghijk', description: 'YouTube service title' } });
            if (url.pathname.endsWith('/video-library/lmnopqrstuv')) return json({ videoId: 'lmnopqrstuv', title: 'Previous service recording', date: '2026-12-20', views: 10 });
            if (url.pathname.startsWith('/api/live-analytics/')) return json({ watching: 1, views: 1 });
            if (url.pathname.startsWith('/api/live-engagement/')) return json(url.pathname.endsWith('/comments') ? { comments: [] } : { counts: {}, mine: [] });
            if (url.pathname.startsWith('/api/')) return json([]);
            return route.continue();
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(origin + '/live', { waitUntil: 'domcontentloaded' });
        await page.getByRole('heading', { name: custom, exact: true }).waitFor();
        custom = 'Updated live heading';
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        await page.getByRole('heading', { name: custom, exact: true }).waitFor();
        await page.goto(origin + '/live?v=lmnopqrstuv', { waitUntil: 'domcontentloaded' });
        await page.getByRole('heading', { name: 'Previous service recording', exact: true }).waitFor();
        await page.getByRole('button', { name: '● Back to live', exact: true }).click();
        await page.getByRole('heading', { name: custom, exact: true }).waitFor();
        custom = '';
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        await page.getByRole('heading', { name: 'YouTube service title', exact: true }).waitFor();
        automatic = false;
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        await page.getByRole('heading', { name: 'Live service | Dayspring Chapel', exact: true }).waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        assert.deepEqual(errors, []);
        await context.close();
    }
    console.log('PASS: mobile/desktop custom live headings, refresh, recorded-title isolation, Back to live, automatic YouTube title and default fallback.');
} finally { await browser.close(); }
