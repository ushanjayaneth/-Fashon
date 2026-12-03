import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {downloadCataloguePhoto, findProductPhotos} from '../server/product-photos';
import {bundledCatalogPhotos, googlePhotoSearchUrl, matchingCatalogPhotos, photoQuery} from '../shared/product-photo-catalog';

test('fashion photos can be found by Sinhala name, English name and garment types', () => {
  assert.equal(photoQuery('ලිනන් කමිසය'), 'linen shirt');
  assert.equal(photoQuery('Organic cotton T-shirts'), 'organic cotton tee');
  assert.equal(matchingCatalogPhotos(bundledCatalogPhotos, 'ලිනන් කමිසය', '')[0]?.image, '/images/fashion/linen-shirt.jpg');
  assert.equal(matchingCatalogPhotos(bundledCatalogPhotos, 'saris', '')[0]?.image, '/images/fashion/saree.jpg');
  assert.equal(matchingCatalogPhotos(bundledCatalogPhotos, 'samba rice', '').length, 0);
  const google = new URL(googlePhotoSearchUrl('ටී ෂර්ට්'));
  assert.equal(google.searchParams.get('q'), 'tee Sri Lanka');
  assert.equal(google.searchParams.get('tbm'), 'isch');
});

test('online photo suggestions use reusable clothes photos and reject grocery or unlicensed results', async t => {
  const scarf = 'https://upload.wikimedia.org/wikipedia/commons/9/95/Woven_scarf.jpg';
  const soup = 'https://upload.wikimedia.org/wikipedia/commons/9/95/Woven_noodle_soup.jpg';
  const lookup = t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.href === scarf) return new Response(new Uint8Array([1, 2, 3]), {headers: {'Content-Type': 'image/jpeg'}});
    assert.equal(url.hostname, 'commons.wikimedia.org');
    return Response.json({query: {pages: [
      {pageid: 542046, title: 'File:Woven_scarf.jpg', imageinfo: [
        {thumburl: scarf, mime: 'image/jpeg', extmetadata: {LicenseShortName: {value: 'Public domain'}}},
      ]},
      {pageid: 12, title: 'File:Woven_noodle_soup.jpg', imageinfo: [
        {thumburl: soup, mime: 'image/jpeg', extmetadata: {LicenseShortName: {value: 'CC0 1.0'}}},
      ]},
      {pageid: 23, title: 'File:Unknown scarf.jpg', imageinfo: [{thumburl: scarf, mime: 'image/jpeg'}]},
    ]}});
  });

  assert.deepEqual(await findProductPhotos({query: 'woven', barcode: '1234567890123'}), [
    {name: 'Woven scarf', image: scarf, commonsPageId: 542046},
  ]);
  assert.deepEqual(await findProductPhotos({query: 'red scarf', barcode: ''}), [
    {name: 'Woven scarf', image: scarf, commonsPageId: 542046, related: true},
  ]);
  assert.deepEqual(await findProductPhotos({query: '', barcode: '1234567890123'}), []);
  assert.equal((await downloadCataloguePhoto(scarf))?.bytes.length, 3);
  const callCount = lookup.mock.callCount();
  assert.equal(await downloadCataloguePhoto('https://i0.wp.com/example.org/wp-content/uploads/photo.jpg'), null);
  assert.equal(await downloadCataloguePhoto('https://onlinekade.lk/wp-content/uploads/photo%2foutside.jpg'), null);
  assert.equal(lookup.mock.callCount(), callCount);
});
