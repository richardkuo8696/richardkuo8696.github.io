// 帶著和自己一樣的 ?t= 去拿另外兩個檔案，三個檔案才會是同一版
const fresh = new URL(import.meta.url).search;
const [{ GAMES, forget, press, remembers }, { HallRoom, cleanCode, invitedCode, newCode }] = await Promise.all([import(`./games.js${fresh}`), import(`./room.js${fresh}`)]);

// 頁面結構和程式要成對。改了 index.html 的元素或樣式名稱時，兩邊的數字一起加一；對不上就重新拿一次頁面
const UI = '6';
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
const PERSON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4"/><path d="M4.5 20.5c.6-4.2 3.5-6.5 7.5-6.5s6.9 2.3 7.5 6.5"/></svg>';
const CHECK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
function picture(id) {
  const box = el('div', 'pic');
  box.style.setProperty('--c', GAMES[id].color); box.style.setProperty('--p', GAMES[id].focus);
  box.append(pic(`img/${id}.webp`));
  return box;
}
$('games').append(...Object.entries(GAMES).map(([id, g]) => {
  const a = el('a', 'game'), box = picture(id), name = el('div', 'name');
  a.href = g.url; a.dataset.game = id; a.title = g.line; a.setAttribute('aria-label', `${g.name}，${g.line}，${g.who} 人`);
  box.append(el('div', 'votes'));
  name.append(el('h2', '', g.name), el('div', 'who'));
  a.append(box, name);
  return a;
}));

// 每個人一個顏色，點自己的可以換
const COLORS = ['#ff9f80', '#ffd34d', '#8ce0a8', '#7fd0f5', '#c3a6ff', '#ff9ec7', '#ffb84d', '#c5e36b', '#6fdcd0', '#9db4ff', '#f0a6e8', '#e6cfa8'];
function dot(m, tag = 'span') {
  const d = el(tag, 'dot', [...m.name][0]);
  d.style.setProperty('--c', COLORS[m.look] ?? COLORS[0]);
  return d;
}
const CROWN = '<svg viewBox="0 0 34 26" aria-hidden="true"><path d="M4 22 2 6l8 6 7-10 7 10 8-6-2 16z" fill="#ffd34d"/></svg>';
function person(m, host) {
  const me = m.id === room.you, li = el('li', `folk${me ? ' me' : ''}`);
  if (host) { li.insertAdjacentHTML('afterbegin', CROWN); li.title = '房主'; }
  const d = dot(m, me ? 'button' : 'span');
  if (me) {
    d.type = 'button'; d.title = '換顏色'; d.setAttribute('aria-label', '換顏色');
    d.addEventListener('click', () => { const next = (m.look + 1) % COLORS.length; store.set(localStorage, LOOK, next); room.dress(next); });
  }
  li.append(d, el('b', '', m.name));
  return li;
}

let room = null;
let frame = null;
let playing = null; // 目前視窗裡是哪一局、哪個房號
let picking = false;

$('name').value = store.get(localStorage, NAME) ?? '';
const nameNow = () => { const n = $('name').value.trim(); store.set(localStorage, NAME, n); return n || '旅客'; };

function lookNow() { let n = store.get(localStorage, LOOK); if (!COLORS[n]) store.set(localStorage, LOOK, n = Math.floor(Math.random() * COLORS.length)); return n; }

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
/** 遊戲載入好之前，先擋一張有圖和名字的畫面 */
function curtain(id, text = '') {
  const w = $('wait');
  w.className = ''; w.hidden = false;
  w.replaceChildren(picture(id), el('h2', '', GAMES[id].name), el('p', '', text));
}

function openGame() {
  const { round, game: id, gameCode } = room.state;
  const game = GAMES[id];
  closeGame();
  if (!game) return;
  const again = store.get(sessionStorage, ROUND) === `${round}/${gameCode}`; // 重新整理後回到同一局
  if (!again) forget(game);
  if (!gameCode && !room.hosting) { playing = { round, code: null }; curtain(id, '等房主開好房間'); return; }
  game.setName(room.name);
  const mine = frame = document.createElement('iframe');
  mine.title = game.name;
  mine.allow = 'microphone; camera; autoplay; fullscreen; screen-wake-lock; clipboard-write; web-share';
  mine.src = game.url + (gameCode ? game.link(gameCode) : '');
  curtain(id);
  mine.addEventListener('load', () => { mine.contentWindow?.focus(); for (const t of ['focusin', 'focusout']) mine.contentDocument?.addEventListener(t, () => setTimeout(typing, 50)); if (frame === mine) $('wait').className = 'open'; });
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

// 手機鍵盤只會蓋住畫面，不會讓遊戲視窗變小，遊戲自己也不知道。打字的地方被蓋到時，把整個遊戲往上推到看得見
const view = window.visualViewport;
function typing() {
  if (!frame) return;
  let box = null;
  try { const a = frame.contentDocument.activeElement; if (a?.matches('input:not([type=checkbox]):not([type=range]), textarea')) box = (a.closest('form') ?? a).getBoundingClientRect(); } catch { /* 遊戲還在載入 */ }
  const area = $('game').getBoundingClientRect(), bottom = view.offsetTop + view.height;
  const hidden = box && innerHeight - view.height * view.scale > 100 ? area.top + box.bottom + 10 - bottom : 0;
  frame.style.transform = hidden > 0 ? `translateY(${-Math.round(hidden)}px)` : '';
}
view?.addEventListener('resize', typing);
view?.addEventListener('scroll', typing);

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
  const invited = !inRoom && invitedCode(location.hash);
  $('create').textContent = invited ? `加入 ${invited}` : '開房間';
  $('byCode').hidden = !!invited;
  $('people').replaceChildren(...(inRoom ? s.members.map((m, i) => person(m, i === 0)) : []));
  if (inRoom) {
    $('roomCode').textContent = room.code;
    $('count').innerHTML = `${PERSON} ${s.members.length}`;
    $('invite').setAttribute('aria-label', `邀請朋友，房號 ${room.code}`);
    $('switch').textContent = picking ? '回到遊戲' : '換遊戲';
    $('hint').textContent = room.hosting
      ? (picking ? '選了新遊戲，這局就會結束' : '選一款遊戲，大家一起進去')
      : '點你想玩的，等房主選';
  } else $('hint').textContent = '';
  for (const a of document.querySelectorAll('.game')) {
    const votes = inRoom ? s.members.filter((m) => m.wish === a.dataset.game) : [];
    const box = a.querySelector('.votes');
    box.replaceChildren(...votes.map((m) => dot(m)));
    box.title = votes.length ? `${votes.map((m) => m.name).join('、')}想玩` : '';
    const mine = inRoom && room.me?.wish === a.dataset.game;
    a.classList.toggle('mine', mine);
    a.querySelector('.who').innerHTML = `${mine ? CHECK : PERSON}${GAMES[a.dataset.game].who}`;
  }
}

for (const a of document.querySelectorAll('.game')) a.addEventListener('click', (e) => {
  if (!room?.you) return; // 沒有房間時就是一般連結
  e.preventDefault();
  if (room.hosting) { picking = false; room.pick(a.dataset.game); } else room.wish(room.me?.wish === a.dataset.game ? null : a.dataset.game);
});
$('enter').addEventListener('submit', (e) => {
  e.preventDefault();
  const invited = invitedCode(location.hash);
  if (invited) open({ code: invited }); else open({ code: newCode(), host: true });
});
const joinTyped = () => { const code = cleanCode($('code').value); if (code.length === 4) open({ code }); else toast('房號是 4 位數字'); };
$('join').addEventListener('click', joinTyped);
$('code').addEventListener('input', () => { const c = $('code'); c.value = cleanCode(c.value); if (c.value.length === 4) { c.blur(); joinTyped(); } });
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
const invited = invitedCode(location.hash);
if (saved && Date.now() - saved.at < 6 * 3600e3 && (!invited || invited === saved.code)) open({ code: saved.code, host: saved.host, saved });
render();
