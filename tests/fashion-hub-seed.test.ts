import assert from 'node:assert/strict';
import test from 'node:test';
import type {Category, InventoryItem, MenuItem, Settings} from '../shared/types.js';
import {Store} from '../server/database.js';
import {initialize, initializeFashion} from '../server/seed.js';

test('the hub starts a fashion demo with apparel variants and linked stock',()=>{
  const store=new Store(':memory:');
  try{
    initializeFashion(store,true);
    const settings=JSON.parse(store.meta('settings')!) as Settings;
    const menu=store.list<MenuItem>('menu');
    const categories=store.list<Category>('category');
    assert.equal(settings.businessName,'සළුව_Fashon');
    assert.ok(categories.some(category=>category.id==='tops'));
    assert.ok(categories.every(category=>category.id!=='staples'));
    assert.ok(menu.length>0);
    assert.ok(menu.every(item=>item.image.startsWith('/images/fashion/')));
    const shirts=menu.filter(item=>item.styleCode==='LIN-10');
    assert.deepEqual(shirts.map(item=>item.size),['M','L']);
    const inventory=store.list<InventoryItem>('inventory','b1');
    assert.ok(shirts.every(shirt=>inventory.some(row=>row.menuItemId===shirt.id&&row.unit==='pcs'&&row.quantity>0)));
  }finally{store.close();}
});

test('hub startup keeps existing records and does not reseed a configured database',()=>{
  const store=new Store(':memory:');
  try{
    initialize(store,true);
    const before=store.list<MenuItem>('menu');
    initializeFashion(store,true);
    assert.deepEqual(store.list<MenuItem>('menu'),before);
    assert.equal(store.get<MenuItem>('menu','m1')?.name,'Samba rice');
  }finally{store.close();}
});
