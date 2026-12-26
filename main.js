// 帶著和自己一樣的 ?t= 去拿另外兩個檔案，三個檔案才會是同一版
const fresh = new URL(import.meta.url).search;
const [{ GAMES, forget, press, remembers }, { HallRoom, cleanCode, newCode }] = await Promise.all([import(`./games.js${fresh}`), import(`./room.js${fresh}`)]);

// 頁面結構和程式要成對。改了 index.html 的元素或樣式名稱時，兩邊的數字一起加一；對不上就重新拿一次頁面
const UI = '4';
if (document.documentElement.dataset.ui !== UI && !location.search.includes(`ui=${UI}`)) {
  location.replace(`${location.pathname}?ui=${UI}${location.hash}`);
  await new Promise(() => {});
}

const $ = (id) => document.getElementById(id);
const body = document.body;
const store = {
  get(area, k) { try { return JSON.parse(area.getItem(k)); } catch { return null; } },
  set(area, k, v) { try { v == null ? area.removeItem(k) : area.setItem(k, JSON.stringify(v)); } catch { /* 無痕模式 */ } },
};
const HERE = 'game-hall.room', NAME = 'game-hall.name', ROUND = 'game-hall.round', LOOK = 'game-hall.look';
// 選單由 games.js 產生，新增遊戲只要在那裡加一筆
const el = (tag, cls, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const pic = (src, cls = '') => { const i = el('img', cls); i.src = src; i.alt = ''; i.draggable = false; return i; };
const logo = (text) => { const h = el('h2', 'logo'); h.append(...[...text].map((c) => el('span', '', c))); return h; };
$('games').classList.toggle('many', Object.keys(GAMES).length > 4);
$('games').append(...Object.entries(GAMES).map(([id, g]) => {
  const a = el('a', 'game'), arch = el('div', 'arch'), sign = el('div', 'sign');
  a.href = g.url; a.dataset.game = id; a.setAttribute('aria-label', `${g.name}，${g.line}，${g.who}，${g.talk}`);
  a.style.setProperty('--c', g.color); a.style.setProperty('--p', g.focus);
  const gate = pic(`img/gate-${id}.webp`, 'frame');
  gate.addEventListener('error', () => { gate.src = 'img/gate-default.webp'; }, { once: true });
  arch.append(pic(`img/${id}.webp`, 'view'), gate, el('div', 'votes'));
  const who = el('p', 'who', g.who); who.append(el('span', 'talk', `，${g.talk}`));
  sign.append(el('p', 'line', g.line), who, el('span', 'go'));
  a.append(arch, logo(g.name), sign);
  return a;
}));

// 站在廣場上的小人，和女巫鎮的角色同一批。點自己的小人可以換
const FOLK = ['girl', 'farmer', 'teller', 'strong', 'child', 'judge', 'maid', 'doctor', 'tailor', 'housewife', 'minister', 'beggar'];
const folkPic = (look) => pic(`img/folk/${FOLK[look] ?? FOLK[0]}.webp`);
const CROWN = '<svg viewBox="0 0 34 26" aria-hidden="true"><path d="M4 22 2 6l8 6 7-10 7 10 8-6-2 16z" fill="#ffd34d" stroke="#2a1b3d" stroke-width="3" stroke-linejoin="round"/></svg>';
function person(m, host) {
  const li = el('li', `folk${m.id === room.you ? ' me' : ''}`);
  li.style.setProperty('--d', `${-(m.id * 0.7) % 2.4}s`);
  if (host) { li.insertAdjacentHTML('afterbegin', CROWN); li.title = '房主'; }
  const body = folkPic(m.look);
  if (m.id === room.you) {
    const b = el('button', ''); b.type = 'button'; b.setAttribute('aria-label', '換一個角色'); b.append(body);
    b.addEventListener('click', () => { const next = (m.look + 1) % FOLK.length; store.set(localStorage, LOOK, next); room.dress(next); });
    li.append(b);
  } else li.append(body);
  li.append(el('b', '', m.name));
  return li;
}

let room = null;
let frame = null;
let playing = null; // 目前視窗裡是哪一局、哪個房號
let picking = false;

$('name').value = store.get(localStorage, NAME) ?? '';
const nameNow = () => { const n = $('name').value.trim(); store.set(localStorage, NAME, n); return n || '旅客'; };

function lookNow() { let n = store.get(localStorage, LOOK); if (!FOLK[n]) store.set(localStorage, LOOK, n = Math.floor(Math.random() * FOLK.length)); return n; }

let toastTimer;
function toast(text) {
  $('toast').textContent = text; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4000);
}

/* ---------- 進出房間 ---------- */

async function open({ code, host, saved }) {
  if (room) return;
  const pid = saved?.pid ?? crypto.randomUUID();
  const mine = room = new HallRoom({ code, name: saved?.name ?? nameNow(), pid, state: saved?.state, look: lookNow() });
  mine.addEventListener('state', () => { if (room === mine) { body.classList.remove('lost'); save(); render(); } });
  mine.addEventListener('lost', () => { if (room === mine) body.classList.add('lost'); });
  mine.addEventListener('end', (e) => { if (room === mine) { reset(); toast({ full: '房間滿了', moved: '這個房間在別的分頁打開了' }[e.detail] ?? '已離開房間'); } });
  body.classList.add('busy');
  try {
    if (!host) await mine.join();
    else for (let k = 0; ; k++) {
      try { await mine.host(); break; } catch (e) {
        if (e.type !== 'unavailable-id') throw e;
        if (!saved) mine.code = newCode();
        else if (k >= 3) { await mine.join(); break; } // 重新整理太久，已經有人接手
        else await new Promise((r) => setTimeout(r, 1500));
      }
    }
  } catch (e) {
    if (room === mine) {
      mine.end(); reset();
      toast(e.type === 'peer-unavailable' ? '找不到這個房間，請確認房號' : e.type === 'full' ? '房間滿了' : e.type === 'moved' ? '這個房間在別的分頁打開了' : '連不上，請檢查網路後再試一次');
    }
  } finally { body.classList.remove('busy'); }
}
function save() {
  history.replaceState(null, '', `#${room.code}`);
  store.set(sessionStorage, HERE, { code: room.code, name: room.name, pid: room.pid, host: room.hosting, state: room.state, at: Date.now() });
}
function reset() {
  room = null; picking = false;
  body.classList.remove('lost');
  store.set(sessionStorage, HERE, null);
  closeGame();
  history.replaceState(null, '', location.pathname);
  render();
}
async function leave() { const old = room; reset(); await old?.leave(); }

/* ---------- 遊戲視窗 ---------- */

function closeGame() { frame?.remove(); frame = null; playing = null; $('wait').hidden = true; }

function openGame() {
  const { round, game: id, gameCode } = room.state;
  const game = GAMES[id];
  closeGame();
  if (!game) return;
  const again = store.get(sessionStorage, ROUND) === `${round}/${gameCode}`; // 重新整理後回到同一局
  if (!again) forget(game);
  if (!gameCode && !room.hosting) { playing = { round, code: null }; $('wait').hidden = false; $('wait').textContent = `房主正在開「${game.name}」，好了會自動帶你進去`; return; }
  game.setName(room.name);
  const mine = frame = document.createElement('iframe');
  mine.title = game.name;
  mine.allow = 'microphone; camera; autoplay; fullscreen; screen-wake-lock; clipboard-write; web-share';
  mine.src = game.url + (gameCode ? game.link(gameCode) : '');
  mine.addEventListener('load', () => mine.contentWindow?.focus());
  $('game').append(mine);
  playing = { round, code: gameCode };
  store.set(sessionStorage, ROUND, `${round}/${gameCode}`);
  if (!(again && remembers(game))) press(mine, gameCode ? game.join : game.create, () => frame === mine);
}
// 房主的遊戲開好房間後，把房號傳給大家
setInterval(() => {
  if (!room?.hosting || !frame) return;
  let code = null;
  try { code = GAMES[room.state.game].code(frame.contentWindow); } catch { return; }
  if (!code || code === room.state.gameCode) return;
  playing.code = code;
  store.set(sessionStorage, ROUND, `${room.state.round}/${code}`);
  room.setGameCode(code);
}, 400);

/* ---------- 畫面 ---------- */

function render() {
  const s = room?.state;
  const inRoom = !!room?.you;
  const inGame = !!(inRoom && s.game);
  if (inGame) { if (playing?.round !== s.round || playing.code !== s.gameCode) openGame(); } else closeGame();
  if (!inGame) picking = false;
  body.classList.toggle('room', inRoom);
  body.classList.toggle('host', !!room?.hosting);
  body.classList.toggle('playing', inGame && !picking);
  body.classList.toggle('picking', picking);
  const invited = !inRoom && cleanCode(location.hash.slice(1));
  $('create').textContent = invited ? `加入房間 ${invited}` : '開房間';
  $('byCode').hidden = !!invited;
  const crowd = JSON.stringify(inRoom ? [room.you, s.members.map((m) => [m.id, m.name, m.look])] : 0);
  if (crowd !== render.crowd) { // 有變才重畫，動作才不會一直重來
    render.crowd = crowd;
    $('people').replaceChildren(...(inRoom ? s.members.map((m, i) => person(m, i === 0))
      : [0, 2, 3, 1].map((n, i) => { const li = el('li', 'folk'); li.style.setProperty('--d', `${-i * 0.6}s`); li.append(folkPic(n)); return li; })));
  }
  if (inRoom) {
    $('roomCode').textContent = room.code;
    $('count').textContent = `${s.members.length} 人`;
    $('switch').textContent = picking ? '回到遊戲' : '換遊戲';
    $('hint').textContent = room.hosting
      ? (picking ? '選了新的遊戲，大家會一起換過去，目前這局會結束' : '點一款遊戲，房間裡的人會一起進去')
      : '點你想玩的遊戲讓大家知道，房主選好後會自動帶你進去';
  } else $('hint').textContent = invited ? '輸入名字就能加入朋友的房間' : '開房間找朋友，換遊戲不用重新加入';
  for (const a of document.querySelectorAll('.game')) {
    const votes = inRoom ? s.members.filter((m) => m.wish === a.dataset.game) : [];
    const box = a.querySelector('.votes');
    box.replaceChildren(...votes.map((m) => folkPic(m.look)));
    box.title = votes.length ? `${votes.map((m) => m.name).join('、')}想玩` : '';
    a.classList.toggle('mine', inRoom && room.me?.wish === a.dataset.game);
    a.querySelector('.go').textContent = !inRoom ? '直接進入' : room.hosting ? '一起玩' : room.me?.wish === a.dataset.game ? '已選' : '想玩';
  }
}

for (const a of document.querySelectorAll('.game')) a.addEventListener('click', (e) => {
  if (!room?.you) return; // 沒有房間時就是一般連結
  e.preventDefault();
  if (room.hosting) { picking = false; room.pick(a.dataset.game); } else room.wish(room.me?.wish === a.dataset.game ? null : a.dataset.game);
});
$('enter').addEventListener('submit', (e) => {
  e.preventDefault();
  const invited = cleanCode(location.hash.slice(1));
  if (invited) open({ code: invited }); else open({ code: newCode(), host: true });
});
const joinTyped = () => { const code = cleanCode($('code').value); if (code.length === 5) open({ code }); else toast('房號是 5 個英文或數字'); };
$('join').addEventListener('click', joinTyped);
$('code').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); joinTyped(); } });
$('leave').addEventListener('click', leave);
$('switch').addEventListener('click', () => { picking = !picking; render(); });
$('again').addEventListener('click', openGame);
$('invite').addEventListener('click', async () => {
  const url = `${location.origin}/index.html#${room.code}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: '遊戲廳', text: `來玩遊戲，房號 ${room.code}`, url }); } catch { /* 使用者取消 */ } return; }
  try { await navigator.clipboard.writeText(url); toast('邀請連結已複製，貼給朋友就能加入'); } catch { toast(url); }
});
addEventListener('hashchange', () => { if (!room) render(); });

/* ---------- 安裝成 App ---------- */

// 能直接跳安裝視窗的瀏覽器就直接跳，其他的告訴使用者按哪裡
const ua = navigator.userAgent;
const howTo = /Line\/|FBA[NV]|Instagram/.test(ua) ? '這裡不能安裝，請用 Chrome 或 Safari 打開這個網址'
  : /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? '按瀏覽器的「分享」，再選「加入主畫面」'
  : /SamsungBrowser/.test(ua) ? '按瀏覽器選單的「新增頁面至」，再選「主螢幕」'
  : /Macintosh.*Version\/.*Safari/.test(ua) ? '按上方選單的「檔案」，再選「加入 Dock」' : '';
const showInstall = () => { $('install').hidden = matchMedia('(display-mode: standalone)').matches || !(window.installPrompt || howTo); };
addEventListener('installable', showInstall);
addEventListener('appinstalled', () => { window.installPrompt = null; $('install').hidden = true; });
$('install').addEventListener('click', async () => {
  const ask = window.installPrompt;
  if (!ask) { toast(howTo); return; }
  window.installPrompt = null; // 每個通知只能用一次，取消後瀏覽器會再給新的
  await ask.prompt();
  showInstall();
});
showInstall();
navigator.serviceWorker?.register('/sw.js', { scope: '/index.html' }).catch(() => {});

const saved = store.get(sessionStorage, HERE);
const invited = cleanCode(location.hash.slice(1));
if (saved && Date.now() - saved.at < 6 * 3600e3 && (!invited || invited === saved.code)) open({ code: saved.code, host: saved.host, saved });
render();
