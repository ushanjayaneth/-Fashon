import {expect, test, type Page} from '@playwright/test';

const title = 'Workshop Oxford Shirt';
const sizes = {
  M: {sku: 'TEST-OXF-M', barcode: '4795000000201', stock: '9'},
  L: {sku: 'TEST-OXF-L', barcode: '4795000000202', stock: '4'},
};

const mainNav = (page: Page, name: string) => page.getByRole('navigation', {name: 'Main navigation'})
  .getByRole('button', {name, exact: true}).click();

async function createSize(page: Page, size: keyof typeof sizes) {
  await page.getByRole('button', {name: 'Add product', exact: true}).click();
  const dialog = page.getByRole('dialog', {name: 'Add product', exact: true});
  await dialog.getByLabel('Product name', {exact: true}).fill(title);
  await dialog.getByLabel('Selling price (LKR)', {exact: true}).fill('3200');
  await dialog.getByLabel('Opening stock quantity', {exact: true}).fill(sizes[size].stock);
  for (const [name, value] of Object.entries({
    styleCode: 'TEST-OXF', size, color: 'Midnight', brand: 'Workshop',
    sku: sizes[size].sku, barcode: sizes[size].barcode,
  })) {
    await dialog.locator('input[name="' + name + '"]').fill(value);
  }
  await dialog.getByRole('button', {name: 'Add product', exact: true}).click();
  await expect(dialog).toBeHidden();
}

test('garment editor, filter, barcode and checkout select one exact size and preserve sibling stock', async ({page}) => {
  test.setTimeout(90_000);
  await page.goto('/?local=1');
  await page.getByRole('button', {name: 'Create your store', exact: true}).click();
  const setup = page.getByRole('dialog', {name: 'Set up this device', exact: true});
  const pin = '35720846';
  await setup.getByLabel(/^Owner PIN/).fill(pin);
  await setup.getByLabel('Confirm owner PIN', {exact: true}).fill(pin);
  await setup.getByRole('button', {name: 'Create device workspace', exact: true}).click();
  await expect(page.getByRole('heading', {level: 1, name: /Point of sale/i})).toBeVisible();

  await mainNav(page, 'Products');
  await createSize(page, 'M');
  await createSize(page, 'L');
  const mediumRow = page.getByRole('row').filter({hasText: sizes.M.sku});
  const largeRow = page.getByRole('row').filter({hasText: sizes.L.sku});
  await expect(mediumRow.locator('.product-stock strong')).toHaveText('9 pcs');
  await expect(largeRow.locator('.product-stock strong')).toHaveText('4 pcs');
  await expect(largeRow).toContainText('Workshop');

  await mainNav(page, 'Point of sale');
  const listing = page.locator('.menu-grid .product-card');
  const search = page.getByRole('textbox', {name: 'Search products', exact: true});
  await search.fill('TEST-OXF midnight');
  await expect(listing).toHaveCount(2);
  await page.getByRole('combobox', {name: 'Filter by size'}).selectOption('M');
  await expect(listing).toHaveCount(1);
  await expect(listing).toContainText('M · Midnight');
  await search.fill(sizes.L.barcode);
  await search.press('Enter');

  const order = page.getByRole('complementary', {name: 'Current order', exact: true});
  await expect(order.locator('.cart-line h4')).toHaveText(title + ' · L · Midnight');
  await order.getByRole('button', {name: 'Charge order', exact: true}).click();
  const payment = page.getByRole('dialog', {name: 'Take payment', exact: true});
  await payment.getByRole('button', {name: 'Confirm payment', exact: true}).click();
  const receipt = page.getByRole('dialog', {name: 'Order receipt', exact: true});
  await expect(receipt).toContainText(title + ' · L · Midnight');
  await receipt.getByRole('button', {name: 'Close', exact: true}).click();

  await mainNav(page, 'Products');
  await expect(mediumRow.locator('.product-stock strong')).toHaveText('9 pcs');
  await expect(largeRow.locator('.product-stock strong')).toHaveText('3 pcs');
});
