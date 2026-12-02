import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {MenuItem} from '../shared/types';
import {matchesProductSearch, matchesProductVariant, productVariantChoices, saleProductName} from '../shared/fashion';
import {validateCatalogRecord} from '../server/monitor/offline-catalog';

const shirt: MenuItem = {
  id: 'oxford-m', name: 'Oxford Shirt', nameSi: 'ඔක්ස්ෆර්ඩ් කමිසය',
  description: 'Cotton Oxford', categoryId: 'shirts', price: 350000, cost: 190000,
  image: '/images/grocery/default.jpg', available: true, stockMode: 'prepared', preparationMinutes: 0,
  size: 'M', color: 'Ink blue', brand: 'Studio', styleCode: 'OXF-01', sku: 'OXF-BLU-M', barcode: '4794000000010',
};

test('apparel checkout discovers a variant by any of its attributes', () => {
  assert.equal(matchesProductSearch(shirt, 'ink M oxford'), true);
  assert.equal(matchesProductSearch(shirt, 'oxf-01 studio'), true);
  assert.equal(matchesProductSearch(shirt, '4794000000010'), true);
  assert.equal(matchesProductSearch(shirt, 'oxford red'), false);
  assert.equal(matchesProductSearch({...shirt, size: 'L', sku: 'OXF-BLU-L'}, 'ink M oxford'), false);
  assert.equal(matchesProductVariant(shirt, 'm', 'INK BLUE'), true);
  assert.equal(matchesProductVariant(shirt, 'L', 'Ink blue'), false);
  assert.deepEqual(productVariantChoices([{size: 'XL'}, {size: 'S'}, shirt, {size: 'm'}], 'size'), ['S', 'M', 'XL']);
  assert.equal(saleProductName(shirt, 'si'), 'ඔක්ස්ෆර්ඩ් කමිසය · M · Ink blue');
  assert.equal(saleProductName({...shirt, size: undefined, color: undefined}), 'Oxford Shirt');
});

test('strict cloud validation accepts variant and legacy records and rejects unsafe label text', () => {
  assert.doesNotThrow(() => validateCatalogRecord('menu', {...shirt}));
  const {size: _size, color: _color, brand: _brand, styleCode: _styleCode, ...legacy} = shirt;
  assert.doesNotThrow(() => validateCatalogRecord('menu', legacy));
  assert.throws(() => validateCatalogRecord('menu', {...shirt, size: 'M\nReplacement'}), {code: 'INVALID_OFFLINE_RECORD'});
});

test('hub creates and edits exact apparel SKUs and snapshots the selected variant on a receipt', async () => {
  const {createApp} = await import('../server/app');
  const {MemoryMonitorStore} = await import('../server/monitor/store');
  const app = await createApp({databasePath: ':memory:', seed: true, monitor: {store: new MemoryMonitorStore(), env: {}}});
  try {
    const login = await app.inject({method: 'POST', url: '/api/login', payload: {pin: '1234'}});
    assert.equal(login.statusCode, 200, login.body);
    const headers = {cookie: login.cookies.map(cookie => cookie.name + '=' + cookie.value).join('; ')};
    const categoryResponse = await app.inject({method: 'POST', url: '/api/categories', headers, payload: {
      commandId: crypto.randomUUID(), name: 'Tailored test garments', icon: 'package',
    }});
    assert.equal(categoryResponse.statusCode, 200, categoryResponse.body);
    const {category} = categoryResponse.json();
    const createVariant = async (size: string, quantity: number) => {
      const response = await app.inject({method: 'POST', url: '/api/menu', headers, payload: {
        ...shirt, commandId: crypto.randomUUID(), categoryId: category.id, size,
        sku: 'OXF-BLU-' + size, barcode: 'TEST-' + size, saleUnit: 'pcs',
      }});
      assert.equal(response.statusCode, 200, response.body);
      const {item} = response.json<{item: MenuItem}>();
      const stock = await app.inject({method: 'POST', url: '/api/inventory', headers, payload: {
        commandId: crypto.randomUUID(), branchId: 'b1', name: saleProductName(item), category: 'resale',
        unit: 'pcs', quantity, unitCost: 190000, menuItemId: item.id,
      }});
      assert.equal(stock.statusCode, 200, stock.body);
      return item;
    };
    const medium = await createVariant('M', 6);
    const large = await createVariant('L', 10);
    const change = await app.inject({method: 'PATCH', url: '/api/menu/' + large.id, headers, payload: {
      commandId: crypto.randomUUID(), color: ' Midnight ',
    }});
    assert.equal(change.statusCode, 200, change.body);
    assert.equal(change.json<{item: MenuItem}>().item.color, 'Midnight');
    assert.equal(change.json<{item: MenuItem}>().item.styleCode, 'OXF-01');
    const sale = await app.inject({method: 'POST', url: '/api/orders', headers, payload: {
      commandId: crypto.randomUUID(), branchId: 'b1', type: 'takeaway', lines: [{menuItemId: large.id, quantity: 2}],
    }});
    assert.equal(sale.statusCode, 200, sale.body);
    const {order} = sale.json<{order: import('../shared/types').Order}>();
    assert.equal(order.lines[0].name, 'Oxford Shirt · L · Midnight');
    assert.equal(order.lines[0].nameSi, 'ඔක්ස්ෆර්ඩ් කමිසය · L · Midnight');
    assert.equal(order.lines[0].menuItemId, large.id);
    const snapshot = (await app.inject({url: '/api/bootstrap?branchId=b1', headers})).json<import('../shared/types').Snapshot>();
    assert.equal(snapshot.inventory.find(item => item.menuItemId === large.id)?.quantity, 8);
    assert.equal(snapshot.inventory.find(item => item.menuItemId === medium.id)?.quantity, 6);
  } finally { await app.close(); }
});
