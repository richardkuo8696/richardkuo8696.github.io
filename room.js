// 大廳的房間。第一位（房主）的瀏覽器保管狀態，其他人連到他；房主不見了就由下一位接手，房號不變。
const PREFIX = 'game-hall-v1-';
const LOST = 20000;   // 這麼久沒消息就當作斷線
const RETURN = 9000;  // 房主沒道別就消失時，先等他重新整理回來
export const MAX = 12;
const LOOKS = 12;     // 角色數量，和 main.js 的 FOLK 一樣多

/** 房號是 4 位數字，第一位不會是 0 */
export const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 9000 + 1000);
export const cleanCode = (s) => String(s ?? '').replace(/\D/g, '').slice(0, 4);
/** 邀請連結裡的房號，格式不對就當作沒有 */
export const invitedCode = (hash) => /^#(\d{4})$/.exec(hash)?.[1] ?? '';
const cleanName = (s) => [...String(s ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 8).join('') || '旅客';
const cleanLook = (n) => (Number.isInteger(n) && n >= 0 && n < LOOKS ? n : 0);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class HallRoom extends EventTarget {
  constructor({ code, name, pid, state, look = 0 }) {
    super();
    this.code = code; this.name = cleanName(name); this.pid = pid; this.look = look;
    this.state = state ?? { round: null, game: null, gameCode: null, members: [] };
    this.hosting = false; this.you = null; this.closed = false;
    this.links = new Map(); // 房主端：conn -> 成員
    this.timer = setInterval(() => this.#beat(), 4000);
  }

  #emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  #peer(id) {
    return new Promise((resolve, reject) => {
      const peer = id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 });
      const stop = (e) => { clearTimeout(timer); peer.destroy(); reject(e); };
      const timer = setTimeout(() => stop({ type: 'timeout' }), 12000);
      peer.once('error', stop);
      peer.once('open', () => { clearTimeout(timer); peer.off('error', stop); peer.on('error', () => {}); resolve(peer); });
    });
  }
  /** 和配對伺服器斷線不影響已經連上的人，慢慢接回去就好 */
  #keep(peer) {
    peer.on('disconnected', () => setTimeout(() => { if (this.peer === peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
  }

  /* ---------- 房主 ---------- */

  async host() {
    const peer = await this.#peer(PREFIX + this.code);
    if (this.closed) return peer.destroy();
    this.#drop();
    this.peer = peer; this.hosting = true;
    this.#keep(peer);
    peer.on('connection', (conn) => this.#accept(conn));
    peer.on('error', (e) => { if (e.type === 'unavailable-id' && this.peer === peer) { this.#drop(); this.#recover(0); } }); // 別人已經接手
    this.self = { id: 1, name: this.name, look: this.look, wish: this.self?.wish ?? null };
    this.nextId = 2;
    this.#sync();
  }
  #accept(conn) {
    let me = null;
    conn.seen = Date.now();
    conn.on('data', (m) => {
      if (!m || typeof m !== 'object' || !this.hosting) return;
      conn.seen = Date.now();
      if (m.t === 'hello' && !me) {
        const pid = String(m.pid ?? '');
        for (const [old, who] of this.links) if (who.pid === pid) { old.send({ t: 'end', why: 'moved' }); this.links.delete(old); }
        if (this.links.size + 1 >= MAX) { conn.send({ t: 'end', why: 'full' }); return; }
        me = { id: this.nextId++, pid, name: cleanName(m.name), look: cleanLook(m.look), wish: null };
        const taken = new Set([this.self, ...this.links.values()].map((x) => x.look));
        for (let k = 0; k < LOOKS && taken.has(me.look); k++) me.look = (me.look + 1) % LOOKS; // 剛進來時不和別人撞角色
        this.links.set(conn, me);
        this.#sync();
      } else if (m.t === 'wish' && me) { me.wish = typeof m.game === 'string' ? m.game.slice(0, 40) : null; this.#sync(); }
      else if (m.t === 'look' && me) { me.look = cleanLook(m.look); this.#sync(); }
      else if (m.t === 'bye') gone();
    });
    const gone = () => { if (this.links.delete(conn)) this.#sync(); conn.close(); };
    conn.on('close', gone);
    conn.on('error', gone);
  }
  #sync() {
    const show = ({ id, name, look, wish }) => ({ id, name, look, wish });
    this.state = { ...this.state, members: [this.self, ...this.links.values()].map(show) };
    this.you = 1;
    for (const [conn, who] of this.links) if (conn.open) conn.send({ t: 'state', state: this.state, you: who.id });
    this.#emit('state');
  }
  pick(game) {
    if (!this.hosting) return;
    this.self.wish = null;
    for (const who of this.links.values()) who.wish = null;
    this.state = { ...this.state, game, gameCode: null, round: game && crypto.randomUUID() };
    this.#sync();
  }
  setGameCode(code) {
    if (!this.hosting || !code || code === this.state.gameCode) return;
    this.state = { ...this.state, gameCode: code };
    this.#sync();
  }

  /* ---------- 來賓 ---------- */

  async join() {
    const peer = await this.#peer();
    if (this.closed) return peer.destroy();
    this.#drop();
    this.peer = peer;
    this.#keep(peer);
    await new Promise((resolve, reject) => {
      const conn = this.conn = peer.connect(PREFIX + this.code, { reliable: true });
      const timer = setTimeout(() => reject({ type: 'timeout' }), 12000);
      peer.on('error', (e) => { if (e.type === 'peer-unavailable') { clearTimeout(timer); reject(e); } });
      conn.on('open', () => conn.send({ t: 'hello', name: this.name, pid: this.pid, look: this.look }));
      conn.on('data', (m) => {
        if (this.conn !== conn || !m) return;
        this.heard = Date.now();
        if (m.t === 'state') { clearTimeout(timer); this.state = m.state; this.you = m.you; this.#emit('state'); resolve(); }
        else if (m.t === 'end') { clearTimeout(timer); reject({ type: m.why }); this.end(m.why); }
        else if (m.t === 'bye') this.#lost(true);
      });
      conn.on('close', () => { if (this.conn === conn) this.#lost(false); });
    });
  }
  #lost(goodbye) {
    if (this.closed || this.recovering || !this.you) return;
    this.#recover(goodbye ? 0 : RETURN);
  }
  /** 先找房主，找不到就照順序接手 */
  async #recover(patience) {
    this.recovering = true;
    this.#emit('lost');
    const order = Math.max(0, this.state.members.findIndex((m) => m.id === this.you) - 1);
    const claimAt = Date.now() + patience + order * 3000;
    this.#drop();
    if (Date.now() >= claimAt) { // 房主道別了而且輪到我：等房號釋出就直接接手
      await wait(700);
      if (!this.closed) try { await this.host(); } catch { /* 改走下面的流程 */ }
    }
    while (!this.closed && !this.hosting) {
      try { await this.join(); break; } catch { this.#drop(); }
      if (this.closed) return;
      if (Date.now() >= claimAt) try { await this.host(); break; } catch { /* 有人先接手了，再去找他 */ }
      await wait(1200);
    }
    this.recovering = false;
  }

  wish(game) {
    if (this.hosting) { this.self.wish = game; this.#sync(); } else if (this.conn?.open) this.conn.send({ t: 'wish', game });
  }
  /** 換角色 */
  dress(look) {
    this.look = look;
    if (this.hosting) { this.self.look = look; this.#sync(); } else if (this.conn?.open) this.conn.send({ t: 'look', look });
  }
  get me() { return this.state.members.find((m) => m.id === this.you); }

  #beat() {
    const now = Date.now();
    if (this.hosting) {
      let gone = false;
      for (const [conn] of this.links) if (now - conn.seen > LOST) { this.links.delete(conn); conn.close(); gone = true; } else if (conn.open) conn.send({ t: 'ping' });
      if (gone) this.#sync();
    } else if (this.conn?.open) {
      this.conn.send({ t: 'ping' });
      if (now - this.heard > LOST) this.#lost(false);
    }
  }
  #drop() {
    const { peer } = this;
    this.peer = this.conn = null; this.hosting = false; this.links.clear();
    peer?.destroy();
  }
  end(why) { if (this.closed) return; this.closed = true; clearInterval(this.timer); this.#drop(); this.#emit('end', why); }
  async leave() {
    for (const conn of this.links.keys()) if (conn.open) conn.send({ t: 'bye' });
    if (this.conn?.open) this.conn.send({ t: 'bye' });
    this.closed = true;
    clearInterval(this.timer);
    await wait(250); // 讓道別送出去
    this.#drop();
  }
}
