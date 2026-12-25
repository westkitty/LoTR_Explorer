import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/homebrew/lib/node_modules/playwright'));
}

const TARGET_HTML = path.resolve('/Users/andrew/lotr/arda_the_world_that_was.html');
const SHOT_DIR = path.resolve('/Users/andrew/lotr/validation/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function ensureTimelineOpen(page) {
  const open = await page.locator('.timeline-tray').count();
  if (open === 0) {
    await page.click('[data-testid="btn-toggle-timeline"]');
    await page.waitForSelector('.timeline-tray');
  }
}

async function openMenuItem(page, testId) {
  const visible = await page.locator(`[data-testid="${testId}"]`).isVisible().catch(() => false);
  if (!visible) {
    await page.click('[data-testid="tab-menu"]');
    await page.waitForSelector(`[data-testid="${testId}"]`);
  }
  await page.click(`[data-testid="${testId}"]`);
}

async function openLayerItem(page, testId) {
  const visible = await page.locator(`[data-testid="${testId}"]`).isVisible().catch(() => false);
  if (!visible) {
    await page.click('[data-testid="tab-layers"]');
    await page.waitForSelector(`[data-testid="${testId}"]`);
  }
  await page.click(`[data-testid="${testId}"]`);
}

async function runQA() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('file://') || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue();
    }
    return route.abort();
  });

  const page = await context.newPage();
  const snap = (name) => page.screenshot({ path: path.join(SHOT_DIR, name), animations: 'disabled', timeout: 60000 });
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  await page.goto(`file://${TARGET_HTML}`, { waitUntil: 'load' });
  await page.waitForSelector('#arda-canvas');
  await page.waitForTimeout(700);

  // Screenshot 1: Ch 0 Music of the Ainur (minimal HUD)
  await snap('01_music_ainur.png');

  // Enter World Observatory -> Valinor / Years of the Trees (resting clean HUD)
  await page.click('[data-testid="btn-enter-observatory"]');
  await page.waitForTimeout(700);
  await snap('02_world_atlas_trees.png');

  // Open Timeline Tray for epoch switching
  await ensureTimelineOpen(page);

  // Beleriand High -> Beleriand Sunken -> Archive -> Restore
  await page.click('[data-epoch-id="beleriand_high"]');
  await page.waitForTimeout(500);
  const belHighActive = await page.evaluate(() => window.__ARDA_QA__.getActiveEntities());

  await page.click('[data-epoch-id="beleriand_sunken"]');
  await page.waitForTimeout(500);
  const belSunkenActive = await page.evaluate(() => window.__ARDA_QA__.getActiveEntities());
  const belSunkenLost = await page.evaluate(() => window.__ARDA_QA__.getLostEntities());

  if (!belHighActive.includes('gondolin') || belSunkenActive.includes('gondolin') || !belSunkenLost.includes('gondolin')) {
    throw new Error('Beleriand catastrophe invariant failed at runtime.');
  }

  await openMenuItem(page, 'btn-archive');
  await page.waitForTimeout(300);
  await snap('03_lost_archive.png');
  await page.keyboard.press('Escape');

  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="beleriand_high"]');
  await page.waitForTimeout(400);
  await page.click('[data-entity-id="gondolin"]');
  await page.waitForSelector('[data-testid="btn-enter-settlement"]');
  await page.click('[data-testid="btn-enter-settlement"]');
  await page.waitForTimeout(600);
  await page.click('[data-testid="btn-sightline-probe"]');
  await page.waitForTimeout(400);
  await snap('04_gondolin_sightline.png');

  // Two Trees Living vs Darkened & White Tree Lineage
  await page.click('[data-testid="btn-exit-settlement"]');
  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="trees_bloom"]');
  await page.waitForTimeout(1000);
  await page.waitForSelector('[data-entity-id="ezellohar"]');
  await page.locator('[data-entity-id="ezellohar"]').evaluate((el) => el.click());
  await page.waitForSelector('[data-testid="btn-enter-settlement"]');
  await page.click('[data-testid="btn-enter-settlement"]');
  await page.waitForTimeout(600);
  await snap('05_two_trees_living.png');

  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="trees_darkened"]');
  await page.waitForTimeout(600);
  await snap('06_two_trees_darkened.png');

  await openMenuItem(page, 'btn-lineage');
  await page.waitForTimeout(400);
  await snap('07_white_tree_lineage.png');
  await page.keyboard.press('Escape');

  // Khazad-dum vs Moria Palimpsest + 0 inhabitants in Moria
  await openLayerItem(page, 'btn-atlas');
  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="numenor_zenith"]');
  await page.waitForTimeout(1000);
  await page.waitForSelector('[data-entity-id="khazad_dum"]');
  await page.locator('[data-entity-id="khazad_dum"]').evaluate((el) => el.click());
  await page.waitForSelector('[data-testid="btn-enter-settlement"]');
  await page.click('[data-testid="btn-enter-settlement"]');
  await page.waitForTimeout(500);
  const khazadInh = await page.evaluate(() => window.__ARDA_QA__.getInhabitantCount());
  await snap('08_khazad_dum.png');

  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="war_of_the_ring"]');
  await page.waitForTimeout(500);
  const moriaInh = await page.evaluate(() => window.__ARDA_QA__.getInhabitantCount());
  if (khazadInh <= 0 || moriaInh !== 0) {
    throw new Error(`Inhabitant invariant failed: Khazad=${khazadInh}, Moria=${moriaInh}`);
  }
  await openLayerItem(page, 'btn-palimpsest-toggle');
  await page.waitForTimeout(400);
  await snap('09_moria_palimpsest.png');

  // Numenor 5-pointed star & Downfall
  await page.click('[data-testid="tab-inspector"]');
  await page.waitForSelector('[data-testid="btn-exit-settlement"]');
  await page.click('[data-testid="btn-exit-settlement"]');
  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="numenor_zenith"]');
  await page.waitForTimeout(900);
  await page.waitForSelector('[data-entity-id="numenor_armenelos"]');
  await page.locator('[data-entity-id="numenor_armenelos"]').evaluate((el) => el.click());
  await page.waitForSelector('[data-testid="btn-enter-settlement"]');
  await page.click('[data-testid="btn-enter-settlement"]');
  await page.waitForTimeout(600);
  await snap('11_numenor_star.png');

  await page.click('[data-testid="btn-exit-settlement"]');
  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="numenor_downfall"]');
  await page.waitForTimeout(400);
  const numDownfallActive = await page.evaluate(() => window.__ARDA_QA__.getActiveEntities());
  if (numDownfallActive.includes('numenor_armenelos')) {
    throw new Error('Numenor should not be active after Downfall.');
  }

  // Living Atlas layers & Cartographic Revelation + Minas Tirith 7 tiers
  await page.click('[data-epoch-id="war_of_the_ring"]');
  await page.waitForTimeout(500);
  await page.click('[data-testid="tab-layers"]');
  await page.waitForSelector('[data-testid="select-revelation"]');
  await page.selectOption('[data-testid="select-revelation"]', 'rev_mindolluin_keel');
  await page.click('[data-testid="tab-layers"]'); // collapse drawer so map is wide open
  await page.waitForTimeout(400);
  await snap('12_living_atlas_layers.png');
  await page.click('text=Reveal Earlier Layer');
  await page.waitForTimeout(600);
  await snap('13_minas_tirith_seven_tiers.png');
  await page.click('[data-testid="btn-exit-settlement"]');

  // Migraine Mode toggle
  await openMenuItem(page, 'btn-migraine');
  await page.waitForTimeout(250);
  const migraineOn = await page.evaluate(() => window.__ARDA_QA__.getState().settings.migraineMode);
  if (!migraineOn) throw new Error('Migraine Mode failed to toggle ON.');
  await page.click('[data-testid="btn-migraine"]');
  await page.keyboard.press('Escape');

  // Rapid epoch switching stress test
  await ensureTimelineOpen(page);
  const epochsToCycle = [
    'lamps_lit', 'lamps_fallen', 'trees_bloom', 'trees_darkened',
    'beleriand_high', 'beleriand_sunken', 'numenor_zenith', 'numenor_downfall',
    'third_age_peace', 'war_of_the_ring', 'fourth_age_havens',
  ];
  for (const ep of epochsToCycle) {
    await page.click(`[data-epoch-id="${ep}"]`);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(400);
  const diagAfterCycle = await page.evaluate(() => window.__ARDA_QA__.getDiagnostics());

  // Enter & Exit Guided Journey
  await openMenuItem(page, 'btn-discoveries');
  await page.waitForTimeout(300);
  await page.click('text=Begin Guided Journey');
  await page.waitForTimeout(500);
  await page.click('[data-testid="btn-exit-journey"]');
  await page.waitForTimeout(400);

  // Grey Havens
  await ensureTimelineOpen(page);
  await page.click('[data-epoch-id="fourth_age_havens"]');
  await page.waitForTimeout(1000);
  await page.waitForSelector('[data-entity-id="grey_havens"]');
  await page.locator('[data-entity-id="grey_havens"]').evaluate((el) => el.click());
  await page.waitForSelector('[data-testid="btn-enter-settlement"]');
  await page.click('[data-testid="btn-enter-settlement"]');
  await page.waitForTimeout(600);
  await page.keyboard.press('Escape'); // close drawer so Grey Havens is unobstructed
  await snap('10_grey_havens_departure.png');

  const perf = await page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 1100));
    return window.__ARDA_QA__.getDiagnostics();
  });

  // Mobile 375x812 responsive audit (resting minimal HUD)
  await page.setViewportSize({ width: 375, height: 812 });
  await openLayerItem(page, 'btn-atlas');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > 375);
  if (mobileOverflow) {
    throw new Error('Horizontal overflow detected at 375px mobile viewport.');
  }
  await snap('14_mobile_375px.png');

  const report = {
    offlineVerified: true,
    mobile375ZeroOverflow: !mobileOverflow,
    bundleBytes: fs.statSync(TARGET_HTML).size,
    khazadInhabitants: khazadInh,
    moriaInhabitants: moriaInh,
    diagAfterCycle,
    finalPerf: perf,
    consoleErrors,
    pageErrors,
  };

  console.log('QA_REPORT_JSON:', JSON.stringify(report, null, 2));
  await browser.close();

  if (consoleErrors.length > 0 || pageErrors.length > 0) {
    throw new Error(`Console/Page errors detected: ${JSON.stringify({ consoleErrors, pageErrors })}`);
  }
}

runQA().catch((err) => {
  console.error('QA FAILED:', err);
  process.exit(1);
});
