// 大廳和各遊戲之間的約定都寫在這裡。遊戲本身不知道大廳存在，也不需要為大廳改程式。
//
// url      遊戲的網址，必須和大廳同一個網域，大廳才讀得到房號
// line、who、talk、color、focus  選單上的介紹、人數、通話方式、底色、圖片對準的位置；圖片放 img/<遊戲代號>.webp
// link     用房號組出邀請連結，和遊戲自己「分享連結」給的一樣
// code     從正在玩的視窗讀出房號，還沒開好房間時回傳 null
// create   房主開房要依序按的按鈕文字，大廳會代按；文字對不上時，房主自己按也可以
// join     來賓加入要按的按鈕文字，同上
// saved    這個分頁記住的房間，換新的一局時要清掉，否則遊戲會跑回上一間
// resumes  重新整理後遊戲會不會自己回到房間；會的話就不代按
// setName  把大廳的名字填進遊戲記住名字的地方
const read = (area, key) => { try { return JSON.parse(area.getItem(key)); } catch { return null; } };
const merge = (key, patch) => { try { localStorage.setItem(key, JSON.stringify({ ...read(localStorage, key), ...patch })); } catch { /* 無痕模式 */ } };
const hash = (win, pattern) => pattern.exec(win.location.hash)?.[1] ?? null;

export const GAMES = {
  'taiwan-tycoon': {
    name: '環島大亨', url: '/taiwan-tycoon/',
    line: '大富翁。繞台灣買地蓋樓收過路費', who: '最多 6 人', talk: '可語音', color: '#17464b', focus: '50% 30%',
    link: (c) => `#${c}`, code: (win) => hash(win, /^#([A-Z0-9]{5})$/),
    create: ['開房間，找朋友玩'], join: ['加入房間'],
    saved: ['tycoon.session'], resumes: true,
    setName: (n) => { try { localStorage.setItem('tycoon.name', n); } catch { /* 無痕模式 */ } },
  },
  'witch-town': {
    name: '女巫鎮', url: '/witch-town/',
    line: '找出躲在朋友裡的女巫', who: '4 到 12 人', talk: '可語音和視訊', color: '#3a2152', focus: '50% 45%',
    link: (c) => `#${c}`, code: (win) => hash(win, /^#(\d{6})$/),
    create: ['和朋友玩', '開新房間'], join: ['進去'],
    saved: ['wt-room'], resumes: false,
    setName: (n) => merge('witch-town', { name: n }),
  },
  'avalon-village': {
    name: '阿瓦隆', url: '/avalon-village/',
    line: '組隊出任務，揪出混進隊伍的壞人', who: '5 到 10 人', talk: '可語音和視訊', color: '#24510f', focus: '50% 45%',
    link: (c) => `#r=${c}`, code: (win) => hash(win, /^#r=([a-z2-9]{6,12})$/),
    create: ['開房間'], join: ['進村'],
    saved: [], resumes: false,
    setName: (n) => merge('avl-me', { avatar: read(localStorage, 'avl-me')?.avatar ?? Math.floor(Math.random() * 10), name: n }),
  },
  'eclipse-village': {
    name: '月蝕村', url: '/eclipse-village/',
    line: '狼人殺。一個晚上，找出藏在村裡的狼人', who: '最多 12 人', talk: '可語音和視訊', color: '#1b2160', focus: '50% 45%',
    link: (c) => `#${c}`, code: (win) => read(win.sessionStorage, 'eclipse-village:session')?.code ?? null,
    create: ['開房間'], join: ['進村'],
    saved: ['eclipse-village:session'], resumes: true,
    setName: (n) => merge('eclipse-village:profile', { name: n }),
  },
};

export function forget(game) {
  for (const key of game.saved) try { sessionStorage.removeItem(key); } catch { /* 無痕模式 */ }
}
export function remembers(game) {
  return game.resumes && game.saved.some((key) => read(sessionStorage, key));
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
    const hit = buttons.find((b) => reachable(b) && `${b.getAttribute('aria-label') ?? ''} ${b.textContent}`.includes(labels[step]));
    if (hit) { step++; hit.click(); }
  }, 300);
}
