// 用法：npm run icon　把門和小人拼成 App 圖示，輸出到 img/icon-*.png
// 環境變數 CHROME 可以指定 Chrome 的路徑
import { chromium } from 'playwright-core';
const at = (p) => new URL(p, import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
// 圓角給電腦；mask 四邊留空，讓 Android 裁成各種形狀；apple 由 iPhone 自己裁圓角
for (const [name, size, look] of [['192', 192, 'round'], ['512', 512, 'round'], ['mask', 512, 'mask'], ['apple', 180, '']]) {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: size / 512 });
  await page.goto(at('icon.html').href);
  await page.evaluate((c) => { document.body.className = c; }, look);
  await page.screenshot({ path: at(`../img/icon-${name}.png`).pathname, omitBackground: look === 'round' });
}
await browser.close();
