import { expect, test } from '@playwright/test';

// #29: on a phone, choosing the Growth Profile in the report menu seemed to do nothing while the page was on its way.
test('on a phone, the Growth Profile answers at once and then loads', async ({ page }) => {
  await page.goto('/places/made-up-cluster/summary');
  await expect(page.locator('#report-title')).toHaveText('Summary');
  await expect(page.locator('nav[aria-label="Reports"]').first()).toBeHidden(); // the side list is for wide screens

  await page.locator('details summary').tap();
  await page.locator('details a[data-report="growth"]').tap();

  await expect(page.getByRole('status')).toHaveText('Loading…', { timeout: 2_000 });
  await expect(page).toHaveURL(/\/places\/made-up-cluster\/growth$/);
  await expect(page.locator('#report-title')).toHaveText('Growth Profile', { timeout: 30_000 });
});
