// 用法：npm install && npm run art [-- 名稱…]　名稱是遊戲代號、default、plaza 或 plaza-tall；不寫就全部重算
// 環境變數 CHROME 可以指定 Chrome 的路徑
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('.', import.meta.url);
const server = createServer(async (q, s) => {
  try { const f = await readFile(new URL('.' + new URL(q.url, 'http://x').pathname, root)); s.setHeader('content-type', q.url.endsWith('.html') ? 'text/html' : 'text/javascript'); s.end(f); } catch { s.statusCode = 404; s.end(); }
}).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`http://localhost:${server.address().port}/art.html`);
await page.waitForFunction(() => document.title === 'ready');
const names = process.argv.slice(2).length ? process.argv.slice(2) : [...await page.evaluate(() => window.gates), 'plaza', 'plaza-tall'];
for (const n of names) {
  const url = await page.evaluate((x) => { window.draw(x); return document.querySelector('canvas').toDataURL('image/webp', x.startsWith('plaza') ? 0.84 : 0.9); }, n);
  await writeFile(new URL(`../img/${n.startsWith('plaza') ? n : `gate-${n}`}.webp`, root), Buffer.from(url.split(',')[1], 'base64'));
  console.log(n);
}
await browser.close(); server.close();
