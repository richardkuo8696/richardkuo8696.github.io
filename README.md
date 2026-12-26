# 遊戲廳

連線遊戲的共同大廳：<https://richardkuo8696.github.io/>

開一個房間，房主選遊戲，房間裡的人會一起進去；換遊戲時不用重新加入。沒有開房間時，也可以從選單直接進入各遊戲。

| 遊戲 | 程式碼 | 網址 |
| --- | --- | --- |
| 環島大亨（大富翁） | `taiwan-tycoon` | https://richardkuo8696.github.io/taiwan-tycoon/ |
| 女巫鎮 | `witch-town` | https://richardkuo8696.github.io/witch-town/ |
| 阿瓦隆 | `avalon-village` | https://richardkuo8696.github.io/avalon-village/ |
| 月蝕村（狼人） | `eclipse-village` | https://richardkuo8696.github.io/eclipse-village/ |
| 千燈市集（伊斯坦堡） | `istanbul-nights` | https://richardkuo8696.github.io/istanbul-nights/ |
| 季風碼頭（馬尼拉） | `monsoon-wharf` | https://richardkuo8696.github.io/monsoon-wharf/ |

## 為什麼不會互相影響

每款遊戲有自己的儲存庫、自己的部署和自己的連線代號。更新其中一款，只會重新部署那一款。
大廳用 iframe 打開各遊戲的正式網址，不含任何遊戲的程式碼，所以遊戲更新後，大廳會直接用到新版。

大廳和遊戲之間的約定集中在 `games.js`：怎麼讀房號、邀請連結長什麼樣、開房和加入按哪個按鈕。
遊戲改了按鈕文字時，只是大廳不會代按，玩家自己按一下就好。遊戲改了邀請連結或房號的格式時，要一起改 `games.js` 的那一筆。

六款遊戲在同一個網域下，瀏覽器的儲存空間是共用的，所以每款都要保留自己的名稱開頭：

| 遊戲 | 儲存名稱開頭 | 房間代號 |
| --- | --- | --- |
| 環島大亨 | `tycoon.` | PeerJS，`tw-tycoon-v1-` |
| 女巫鎮 | `witch-town`、`wt-` | PeerJS，`witchtown-v1-` |
| 阿瓦隆 | `avl-` | MQTT，`avalon-village-topic:` 的雜湊 |
| 月蝕村 | `eclipse-village` | PeerJS，見 `src/net/signal.js` |
| 千燈市集 | `ist-`、`istanbul-lamps` | PeerJS，`istanbul-lamps-v1-` |
| 季風碼頭 | `wharf.` | PeerJS，`monsoon-wharf-v1-` |

不要在遊戲裡使用 `localStorage.clear()`，那會清掉其他遊戲的紀錄。

## 房間怎麼運作

`room.js`：房主的瀏覽器保管房間狀態，其他人用 WebRTC 連到他，配對使用 PeerJS 的公用伺服器（代號開頭 `game-hall-v1-`）。
房主離開或斷線時，由下一位接手，房號不變。大廳自己的儲存名稱開頭是 `game-hall.`。

## 新增一款遊戲

1. 遊戲放在自己的儲存庫，用 GitHub Pages 發布在同一個網域。
2. 在 `games.js` 照其他遊戲的樣子加一筆。
3. 放一張橫式圖片 `img/<遊戲代號>.webp`，至少 700 像素寬。

## 美術

簡單為主：深藍素色背景（`#27286b`）、粉圓字、奶油色卡片，每款遊戲只放一張圖、名字和人數。不要加背景圖、裝飾或說明文字。

## 改版面時

- `index.html` 每次都帶時間去拿 `main.js`，另外兩個檔案跟著同一個時間，避免新頁面配到快取裡的舊程式。
- 改了 `index.html` 的元素或樣式名稱時，把 `<html data-ui>` 和 `main.js` 的 `UI` 一起加一，還留著舊頁面的瀏覽器會自動換新。
- 版面分三種：一般（三個一排）、直拿（兩個一排）、橫拿手機（看板在右邊）。改完電腦、平板、手機的直向和橫向都要看過。

## 安裝成 App

- `manifest.webmanifest` 和 `sw.js` 的範圍都是 `/index.html`，不要改成 `/`。改成 `/` 會把同網域的每款遊戲都算進大廳的 App，影響遊戲自己的連結和安裝。
- `sw.js` 不快取任何檔案，推上 `main` 就會更新，不用重新安裝。
- 圖示改 `img/icon.svg`，再到 `tools/` 執行 `npm install` 和 `npm run icon`。加了新遊戲後，`img/shot-wide.jpg`、`img/shot-tall.jpg`（安裝視窗裡的預覽圖）也重拍一次。
