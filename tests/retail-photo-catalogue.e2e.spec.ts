import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.use({serviceWorkers: 'allow'});

test('fashion photo suggestions load in the form and keep the selected photo after an offline restart', async ({page, context}) => {
  await page.setViewportSize({width: 390, height: 844});
  const scarf = 'https://upload.wikimedia.org/wikipedia/commons/9/95/Woven_scarf.jpg';
  const raster = readFileSync('public/images/fashion/scarf.jpg');
  const queries: string[] = [];
  await context.route('**/api/product-photos?*', async route => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('image') === scarf) return route.fulfill({body: raster, contentType: 'image/jpeg'});
    const query = params.get('q') ?? '';
    queries.push(query);
    await route.fulfill({json: {photos: query === 'woven scarf' ? [
      {name: 'Woven scarf', image: scarf, commonsPageId: 542046},
      {name: 'Woven Basket of Rice', image: scarf, commonsPageId: 88},
    ] : []}});
  });
  await context.route(scarf, route => route.fulfill({status: 403}));

  await page.goto('/?local=1');
  await page.getByRole('button', {name: 'Create your store', exact: true}).click();
  const setup = page.getByRole('dialog', {name: 'Set up this device', exact: true});
  await setup.getByLabel(/^Owner PIN/).fill('98765432');
  await setup.getByLabel('Confirm owner PIN', {exact: true}).fill('98765432');
  await setup.getByRole('checkbox').check();
  await setup.getByRole('button', {name: 'Create device workspace', exact: true}).click();

  await page.getByRole('button', {name: 'Add product', exact: true}).click();
  const product = page.getByRole('dialog', {name: 'Add product', exact: true});
  const photoName = product.getByLabel('Product name', {exact: true});
  const gallery = product.getByRole('region', {name: 'Product photo catalogue'});
  await photoName.fill('ලිනන් කමිසය');
  await expect(gallery.getByRole('button', {name: /^Use photo of Linen Resort Shirt(?: · M)?$/})).toBeVisible();
  await expect(gallery.getByRole('link', {name: 'Google Images'})).toHaveAttribute('href', /q=linen\+shirt\+Sri\+Lanka/);
  await expect.poll(() => queries.includes('linen shirt')).toBe(true);
  await photoName.fill('Woven Scarf');
  await expect(gallery.getByRole('searchbox')).toHaveValue('Woven Scarf');
  await expect(gallery.getByRole('button', {name: 'Use photo of Woven scarf', exact: true})).toBeVisible();
  await expect(gallery.getByText('Woven Basket of Rice')).toHaveCount(0);
  await gallery.getByRole('button', {name: 'Use photo of Woven scarf', exact: true}).click();
  await expect(product.getByLabel('Photo URL')).toHaveValue(scarf);
  await expect(product.getByAltText('Product photo preview', {exact: true})).toHaveJSProperty('complete', true);
  await product.getByLabel('Selling price (LKR)', {exact: true}).fill('1500');
  await product.getByLabel('Opening stock quantity', {exact: true}).fill('8');
  await product.getByRole('button', {name: 'Add product', exact: true}).click();
  await expect(product).toHaveCount(0);

  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  const photo = page.locator('.product-card').filter({has: page.getByRole('heading', {name: 'Woven Scarf', exact: true})}).locator('img');
  await expect(photo).toHaveAttribute('src', /^blob:/);
  await expect.poll(() => photo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});
