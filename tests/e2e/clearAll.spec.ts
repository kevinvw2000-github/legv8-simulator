import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('Clear all empties the registers and leaves memory alone, after asking again', async ({ page }) => {
  const clear = page.locator('#registers .clear-entries');
  await expect(page.locator('#registers tbody tr')).toHaveCount(2);

  await clear.click();
  await expect(clear).toHaveText('Remove all?');
  await expect(page.locator('#registers tbody tr')).toHaveCount(2); // nothing removed yet

  await clear.click();
  await expect(page.locator('#registers tbody tr')).toHaveCount(0);
  await expect(page.locator('#registers .storage-empty')).toBeVisible();
  await expect(clear).toBeDisabled();
  await expect(clear).toHaveText('Clear all');
  await expect(page.locator('#memory tbody tr')).toHaveCount(3);
});

test('Clear all empties memory, and the choice is remembered', async ({ page }) => {
  const clear = page.locator('#memory .clear-entries');
  await clear.click();
  await clear.click();
  await expect(page.locator('#memory tbody tr')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#memory tbody tr')).toHaveCount(0);
  await expect(page.locator('#registers tbody tr')).toHaveCount(2);
});

test('asking is cancelled by clicking elsewhere', async ({ page }) => {
  const clear = page.locator('#memory .clear-entries');
  await clear.click();
  await expect(clear).toHaveText('Remove all?');
  await page.locator('#memory .add-entry').focus();
  await expect(clear).toHaveText('Clear all');
  await expect(page.locator('#memory tbody tr')).toHaveCount(3);
});

test('the buttons are hidden while simulating', async ({ page }) => {
  await page.getByRole('button', { name: 'Enter simulation' }).click();
  await expect(page.locator('#registers .storage-actions')).toBeHidden();
  await page.getByRole('button', { name: 'Exit simulation' }).click();
  await expect(page.locator('#registers .storage-actions')).toBeVisible();
});

test('Clear all then Import of a pasted table refills it', async ({ page }) => {
  await page.locator('#registers .clear-entries').click();
  await page.locator('#registers .clear-entries').click();
  await page.getByText('Import / Export').click();
  await page.locator('#io-text').fill('Registers\tX6\t6000\nX7\t7000');
  await page.locator('#import').click();
  await page.locator('#import').click();
  await expect(page.locator('#registers tbody tr')).toHaveCount(2);
});
