import {expect, test} from '@playwright/test';

test.use({serviceWorkers: 'allow'});

test('the cashier stays in English with a legacy Sinhala preference, including offline checkout', async ({page, context}) => {
  await page.setViewportSize({width: 360, height: 800});
  await page.addInitScript(() => localStorage.setItem('retail-pos-language', 'si'));
  await page.goto('/?local=1');

  const languageToggle = page.getByRole('button', {name: /^(සිංහල|English)$/});
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(languageToggle).toHaveCount(0);
  await page.getByRole('button', {name: 'Create your store', exact: true}).click();
  const setup = page.getByRole('dialog', {name: 'Set up this device', exact: true});
  const businessName = 'සළුව_Fashon';
  await setup.getByLabel('Business name', {exact: true}).fill(businessName);
  await setup.getByLabel(/^Owner PIN/).fill('98765432');
  await setup.getByLabel('Confirm owner PIN', {exact: true}).fill('98765432');
  await setup.getByRole('checkbox').check();
  await setup.getByRole('button', {name: 'Create device workspace', exact: true}).click();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  const posHeading = page.getByRole('heading', {name: 'Point of sale', level: 1});
  await expect(posHeading).toBeVisible();
  await expect(page.getByRole('heading', {name: /^Your products/, level: 2})).toBeVisible();
  await expect(languageToggle).toHaveCount(0);
  expect(await page.locator('.topbar').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);

  const product = page.locator('.product-card').filter({hasText: 'Classic Buckle Belt'});
  await product.getByRole('button', {name: 'Add Classic Buckle Belt · M · Tan', exact: true}).click();

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(posHeading).toBeVisible();
  await expect(languageToggle).toHaveCount(0);
  await expect(product).toContainText('added');

  await page.locator('.mobile-cart-button').click();
  await page.getByRole('button', {name: 'Charge order', exact: true}).click();
  const payment = page.getByRole('dialog', {name: 'Take payment', exact: true});
  await payment.getByRole('button', {name: 'Confirm payment', exact: true}).click();
  const receipt = page.getByRole('dialog', {name: 'Order receipt', exact: true});
  await expect(receipt).toContainText(businessName);
  await expect(receipt).toContainText('1,790.00');
  await receipt.getByRole('button', {name: 'Close', exact: true}).click();

  await page.getByRole('button', {name: 'Open navigation', exact: true}).click();
  await page.getByRole('navigation', {name: 'Main navigation'})
    .getByRole('button', {name: 'Settings', exact: true}).click();
  await expect(page.getByRole('heading', {name: 'Business profile', exact: true})).toBeVisible();
  await expect(page.getByLabel('Business name', {exact: true})).toHaveValue(businessName);
  await expect(page.getByLabel('Language on this device', {exact: true})).toHaveCount(0);
});
