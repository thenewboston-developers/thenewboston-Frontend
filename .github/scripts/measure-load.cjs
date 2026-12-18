// With playwright-core on NODE_PATH and CHROME_PATH set to Chrome, run e.g.
// RUNS=3 node .github/scripts/measure-load.cjs before/build build
// Use production builds with REACT_APP_API_URL=http://127.0.0.1:8765 and REACT_APP_WS_URL=ws://127.0.0.1:8765.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {createServer} = require('node:http');
const {extname, join} = require('node:path');
const {gzipSync} = require('node:zlib');
const {chromium} = require('playwright-core');

const mime = {
  '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

function fixtures(mobile) {
  const members = Array.from({length: 14}, (_, i) => ({id: i + 1, username: 'Reader' + i, avatar: null}));
  const posts = members.map((owner, i) => {
    const date = new Date(Date.now() - (i + 1) * 60000).toISOString();
    return {
      owner, id: members.length - i, created_date: date, modified_date: date, like_count: 1,
      content: mobile && !i ? 'https://youtu.be/test1234567' : 'Who else is playing in this tournament? I am looking for teammates for the next round.',
      images: !mobile && !i ? [{id: 1, image: '/post.png'}] : [],
      recipient: null, comments: [], comment_count: 0, mentioned_users: [], tip_amounts: [],
    };
  });
  return {
    '/api/frontend-deployments/status': [0, null],
    '/api/posts': [200, {results: posts, count: posts.length, next: null, previous: null}],
    '/api/posts/popular': [50, posts.slice(0, 4)],
    '/api/users/directory': [650, {results: members, count: members.length}],
    '/api/tribes/tournaments': [250, [{
      id: 4, title: 'Worlds Collide', status: 'active', player_count: 35, is_participant: false,
      starts_at: new Date(Date.now() - 86400000), ends_at: new Date(Date.now() + 518400000),
    }]],
  };
}

function serve(build, mobile) {
  const api = fixtures(mobile);
  return createServer((request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname.replace(/^\/undefined\//, '/');
    // No analytics, external APIs, preconnects or live sockets during measurement.
    response.setHeader('Content-Security-Policy', "default-src 'self' data: blob: 'unsafe-inline'; connect-src 'self'; img-src 'self' data: https://i.ytimg.com");
    if (Object.hasOwn(api, path)) {
      const [delay, value] = api[path];
      response.setHeader('Content-Type', 'application/json');
      return setTimeout(() => response.end(JSON.stringify(value)), delay);
    }
    let file = path;
    if (path === '/' || path === '/tribes') file = 'index.html';
    if (path === '/post.png') file = 'logo512.png';
    try {
      let bytes = readFileSync(join(build, file));
      response.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
      if (/\.(css|js|html)$/.test(file)) {
        bytes = gzipSync(bytes);
        response.setHeader('Content-Encoding', 'gzip');
      }
      response.setHeader('Content-Length', bytes.length);
      setTimeout(() => response.end(bytes), path === '/post.png' ? 350 : 0);
    } catch {
      response.writeHead(404).end();
    }
  });
}

function observe() {
  const metrics = window.metrics = {cls: 0, shifts: []};
  const identify = node => node?.closest?.('[data-message], aside, header, footer')?.tagName || node?.tagName;
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      metrics.lcp = Math.round(entry.startTime);
      metrics.element = entry.url?.split('/').pop() || [identify(entry.element), entry.element?.innerText?.slice(0, 32)];
    }
  }).observe({type: 'largest-contentful-paint', buffered: true});
  let start = 0, last = 0, score = 0;
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.hadRecentInput) continue;
      if (!score || entry.startTime - last >= 1000 || entry.startTime - start >= 5000) {
        start = entry.startTime;
        score = 0;
      }
      last = entry.startTime;
      score += entry.value;
      metrics.cls = Math.max(metrics.cls, score);
      const source = entry.sources?.[0];
      metrics.shifts.push([Math.round(last), +entry.value.toFixed(5), identify(source?.node),
        Math.round(source?.currentRect.y - source?.previousRect.y)]);
    }
  }).observe({type: 'layout-shift', buffered: true});
}

async function measure(browser, build, path, mobile) {
  const server = serve(build, mobile);
  const viewport = mobile ? {width: 390, height: 844} : {width: 1440, height: 900};
  const page = await browser.newPage({viewport, isMobile: mobile});
  try {
    await new Promise(resolve => server.listen(8765, '127.0.0.1', resolve));
    page.on('pageerror', error => console.error(error.message));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 100, downloadThroughput: 625000, uploadThroughput: 125000,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: 3});
    await page.route('https://i.ytimg.com/**', async route => {
      await new Promise(resolve => setTimeout(resolve, 350));
      await route.fulfill({path: join(build, 'logo512.png'), contentType: 'image/png'});
    });
    await page.addInitScript(observe);
    await page.goto('http://127.0.0.1:' + server.address().port + path);
    page.setDefaultTimeout(12000);
    if (path === '/') {
      await page.waitForSelector('[data-message="14"]');
      await page.waitForSelector(mobile ? 'button[aria-label*="14 now"]' : '#popular-posts');
      if (mobile) {
        await page.locator('[aria-label="Play YouTube video"] img').evaluate(img => img.decode());
      } else {
        await page.waitForSelector('#online-members + ul a');
        await page.locator('img[src="/post.png"]').evaluate(img => img.decode());
      }
    } else {
      await page.getByRole('heading', {name: 'Worlds Collide'}).waitFor();
      await page.locator('picture img').first().evaluate(img => img.decode());
    }
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(750); // Allow final paints and observer delivery.
    const result = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource');
      const scripts = resources.filter(r => r.name.endsWith('.js'));
      const chain = resources.filter(r => /\.js$|api\/|tribes-hero|post\.png|ytimg|woff2/.test(r.name))
        .map(r => [new URL(r.name).pathname.split('/').pop(), Math.round(r.startTime), Math.round(r.responseEnd)]);
      return {
        fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
        ...window.metrics, cls: +window.metrics.cls.toFixed(5),
        jsBytes: scripts.reduce((sum, r) => sum + r.encodedBodySize, 0), chain,
      };
    });
    assert(result.fcp && result.lcp && result.jsBytes, 'Missing browser timings');
    console.log(JSON.stringify({build, path, width: viewport.width, ...result}));
  } finally {
    await page.close();
    server.close();
  }
}

async function main() {
  const builds = process.argv.slice(2);
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH});
  try {
    for (let i = 0; i < Number(process.env.RUNS || 1); i++) {
      for (const path of ['/', '/tribes']) {
        for (const mobile of [false, true]) {
          for (const build of builds.length ? builds : ['build']) {
            try { await measure(browser, build, path, mobile); } catch (error) {
              console.error(build, path, mobile, error.message);
              process.exitCode = 1;
            }
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
