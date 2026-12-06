import { expect, test, type Page } from '@playwright/test';

/**
 * The address column as text, one entry per editor line ('' for lines with no address), without the
 * X30 arrow. (The gutter only creates cells for lines that have one, so each cell says its own line.)
 */
async function column(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const lines = document.querySelectorAll('.cm-line').length;
    const out = Array<string>(lines).fill('');
    for (const el of document.querySelectorAll<HTMLElement>('.cm-address-gutter [data-line]')) {
      const n = Number(el.dataset.line);
      if (n >= 1) out[n - 1] = (el.textContent ?? '').replace('↩', '');
    }
    return out;
  });
}

/** The 1-based editor line that the X30 arrow is on, or null. */
async function arrowLine(page: Page): Promise<number | null> {
  return page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('.cm-address-gutter [data-lr]');
    return el ? Number(el.dataset.line) : null;
  });
}

/** The 1-based editor line whose address is emphasized as the instruction about to run. */
async function nowLine(page: Page): Promise<number | null> {
  return page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('.cm-address-gutter .cm-addr-now [data-line]');
    return el ? Number(el.dataset.line) : null;
  });
}

const step = (page: Page, n = 1) => (async () => {
  for (let i = 0; i < n; i++) await page.getByRole('button', { name: 'Step', exact: true }).click();
})();

async function openFixExample(page: Page) {
  await page.locator('#examples').selectOption({ value: 'fix-save-lr' });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('new visitors see addresses next to the line numbers', async ({ page }) => {
  await expect(page.locator('.cm-address-gutter')).toBeVisible();
  await expect(page.getByLabel('Addresses')).toBeChecked();
  // Header and two comment lines have none; the first instruction is at 0.
  expect((await column(page)).slice(0, 8)).toEqual(['', '', '', '0', '4', '8', '8', '12']);
  // The label line is dimmed and shows the address it stands for.
  await expect(page.locator('.cm-address-gutter .cm-addr-label')).toHaveCount(2); // Loop: and Done:
});

test('shows every instruction and label address, and follows the value format', async ({ page }) => {
  await openFixExample(page);
  expect(await column(page)).toEqual([
    '', '', '0', '4', '8', '12', '16', '16', '20', '24', '28', '32', '36', '40', '40', '44', '48',
  ]);

  await page.getByLabel('Hex').check();
  expect(await column(page)).toEqual([
    '', '', '0x0', '0x4', '0x8', '0xC', '0x10', '0x10', '0x14', '0x18', '0x1C', '0x20', '0x24', '0x28', '0x28', '0x2C', '0x30',
  ]);
  await page.getByLabel('Binary').check(); // addresses stay in hex in binary mode
  expect((await column(page))[10]).toBe('0x1C');
  await page.getByLabel('Unsigned').check();
  expect((await column(page))[10]).toBe('28');
});

test('updates as you edit', async ({ page }) => {
  await page.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.type('// one\nADD X1, X1, X1\n\nLoop:\nB Loop');
  await expect.poll(() => column(page)).toEqual(['', '0', '', '4', '4']);
});

test('can be turned off and on, and remembers the choice', async ({ page }) => {
  await page.getByLabel('Addresses').uncheck();
  await expect(page.locator('.cm-address-gutter')).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Addresses')).not.toBeChecked();
  await expect(page.locator('.cm-address-gutter')).toHaveCount(0);
  await page.getByLabel('Addresses').check();
  await expect(page.locator('.cm-address-gutter')).toBeVisible();
  expect((await column(page))[3]).toBe('0');
});

test('marks where X30 points as the calls and returns happen', async ({ page }) => {
  await openFixExample(page);
  await page.getByRole('button', { name: 'Enter simulation' }).click();
  expect(await arrowLine(page)).toBeNull(); // X30 hasn't been used yet
  expect(await nowLine(page)).toBe(3); // the first instruction is about to run

  await step(page, 2); // ADDI X0, then BL Outer: X30 = 8
  expect(await arrowLine(page)).toBe(5); // the ADDI X9 line, at address 8
  expect((await column(page))[4]).toBe('8');
  await expect(page.locator('.cm-address-gutter [data-lr]')).toHaveAttribute(
    'title',
    'X30 points here: a BR X30 returns to this instruction',
  );

  await step(page, 3); // SUBI, STUR, then BL Inner: X30 = 28
  expect(await arrowLine(page)).toBe(11); // the LDUR line, at address 28
  expect((await column(page))[10]).toBe('28');

  await step(page, 3); // Inner's ADDI and BR X30, then LDUR restores X30 = 8
  expect(await arrowLine(page)).toBe(5);
  expect(await nowLine(page)).toBe(12); // ADDI X28 is next
});

test('the emphasized address follows the line about to run, and the marker is gone after leaving', async ({ page }) => {
  await openFixExample(page);
  await page.getByRole('button', { name: 'Enter simulation' }).click();
  await step(page);
  expect(await nowLine(page)).toBe(4);
  await page.getByRole('button', { name: 'Step back' }).click();
  expect(await nowLine(page)).toBe(3);
  await step(page, 2);
  expect(await arrowLine(page)).toBe(5);
  await page.getByRole('button', { name: 'Exit simulation' }).click();
  expect(await arrowLine(page)).toBeNull();
  expect(await nowLine(page)).toBeNull();
});

test('stepping back removes the marker again', async ({ page }) => {
  await openFixExample(page);
  await page.getByRole('button', { name: 'Enter simulation' }).click();
  await step(page, 2);
  expect(await arrowLine(page)).toBe(5);
  await page.getByRole('button', { name: 'Step back' }).click(); // undo BL Outer
  await page.getByRole('button', { name: 'Step back' }).click();
  expect(await arrowLine(page)).toBeNull();
});

test('the page still fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openFixExample(page);
  await expect(page.locator('.cm-address-gutter')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
