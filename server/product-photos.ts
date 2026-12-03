import {commonsPhotoUrl, retailerPhotoUrl, isApparelPhotoDescription, matchingCatalogPhotos, photoQuery, type CatalogPhoto} from '../shared/product-photo-catalog.js';

const photoUserAgent = 'Saluwa Fashon POS (https://github.com/ushanjayaneth/-Fashon)';
const cache = new Map<string, {expires: number; result: Promise<CatalogPhoto[]>}>();

async function commonsSearch(query: string): Promise<CatalogPhoto[]> {
  const params = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: query + ' filetype:bitmap', gsrnamespace: '6',
    gsrlimit: '30', prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiextmetadatafilter: 'LicenseShortName',
    iiurlwidth: '500', formatversion: '2', format: 'json',
  });
  const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, {
    headers: {Accept: 'application/json', 'User-Agent': photoUserAgent}, signal: AbortSignal.timeout(4_000), redirect: 'error',
  });
  if (!response.ok) throw new Error('General photo catalogue unavailable');
  type Result = {title: string; pageid: number; imageinfo?: {
    mime?: string; thumburl?: string; extmetadata?: {LicenseShortName?: {value?: string}};
  }[]};
  const data = await response.json() as {query?: {pages?: Result[]}};
  const photos = (data.query?.pages ?? []).flatMap(row => {
    const info = row.imageinfo?.[0];
    const license = info?.extmetadata?.LicenseShortName?.value ?? '';
    if (!/^(CC0(?: 1\.0)?|Public domain)$/i.test(license) || !info?.mime ||
        !['image/jpeg', 'image/png', 'image/webp'].includes(info.mime)) return [];
    const image = info.thumburl && commonsPhotoUrl(info.thumburl);
    if (!image || !Number.isSafeInteger(row.pageid) || row.pageid < 1) return [];
    const name = row.title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replaceAll('_', ' ').slice(0, 160);
    return isApparelPhotoDescription(name) ? [{name, image, commonsPageId: row.pageid}] : [];
  });
  const matches = matchingCatalogPhotos(photos, query, '', true);
  if (matches.length) return matches.slice(0, 10);
  // The API already searched the full phrase. A generic item can be useful when the file title omits a qualifier.
  const subject = query.split(' ').findLast(isApparelPhotoDescription) ?? '';
  if (subject.length < 4 || /\d/.test(subject) || subject === query) return [];
  return matchingCatalogPhotos(photos, subject, '').slice(0, 8).map(photo => ({...photo, related: true}));
}

export async function findProductPhotos(input: {query: string; barcode: string}): Promise<CatalogPhoto[]> {
  const query = photoQuery(input.query.slice(0, 120));
  if (query.length < 2) return [];
  const existing = cache.get(query);
  if (existing && existing.expires > Date.now()) return existing.result;
  const result = commonsSearch(query);
  if (cache.size >= 100) cache.delete(cache.keys().next().value!);
  cache.set(query, {result, expires: Date.now() + 300_000});
  void result.then(photos => {
    if (!photos.length && cache.get(query)?.result === result) cache.delete(query);
  }, () => { if (cache.get(query)?.result === result) cache.delete(query); });
  return result;
}

export async function downloadCataloguePhoto(image: string) {
  const url = retailerPhotoUrl(image) ?? commonsPhotoUrl(image);
  if (!url) return null;
  const response = await fetch(url, {signal: AbortSignal.timeout(5_000), redirect: 'error'});
  const mime = response.headers.get('content-type')?.split(';')[0];
  const maximum = 5_000_000;
  if (!response.ok || !response.body || !mime || !['image/jpeg', 'image/png', 'image/webp'].includes(mime) ||
      Number(response.headers.get('content-length')) > maximum) return null;
  const chunks: Uint8Array[] = [];
  const reader = response.body.getReader();
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maximum) { await reader.cancel(); return null; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return {mime, bytes: Buffer.concat(chunks, size)};
}
