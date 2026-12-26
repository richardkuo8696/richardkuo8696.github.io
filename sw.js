// 有些瀏覽器要有這個檔案才會跳出安裝視窗。它只管大廳這一頁（範圍是 /index.html），碰不到任何遊戲
// 不存任何檔案，所以更新照樣馬上生效；只有沒網路時換成一句提示
const OFFLINE = '<!DOCTYPE html><html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>遊戲廳</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:20px;background:#27286b;color:#fff3d6;font:22px sans-serif"><p style="margin:0">現在沒有網路</p><button onclick="location.reload()" style="font:inherit;padding:10px 24px;border:3px solid #2a1b3d;border-radius:20px;background:#ffd34d;color:#2a1b3d">再試一次</button>';
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate' && e.request.destination === 'document') e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => new Response(OFFLINE, { headers: { 'content-type': 'text/html' } })));
});
