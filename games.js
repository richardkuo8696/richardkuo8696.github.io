// 大廳和各遊戲之間的約定都寫在這裡。遊戲本身不知道大廳存在，也不需要為大廳改程式。
//
// url      遊戲的網址，必須和大廳同一個網域，大廳才讀得到房號
// name     大家平常叫的名字
// line、who、color、focus  唸給螢幕報讀聽的介紹、人數、底色、圖片對準的位置；圖片放 img/<遊戲代號>.webp
// link     用房號組出邀請連結，和遊戲自己「分享連結」給的一樣
// code     從正在玩的視窗讀出房號，還沒開好房間時回傳 null
// create   房主開房要依序按的按鈕文字，大廳會代按；同一步有幾種寫法就放成陣列。文字對不上時，房主自己按也可以
// join     來賓加入要按的按鈕文字，同上
// saved    這個分頁記住的房間，換新的一局時要清掉，否則遊戲會跑回上一間
// resumes  重新整理後，分頁裡有這筆紀錄遊戲就會自己回到房間，不用代按；不會自己回去的寫 null
// setName  把大廳的名字填進遊戲記住名字的地方
const read = (area, key) => { try { return JSON.parse(area.getItem(key)); } catch { return null; } };
const merge = (key, patch) => { try { localStorage.setItem(key, JSON.stringify({ ...read(localStorage, key), ...patch })); } catch { /* 無痕模式 */ } };
/** 房號是 4 位數字；更新前開的房間還是舊的長房號，也要認得 */
const hash = (win, start = '#') => (win.location.hash.startsWith(start) ? /^\w{4,}$/.exec(win.location.hash.slice(start.length))?.[0] ?? null : null);

export const GAMES = {
  'taiwan-tycoon': {
    name: '大富翁', url: '/taiwan-tycoon/',
    line: '買地蓋樓收過路費', who: '2–10', color: '#17464b', focus: '50% 50%',
    link: (c) => `#${c}`, code: (win) => hash(win),
    create: ['開房間，找朋友玩'], join: ['加入房間'],
    saved: ['tycoon.session'], resumes: 'tycoon.session',
    setName: (n) => { try { localStorage.setItem('tycoon.name', n); } catch { /* 無痕模式 */ } },
  },
  'witch-town': {
    name: '女巫鎮', url: '/witch-town/',
    line: '找出躲在朋友裡的女巫', who: '4–12', color: '#3a2152', focus: '50% 45%',
    link: (c) => `#${c}`, code: (win) => hash(win),
    create: ['和朋友玩', '開新房間'], join: ['進去'],
    saved: ['wt-room'], resumes: null,
    setName: (n) => merge('witch-town', { name: n }),
  },
  'avalon-village': {
    name: '阿瓦隆', url: '/avalon-village/',
    line: '組隊出任務，揪出壞人', who: '5–10', color: '#24510f', focus: '50% 45%',
    link: (c) => `#r=${c}`, code: (win) => hash(win, '#r='),
    create: ['開房間'], join: ['進村'],
    saved: [], resumes: null,
    setName: (n) => merge('avl-me', { avatar: read(localStorage, 'avl-me')?.avatar ?? Math.floor(Math.random() * 10), name: n }),
  },
  'eclipse-village': {
    name: '狼人', url: '/eclipse-village/',
    line: '一個晚上，找出藏在村裡的狼人', who: '3–12', color: '#1b2160', focus: '50% 45%',
    link: (c) => `#${c}`, code: (win) => read(win.sessionStorage, 'eclipse-village:session')?.code ?? null,
    create: ['開房間'], join: [['進村', '加入']],
    saved: ['eclipse-village:session'], resumes: 'eclipse-village:session',
    // 教學動畫會蓋住開房間的按鈕，大家就一直等；從大廳進去時先跳過，遊戲的「怎麼玩」裡還看得到
    setName: (n) => {
      merge('eclipse-village:profile', { name: n });
      try { localStorage.setItem('eclipse-village:intro-seen', JSON.stringify([...new Set([...(read(localStorage, 'eclipse-village:intro-seen') ?? []), 'short'])])); } catch { /* 無痕模式 */ }
    },
  },
  'istanbul-nights': {
    name: '伊斯坦堡', url: '/istanbul-nights/',
    line: '進貨賣貨，搶先點亮你的店', who: '2–6', color: '#4a1d4f', focus: '40% 50%',
    link: (c) => `?room=${c}`, code: (win) => /[?&]room=(\d{4,})/.exec(win.location.search)?.[1] ?? null,
    create: ['開房間'], join: ['加入'],
    saved: ['ist-room', 'ist-join'], resumes: 'ist-room',
    setName: (n) => merge('istanbul-lamps', { name: n }),
  },
  'monsoon-wharf': {
    name: '馬尼拉', url: '/monsoon-wharf/',
    line: '派人押船，賭哪艘先進港', who: '2–6', color: '#1d5a50', focus: '50% 50%',
    link: (c) => `#${c}`, code: (win) => hash(win),
    create: [['開房間', '和家人一起玩']], join: ['加入'],
    saved: ['wharf.session'], resumes: 'wharf.session',
    setName: (n) => { try { localStorage.setItem('wharf.name', n); } catch { /* 無痕模式 */ } },
  },
};

export function forget(game) {
  for (const key of game.saved) try { sessionStorage.removeItem(key); } catch { /* 無痕模式 */ }
}
export function remembers(game) {
  return !!(game.resumes && read(sessionStorage, game.resumes));
}

// 真人按得到才算數：遊戲還在載入時，按鈕會被載入畫面蓋住，這時代按會讓遊戲出錯
function reachable(b) {
  const r = b.getBoundingClientRect();
  return !b.disabled && r.width > 0 && b.contains(b.ownerDocument.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
}

/** 依序代按按鈕。按不到就停手，畫面留在原地讓玩家自己按。 */
export function press(frame, labels, alive) {
  const until = Date.now() + 40000;
  let step = 0;
  const timer = setInterval(() => {
    if (!alive() || Date.now() > until || step >= labels.length) return clearInterval(timer);
    let buttons;
    try { buttons = [...frame.contentDocument.querySelectorAll('button')]; } catch { return; }
    const hit = buttons.find((b) => reachable(b) && [labels[step]].flat().some((t) => `${b.getAttribute('aria-label') ?? ''} ${b.textContent}`.includes(t)));
    if (hit) { step++; hit.click(); }
  }, 300);
}
