import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const origin = process.argv[2];
assert.ok(origin, 'Usage: node frontend/scripts/check-ga4-browser.mjs http://127.0.0.1:PORT [enabled|disabled]');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname), 'Use an isolated local stack');
const expected = process.argv[3] || 'enabled';
const measurement = 'G-ACQ006TEST';
const testId = 'PRIVATE-4df6e-TEST';
const browserOptions = { executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ['--no-sandbox'] };

async function run() {
  const browser = await chromium.launch(browserOptions);
  async function scenario({ blocked = false, session, legacy = false } = {}) {
    const context = await browser.newContext({ locale: 'en-US' });
    const events = [];
    let loads = 0;
    await context.route(/https:\/\/(?:www\.googletagmanager\.com|[a-z.]*google-analytics\.com)\//, async route => {
      if (route.request().url().includes('/gtag/js')) {
        loads++;
        if (blocked) return route.abort();
        return route.fulfill({ contentType: 'application/javascript', body: `
          window.dataLayer ||= [];
          const push = window.dataLayer.push.bind(window.dataLayer);
          window.dataLayer.push = function(entry) {
            if (entry[0] === 'event' && !window['ga-disable-${measurement}']) {
              fetch('https://www.google-analytics.com/mock', {
                method: 'POST', keepalive: true, mode: 'no-cors',
                body: JSON.stringify({ name: entry[1], ...entry[2] }),
              }).catch(() => {});
            }
            return push(entry);
          };
        ` });
      }
      events.push(JSON.parse(route.request().postData()));
      await route.fulfill({ status: 204 });
    });
    if (session) {
      await context.route('**/api/auth/me', route => route.fulfill({json:{ user: session, profile: {} }}));
      await context.route('**/api/player**', route => route.fulfill({json:{ character: {id: 42, stats: {}} }}));
    }
    if (legacy) await context.addInitScript(() => localStorage.setItem('kage-audience-v1-choice', 'refused'));
    const page = await context.newPage();
    return { context, page, events, loads: () => loads };
  }
  const s = await scenario();
  if (expected === 'disabled') {
    await s.context.addInitScript(() => localStorage.setItem('kage-ga4-v1-choice', 'accepted'));
  }
  await s.page.goto(origin + '/en/?utm_source=youtube&utm_medium=organic-video&utm_campaign=ninja-cards&token=' + testId,
    { referer: 'https://example.org/sensitive?email=' + testId });
  if (expected === 'disabled') {
    assert.equal(await s.page.getByRole('button', { name: 'Accept', exact: true }).count(), 0);
    await s.page.waitForTimeout(400);
    assert.equal(s.loads(), 0);
    await browser.close();
    console.log('PASS no measurement ID');
    return;
  }
  await s.page.getByRole('button', { name: 'Accept', exact: true }).waitFor();
  assert.equal(s.loads(), 0);
  const html = await (await fetch(origin + '/en/')).text();
  assert.doesNotMatch(html, /googletagmanager\.com|google-analytics\.com/);
  await s.page.getByRole('button', { name: 'Decline', exact: true }).click();
  assert.equal(s.loads(), 0);
  await s.page.getByRole('link', { name: 'Privacy preferences' }).click();
  await s.page.getByRole('button', { name: 'Accept', exact: true }).click();
  await s.page.waitForFunction(() => window.dataLayer?.some(e => e[0] === 'event'));
  const config = await s.page.evaluate(() => window.dataLayer.map(e => Array.from(e)));
  assert.equal(config.find(e => e[0] === 'config')[2].send_page_view, false);
  for (const [, event, consent] of config.filter(e => e[0] === 'consent')) {
    assert.equal(consent.ad_storage, 'denied');
    assert.equal(consent.ad_user_data, 'denied');
    assert.equal(consent.ad_personalization, 'denied');
    assert.equal(consent.analytics_storage, event === 'default' ? 'denied' : 'granted');
  }
  await s.page.locator('a[href="/en/rules"]').first().click();
  await s.page.waitForURL('**/en/rules');
  await s.page.waitForFunction(() => window.dataLayer?.filter(e => e[0] === 'event').length === 2);
  await s.page.evaluate(() => history.pushState({}, '', '#private-fragment'));
  await s.page.waitForTimeout(180);
  assert.equal(s.events.length, 2);
  assert.equal(s.events[0].page_location, origin + '/en/?utm_source=youtube&utm_medium=organic-video&utm_campaign=ninja-cards');
  assert.equal(s.events[0].page_referrer, 'https://example.org/');
  assert.equal(s.events[1].page_location, origin + '/en/rules');
  assert(!JSON.stringify(s.events).includes(testId));
  const second = await s.context.newPage();
  await second.goto(origin + '/en/');
  await second.waitForFunction(() => window.dataLayer?.some(e => e[0] === 'event'));
  await s.page.evaluate(() => { document.cookie = '_ga=fake; Path=/'; });
  await second.getByRole('link', { name: 'Privacy preferences' }).click();
  await second.getByRole('button', { name: 'Withdraw consent' }).click();
  await s.page.waitForFunction(() => !document.cookie.includes('_ga='));
  await second.waitForFunction(() => !window.dataLayer);
  await s.page.waitForFunction(() => !window.dataLayer);
  const previous = s.events.length;
  await second.locator('a[href="/en/rules"]').first().click();
  await second.waitForURL('**/en/rules');
  await second.waitForTimeout(200);
  assert.equal(s.events.length, previous);
  assert.equal(s.loads(), 2);
  await s.context.close();

  const offline = await scenario();
  await offline.page.goto(origin + '/en/');
  await offline.page.getByRole('button', { name: 'Accept', exact: true }).click();
  await offline.page.waitForFunction(() => window.dataLayer?.some(e => e[0] === 'event'));
  await offline.page.locator('a[href="/en/rules"]').first().click();
  await offline.page.waitForURL('**/en/rules');
  await offline.page.goBack();
  await offline.page.waitForURL('**/en/');
  await offline.context.setOffline(true);
  await offline.page.getByRole('link', { name: 'Privacy preferences' }).click();
  await offline.page.getByRole('button', { name: 'Withdraw consent' }).click();
  assert.equal(await offline.page.evaluate(id => ({
    disabled: window[`ga-disable-${id}`],
    choice: localStorage.getItem('kage-ga4-v1-choice'),
  }), measurement).then(result => result.disabled && result.choice === 'refused'), true);
  await offline.page.waitForTimeout(150);
  const offlineCount = offline.events.length;
  await offline.page.locator('a[href="/en/rules"]').first().click();
  await offline.page.waitForURL('**/en/rules');
  await offline.page.waitForTimeout(150);
  assert.equal(offline.events.length, offlineCount);
  await offline.context.setOffline(false);
  await offline.page.waitForFunction(() => !window.dataLayer);
  await offline.context.close();

  const old = await scenario({ legacy: true });
  await old.page.goto(origin + '/en/');
  assert.equal(await old.page.getByRole('button', { name:'Accept',exact:true }).count(), 0);
  assert.equal(old.loads(), 0);
  await old.context.close();

  for (const user of [{ isAdmin: true, username: 'administrator' }, { username: 'qa-tester' }]) {
    const selected = await scenario({ session: user });
    await selected.context.addInitScript(() => localStorage.setItem('kage-ga4-v1-choice','accepted'));
    await selected.page.goto(origin + '/en/');
    await selected.page.getByRole('link', {name: 'Resume playing'}).first().waitFor();
    assert.equal(selected.loads(), 0);
    await selected.context.close();
  }
  const privatePage = await scenario({ session: { username: 'player' } });
  await privatePage.context.addInitScript(() => localStorage.setItem('kage-ga4-v1-choice','accepted'));
  await privatePage.context.route('**/api/missions/runs/**', route => route.fulfill({json:{}}));
  await privatePage.page.goto(origin + '/missions/run/' + testId + '?email=' + testId + '#' + testId);
  await privatePage.page.waitForFunction(() => window.dataLayer?.some(e => e[0] === 'event'));
  await privatePage.page.waitForTimeout(150);
  assert.equal(privatePage.events[0].page_location, origin + '/missions/run');
  assert(!JSON.stringify(privatePage.events).includes(testId));
  await privatePage.context.close();

  const guest = await scenario();
  await guest.page.goto(origin + '/en/');
  await guest.page.getByRole('button', { name: 'Accept', exact: true }).click();
  await guest.page.waitForFunction(() => window.dataLayer?.some(e => e[0] === 'event'));
  const guestCta = guest.page.getByTestId('landing-guest').first();
  await guest.page.route('**/api/auth/guest', route => route.fulfill({ status: 409, json: { error: 'Test error' } }));
  await guestCta.click();
  await guest.page.waitForFunction(() => window.dataLayer?.some(e => e[1] === 'guest_cta_click'));
  assert(!guest.events.some(e => e.name === 'guest_created'));
  await guest.page.unroute('**/api/auth/guest');
  await guestCta.click();
  await guest.page.waitForURL('**/character-creation');
  await guest.page.waitForFunction(() => window.dataLayer?.some(e => e[1] === 'guest_created'));
  const characterName = 'ACQ Local Fixture ' + Date.now();
  await guest.page.getByTestId('create-name').fill(characterName);
  await guest.page.getByTestId('create-submit').click();
  await guest.page.waitForURL('**/home');
  await guest.page.waitForFunction(() => window.dataLayer?.some(e => e[1] === 'character_created'));
  await guest.page.goto(origin + '/en/');
  await guest.page.getByRole('link', { name: 'Resume playing' }).first().click();
  await guest.page.waitForURL('**/home');
  assert.equal(guest.events.filter(e => e.name === 'guest_created').length, 1);
  assert.equal(guest.events.filter(e => e.name === 'character_created').length, 1);
  const email = `acq006-${Date.now()}@example.test`;
  const password = 'Local-test-password-006';
  await guest.page.getByTestId('profile-menu-button').click();
  await guest.page.getByTestId('profile-convert').click();
  await guest.page.getByTestId('guest-convert-email').fill(email);
  await guest.page.getByTestId('guest-convert-password').fill(password);
  await guest.page.getByTestId('guest-convert-submit').click();
  await guest.page.waitForFunction(() => window.dataLayer?.some(e => e[1] === 'guest_converted'));
  assert(!guest.events.some(e => e.name === 'sign_up'));
  assert(!JSON.stringify(guest.events).includes(email));
  assert(!JSON.stringify(guest.events).includes(characterName));
  await guest.context.close();

  const registration = await scenario();
  await registration.page.goto(origin + '/en/');
  await registration.page.getByRole('button', { name: 'Accept', exact: true }).click();
  await registration.page.waitForFunction(() => window.dataLayer?.some(e => e[0] === 'event'));
  await registration.page.locator('a[data-audience-event="register_cta_click"]').first().click();
  await registration.page.waitForURL('**/register');
  await registration.page.locator('input[type="email"]').fill(`acq006-register-${Date.now()}@example.test`);
  await registration.page.locator('input[type="password"]').fill(password);
  await registration.page.getByTestId('login-submit').click();
  await registration.page.waitForURL('**/character-creation');
  await registration.page.waitForFunction(() => window.dataLayer?.some(e => e[1] === 'sign_up' && e[2].method === 'email'));
  assert(!registration.events.some(e => e.name === 'guest_converted'));
  await registration.context.close();

  const blocked = await scenario({ blocked: true });
  await blocked.page.goto(origin + '/en/');
  await blocked.page.getByRole('button', { name: 'Accept', exact: true }).click();
  await blocked.page.locator('a[href="/register"]').first().click();
  await blocked.page.waitForURL('**/register');
  assert.equal(blocked.events.length, 0);
  await browser.close();
  console.log('PASS Basic consent, decline, cross-tab and offline withdrawal, cookie cleanup, legacy refusal, no tag in HTML, exclusions, SPA, private URLs, UTM, guest failure/success/resume, character creation, conversion and email registration, blocked tag');
}
run().catch(error => { console.error(error); process.exit(1); });
