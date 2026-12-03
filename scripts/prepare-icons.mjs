import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const logo = await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome'});

try {
  const page = await browser.newPage();
  await page.setContent('<style>html,body{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + logo);

  const variants = [
    ['app-icon-512.png', 512],
    ['app-icon-192.png', 192],
    ['apple-touch-icon.png', 180],
    ['favicon-32.png', 32],
  ];
  for (const [filename, size] of variants) {
    await page.setViewportSize({width: size, height: size});
    await page.screenshot({
      path: fileURLToPath(new URL('../public/icons/' + filename, import.meta.url)),
      omitBackground: true,
    });
  }
} finally {
  await browser.close();
}
