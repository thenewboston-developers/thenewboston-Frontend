import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const installation = process.env.HEARTHFRONT_PLAYWRIGHT_DIR;
assert(installation, 'Set HEARTHFRONT_PLAYWRIGHT_DIR to the temporary Playwright installation.');
const {chromium} = await import(pathToFileURL(path.join(installation, 'node_modules/playwright/index.mjs')).href);
const origin = process.env.HEARTHFRONT_TEST_ORIGIN || 'http://127.0.0.1:18765';
const artifacts = process.env.HEARTHFRONT_TEST_ARTIFACTS || 'test-results/hearthfront';
const username = process.env.HEARTHFRONT_TEST_USERNAME;
const password = process.env.HEARTHFRONT_TEST_PASSWORD;
assert(username && password, 'Run this test through run.py to create its isolated site user.');
await fs.mkdir(artifacts, {recursive: true});

let browser;
let context;
let page;
const checks = [];
const errors = [];
const resourceErrors = [];
const failedResponses = [];
const blockedExternalRequests = [];
const consoleMessages = [];
const report = {status: 'running', checks, errors, resourceErrors, failedResponses, blockedExternalRequests};

async function check(name, action) {
  await action();
  checks.push(name);
  console.log(`PASS ${name}`);
}

async function screenshot(name) {
  await page.screenshot({path: path.join(artifacts, `${name}.png`), fullPage: true});
}

async function loadedImages() {
  const images = page.locator('#hearthfront-root img');
  await images.evaluateAll(async (elements) => {
    await Promise.all(
      elements
        .filter((image) => image.loading !== 'lazy' || image.complete)
        .map(async (image) => {
          try {
            await image.decode();
          } catch {
            // The assertion below includes the failed source in the artifact report.
          }
        }),
    );
  });
  const broken = await images.evaluateAll((elements) =>
    elements
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.currentSrc || image.src),
  );
  assert.deepEqual(broken, [], `Broken Hearthfront images: ${broken.join(', ')}`);
}

async function gamesStyle() {
  await page.getByRole('heading', {name: 'Great games. Good company.'}).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page.getByRole('heading', {name: 'Great games. Good company.'}).evaluate((element) => {
    const heading = getComputedStyle(element);
    const body = getComputedStyle(document.body);
    return {
      color: heading.color,
      fontFamily: heading.fontFamily,
      fontSize: heading.fontSize,
      fontWeight: heading.fontWeight,
      lineHeight: heading.lineHeight,
      bodyBackground: body.backgroundColor,
      bodyMargin: body.margin,
      bodyOverflow: body.overflow,
    };
  });
}

function apiResponse(method, matches) {
  const pending = page.waitForResponse(
    (response) => response.request().method() === method && matches(new URL(response.url()).pathname),
    {timeout: 30000},
  );
  // Keep the main failure handler available if the initiating click fails first.
  // Awaiting the original promise still propagates a missing response as a failure.
  pending.catch(() => {});
  return pending;
}

async function responseJSON(pending) {
  const response = await pending;
  assert(response.ok(), `${response.request().method()} ${new URL(response.url()).pathname}: ${response.status()}`);
  return response.json();
}

try {
  browser = await chromium.launch({headless: true});
  context = await browser.newContext({viewport: {width: 1440, height: 1000}, reducedMotion: 'reduce'});
  context.setDefaultTimeout(30000);
  await context.exposeBinding('__recordHearthfrontResourceError', (_, resource) => resourceErrors.push(resource));
  await context.addInitScript(() => {
    // Lazy route boundaries can catch stylesheet/script failures before pageerror sees them.
    document.addEventListener(
      'error',
      (event) => {
        const element = event.target;
        if (!(element instanceof HTMLLinkElement || element instanceof HTMLScriptElement)) return;
        const source = element instanceof HTMLLinkElement ? element.href : element.src;
        if (!source) return;
        const url = new URL(source, document.baseURI);
        window
          .__recordHearthfrontResourceError({type: element.localName, url: `${url.origin}${url.pathname}`})
          .catch(() => {});
      },
      true,
    );
  });
  const allowedOrigins = new Set([
    new URL(origin).origin,
    new URL(process.env.HEARTHFRONT_TEST_API_ORIGIN || 'http://127.0.0.1:18766').origin,
  ]);
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (['http:', 'https:'].includes(url.protocol) && !allowedOrigins.has(url.origin)) {
      // The production shell contains analytics tags. Browser fixtures must stay local.
      blockedExternalRequests.push({origin: url.origin, path: url.pathname});
      return route.abort('blockedbyclient');
    }
    return route.continue();
  });
  await context.tracing.start({screenshots: true, snapshots: true, sources: true});
  page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.stack || error.message));
  page.on('console', (message) => consoleMessages.push({type: message.type(), text: message.text()}));
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (
      (url.pathname.startsWith('/api/') && response.status() >= 500) ||
      (url.pathname.startsWith('/static/hearthfront/') && response.status() >= 400)
    ) {
      failedResponses.push({path: url.pathname, status: response.status()});
    }
  });
  const game = page.locator('#hearthfront-root');
  const navigation = game.getByRole('navigation', {name: 'Main navigation'});
  async function navigateGame(label) {
    // The host sidebar can make the compact menu appropriate at desktop viewport widths.
    if (!(await navigation.isVisible())) {
      await game.getByRole('button', {name: 'Toggle navigation', exact: true}).click();
      await navigation.waitFor();
    }
    await navigation.getByRole('button', {name: label, exact: true}).click();
  }

  await check('Games opens the guest Hearthfront route', async () => {
    await page.goto(`${origin}/games`);
    report.initialGamesStyle = await gamesStyle();
    await page.getByRole('link', {name: /^Hearthfront,/}).click();
    await game.waitFor();
    await game.getByRole('link', {name: 'Sign in to thenewboston', exact: true}).waitFor();
    await loadedImages();
    await screenshot('01-desktop-guest');
  });

  await check('Shared site sign-in provisions a playable starter account', async () => {
    await game.getByRole('link', {name: 'Sign in to thenewboston', exact: true}).click();
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[name="password"]').fill(password);
    const login = apiResponse('POST', (url) => url === '/api/login');
    await page.getByRole('button', {name: /^sign in$/i}).click();
    assert((await login).ok(), 'Shared login must succeed.');
    await page.waitForURL('**/hearthfront**');
    await game.getByRole('button', {name: `Your profile: ${username}`, exact: true}).waitFor();
    await game.getByRole('heading', {name: `Welcome to the keep, ${username}.`, exact: true}).waitFor();
    await screenshot('02-desktop-member');
  });

  const destinations = [
    {label: 'Collection', hash: '#collection', heading: 'Your collection.'},
    {label: 'Chapters', hash: '#chapters', heading: 'A world worth collecting.'},
    {label: 'Marketplace', hash: '#market', heading: 'The village market.'},
    {label: 'Workshop', hash: '#crafting', heading: /A small edge\.\s+Made by you\./},
    {label: 'Alliance', hash: '#alliance', heading: 'Find your people.'},
  ];
  for (const destination of destinations) {
    await check(`${destination.label} loads through game navigation`, async () => {
      await navigateGame(destination.label);
      await page.waitForURL((url) => url.hash === destination.hash);
      await game.getByRole('heading', {name: destination.heading, exact: true}).waitFor();
      if (destination.label === 'Collection') {
        await page.waitForFunction(
          () => document.querySelectorAll('#hearthfront-root .collection-entry').length === 24,
        );
      }
      if (destination.label === 'Workshop') {
        await game.getByRole('heading', {name: 'Supplies', exact: true}).waitFor();
      }
      if (destination.label === 'Alliance') {
        await game.getByRole('heading', {name: 'Everyone has a say.', exact: true}).waitFor();
      }
      await loadedImages();
      await screenshot(`03-${destination.label.toLowerCase()}`);
    });
  }

  await check('390px navigation is operable without page overflow', async () => {
    await navigateGame('The keep');
    await page.setViewportSize({width: 390, height: 844});
    const toggle = game.getByRole('button', {name: 'Toggle navigation', exact: true});
    await toggle.click();
    await navigation.getByRole('button', {name: 'Collection', exact: true}).click();
    await game.getByRole('heading', {name: 'Your collection.', exact: true}).waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await loadedImages();
    await screenshot('04-mobile-collection');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    assert.equal(await game.evaluate((element) => element.scrollWidth > element.clientWidth + 1), false);
    await toggle.click();
    await navigation.getByRole('button', {name: 'The keep', exact: true}).click();
    await game.getByRole('heading', {name: `Welcome to the keep, ${username}.`, exact: true}).waitFor();
    await screenshot('05-mobile-keep');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    await page.setViewportSize({width: 1440, height: 1000});
  });

  let match;
  await check('Begin campaign creates a real first-stage battle', async () => {
    const started = apiResponse('POST', (url) => /\/api\/hearthfront\/campaign\/[^/]+\/stages\/1\/start$/.test(url));
    await game.getByRole('button', {name: 'Begin campaign', exact: true}).click();
    match = await responseJSON(started);
    assert.equal(match.status, 'active');
    assert.equal(match.round, 1);
    assert.equal(match.stage_number, 1);
    if (match.show_start_notice) {
      await game
        .getByRole('dialog', {name: 'Your battle has started.', exact: true})
        .getByRole('button', {name: 'Close notice', exact: true})
        .click();
    }
    await game.getByRole('button', {name: 'Engage', exact: true}).waitFor();
    report.matchId = match.id;
    await screenshot('06-first-battle');
  });

  await check('The hand separator resizes with the keyboard', async () => {
    const separator = game.getByRole('separator', {name: 'Resize hand height', exact: true});
    await separator.focus();
    await separator.press('Home');
    const minimum = Number(await separator.getAttribute('aria-valuemin'));
    await separator.press('ArrowUp');
    await page.waitForFunction(
      (height) => Number(document.querySelector('.battle-hand-resizer')?.getAttribute('aria-valuenow')) > height,
      minimum,
    );
    await separator.press('Home');
    await page.waitForFunction(
      (height) => Number(document.querySelector('.battle-hand-resizer')?.getAttribute('aria-valuenow')) === height,
      minimum,
    );
  });

  await check('Remaining deck supports Escape, backdrop dismissal, and focus restoration', async () => {
    const deck = game.getByRole('button', {name: /^View your remaining deck:/});
    const dialog = game.getByRole('dialog', {name: 'Your remaining deck', exact: true});
    await deck.click();
    await dialog.waitFor();
    await loadedImages();
    await screenshot('07-remaining-deck');
    await page.keyboard.press('Escape');
    await dialog.waitFor({state: 'hidden'});
    assert.equal(await deck.evaluate((element) => document.activeElement === element), true);
    await deck.click();
    await dialog.waitFor();
    const bounds = await dialog.boundingBox();
    assert(bounds && (bounds.x > 4 || bounds.y > 4), 'Desktop dialog should expose its backdrop.');
    await page.mouse.click(4, 4);
    await dialog.waitFor({state: 'hidden'});
    assert.equal(await deck.evaluate((element) => document.activeElement === element), true);
  });

  await check('Engage submits a legal plan and resolves the next round', async () => {
    await page.setViewportSize({width: 390, height: 844});
    await game.getByRole('button', {name: 'Engage', exact: true}).waitFor();
    await screenshot('08-mobile-battle-planning');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    const submitted = apiResponse('POST', (url) => url === `/api/hearthfront/matches/${match.id}/plan`);
    await game.getByRole('button', {name: 'Engage', exact: true}).click();
    const next = await responseJSON(submitted);
    assert.equal(next.id, match.id);
    assert.equal(next.status, 'active');
    assert.equal(next.round, 2);
    await page.waitForFunction(
      () => /Round\s+2\b/.test(document.querySelector('.battle-round h2')?.textContent || ''),
      undefined,
      {timeout: 60000},
    );
    await game.getByRole('button', {name: 'Engage', exact: true}).waitFor({timeout: 60000});
    await screenshot('08-mobile-second-round');
    await page.setViewportSize({width: 1440, height: 1000});
  });

  await check('Games resumes the same unfinished battle', async () => {
    await game.getByRole('link', {name: 'Back to games', exact: true}).click();
    await page.getByRole('heading', {name: 'Great games. Good company.'}).waitFor();
    const resume = page.getByRole('link', {name: /^Hearthfront, .*your game$/});
    await resume.waitFor();
    assert.equal(await resume.getAttribute('href'), '/hearthfront#battle');
    const resumed = apiResponse(
      'GET',
      (url) => url === '/api/hearthfront/matches/current' || url === `/api/hearthfront/matches/${match.id}`,
    );
    await resume.click();
    assert.equal((await responseJSON(resumed)).id, match.id);
    await page.waitForURL((url) => url.hash === '#battle');
    await game.getByRole('button', {name: 'Engage', exact: true}).waitFor({timeout: 60000});
    await screenshot('09-resumed-battle');
  });

  await check('Concede finishes the same server-side match', async () => {
    await game.getByRole('button', {name: 'Concede', exact: true}).click();
    const conceded = apiResponse('POST', (url) => url === `/api/hearthfront/matches/${match.id}/concede`);
    await game
      .getByRole('dialog', {name: 'Concede match', exact: true})
      .getByRole('button', {name: 'Concede match', exact: true})
      .click();
    const finished = await responseJSON(conceded);
    assert.equal(finished.id, match.id);
    assert.equal(finished.status, 'finished');
    assert.equal(finished.winner, 'opponent');
    const result = game.locator('dialog.battle-result-dialog');
    await result.getByRole('button', {name: 'Return to the chapter', exact: true}).waitFor();
    await screenshot('10-battle-result');
    await result.getByRole('button', {name: 'Return to the chapter', exact: true}).click();
  });

  await check('Leaving Hearthfront preserves the Games page styles', async () => {
    await game.getByRole('link', {name: 'Back to games', exact: true}).click();
    await game.waitFor({state: 'detached'});
    report.gamesAfterLeaving = await gamesStyle();
    await screenshot('11-games-after-battle');
    // A fresh document gives the same authenticated baseline without the lazy game's CSS.
    await page.reload();
    report.freshGamesStyle = await gamesStyle();
    assert.deepEqual(report.gamesAfterLeaving, report.freshGamesStyle);
  });
  assert.deepEqual(errors, [], 'The browser must not report uncaught application errors.');
  assert.deepEqual(failedResponses, [], 'The real APIs and requested Hearthfront assets must load successfully.');
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  report.failure = error.stack || String(error);
  if (page) {
    report.url = page.url();
    await screenshot('failure').catch(() => {});
    await fs.writeFile(
      path.join(artifacts, 'failure-page.txt'),
      await page
        .locator('body')
        .innerText()
        .catch(() => ''),
    );
  }
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  await fs.writeFile(path.join(artifacts, 'results.json'), `${JSON.stringify(report, null, 2)}\n`);
  await fs.writeFile(path.join(artifacts, 'console.json'), `${JSON.stringify(consoleMessages, null, 2)}\n`);
  if (context) await context.tracing.stop({path: path.join(artifacts, 'trace.zip')}).catch(() => {});
  if (context) await context.close();
  if (browser) await browser.close();
  console.log(`Hearthfront browser smoke: ${report.status}; ${checks.length} checks completed.`);
}
