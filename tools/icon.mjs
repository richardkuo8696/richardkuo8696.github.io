// 用法：npm install && npm run icon　把 img/icon.svg 轉成 App 圖示 img/icon-*.png
// 環境變數 CHROME 可以指定 Chrome 的路徑
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
const at = (p) => new URL(p, import.meta.url);
const svg = await readFile(at('../img/icon.svg'), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
// 圓角給電腦；mask 四邊多留空，讓 Android 裁成各種形狀；apple 由 iPhone 自己裁圓角
for (const [name, size, corner, scale] of [['192', 192, 112, 1], ['512', 512, 112, 1], ['mask', 512, 0, 0.84], ['apple', 180, 0, 1]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}#art{transform-origin:256px 256px;transform:scale(${scale})}</style>${svg.replace('rx="112"', `rx="${corner}"`)}`);
  await page.screenshot({ path: at(`../img/icon-${name}.png`).pathname, omitBackground: true });
}
await browser.close();
