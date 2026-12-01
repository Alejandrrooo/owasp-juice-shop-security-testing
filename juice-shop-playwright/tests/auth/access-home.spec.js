import { test, expect } from '@playwright/test';

test('home displays products and account button', async ({ page }) => {
  await page.goto('http://localhost:3000');

  await page.getByLabel('Close Welcome Banner')
    .click({ timeout: 5000 }).catch(() => {});

  const products = page.getByRole('button', { name: 'Add to Basket' });
  await expect(products.first()).toBeVisible({ timeout: 15000 });

  const count = await products.count();
  console.log('Number of products found:', count);
  expect(count).toBeGreaterThan(0);

  const account = page.getByLabel('Show/hide account menu');
  await expect(account).toBeVisible();
});