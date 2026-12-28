// Browser test of v20's story: build first, serve on :8080. On a phone held sideways and upright: the title fits the
// screen, the first scene can be tapped through and hands over to the game, time stands still while people talk, a
// finished chapter opens the next scene, a village tale can be answered, and everything on the panel stays on screen.
import { chromium } from 'playwright';

const url = process.env.TW_URL ?? 'http://localhost:8080/index.html';
const browser = await chromium.launch();
const problems = [];
const check = (ok, what) => ok || problems.push(what);
for (const [name, width, height] of [['sideways', 844, 390], ['upright', 390, 844], ['small', 667, 375]]) {
  const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  await page.addInitScript(() => { globalThis.__twDebug = true; });
  await page.goto(url);
  await page.waitForTimeout(2600);
  const inside = async (sel) => {
    const out = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((n) => n.getBoundingClientRect().width).map((n) => { const r = n.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }), sel);
    return out.length > 0 && out.every(Boolean);
  };
  check(await inside('.tw-title-name, .tw-title-menu, .tw-title-menu button'), `${name}: the title runs off the screen`);
  await page.getByRole('button', { name: /Begin expedition/ }).tap();
  await page.waitForSelector('.story-scene');
  const t0 = await page.evaluate(() => globalThis.__tw.w.time);
  let taps = 0;
  while ((await page.locator('button.scene-line').count()) && taps < 30) {
    check(await inside('.scene-panel, .scene-skip'), `${name}: line ${taps + 1} runs off the screen`);
    await page.locator('button.scene-line').tap();
    await page.waitForTimeout(120);
    taps++;
  }
  check(taps >= 5, `${name}: only ${taps} lines in the first scene`);
  check(await inside('.scene-card, .scene-go'), `${name}: the chapter's card runs off the screen`);
  check((await page.evaluate(() => globalThis.__tw.w.time)) === t0, `${name}: time ran during the scene`);
  await page.locator('.scene-go').tap();
  await page.waitForTimeout(500);
  check((await page.locator('.story-scene').count()) === 0, `${name}: the scene did not close`);
  check((await page.evaluate(() => globalThis.__tw.w.story.told)) === 1, `${name}: the scene is not marked as told`);
  await page.waitForTimeout(3200); // (a step of the world is 0.025 of a day, about a second and a half at 1x)
  check((await page.evaluate(() => globalThis.__tw.w.time)) > t0, `${name}: time does not run after the scene`);
  // the next chapter opens with its own scene, and Skip goes to its card
  await page.evaluate(() => { const s = globalThis.__tw.w.story; s.completed.push(0); s.chapter = 1; });
  await page.waitForSelector('.story-scene', { timeout: 6000 }).catch(() => problems.push(`${name}: chapter 2 has no scene`));
  await page.locator('.scene-skip').tap();
  await page.waitForTimeout(200);
  check(await page.locator('.scene-card').count(), `${name}: Skip does not reach the card`);
  await page.locator('.scene-go').tap();
  // a village tale: two answers, and one of them changes the stores
  await page.evaluate(() => {
    const w = globalThis.__tw.w, s = w.story;
    Object.assign(s, { settled: true, chapter: 5, told: 6, levelStarted: w.time - 5, tales: [] });
    w.frontier.pending = undefined;
    w.wallet.food = 300;
  });
  await page.waitForSelector('.story-scene', { timeout: 6000 }).catch(() => problems.push(`${name}: no tale came`));
  await page.locator('.scene-skip').tap();
  await page.waitForTimeout(250);
  check((await page.locator('.scene-choices button').count()) === 2, `${name}: a tale has two answers`);
  check(await inside('.scene-panel, .scene-choices button'), `${name}: the answers run off the screen`);
  await page.locator('.scene-choices button').first().tap();
  await page.waitForTimeout(250);
  check((await page.evaluate(() => globalThis.__tw.w.story.tales?.[0]?.id)) === 'lamp', `${name}: the answer is not kept`);
  await page.locator('button.scene-line').tap();
  await page.waitForTimeout(400);
  check((await page.locator('.story-scene').count()) === 0, `${name}: the tale did not close`);
  await page.close();
}
await browser.close();
console.log(problems.length ? 'browser story: FAILED' : 'browser story: ok', JSON.stringify(problems));
process.exit(problems.length ? 1 : 0);
