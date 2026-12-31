/* ==========================================================
   梁未安个人小站 · 在线版  app.js
   数据：Supabase（游客只读，作者登录后才能写）
   ========================================================== */

/* 👉 在这里填你自己的 Supabase 配置（创建项目后 Project Settings → API） */
const SUPABASE_URL = 'https://你的项目id.supabase.co';
const SUPABASE_ANON_KEY = '你的anon-public-key';
/* 作者允许写的用户邮箱（留空=任何登录用户都能写，建议填自己的邮箱） */
const AUTHOR_EMAIL = '';

/* ===== 本地兜底：未配置 Supabase 时用 localStorage，保证页面一定能跑 ===== */
const USE_LOCAL = SUPABASE_URL.includes('你的项目id');
const sb = (window.supabase && !USE_LOCAL)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uuid = () => 'p' + Date.now() + Math.random().toString(36).slice(2, 6);
function toast(t) { const el = $('toast'); el.textContent = t; clearTimeout(el._t); el._t = setTimeout(() => el.textContent = '', 1800); }

const DEF_SET = { siteName: '梁未安', heroName: '梁未安', heroSign: '慢慢来，一切都来得及', heroDesc: '这是梁未安的小小角落。', noteTitle: '碎碎念' };
const DEF_GRID = [
  { icon: '🌿', text: '生活' }, { icon: '📷', text: '照片' }, { icon: '🎧', text: '音乐' },
  { icon: '📚', text: '读书' }, { icon: '✍️', text: '随笔' }, { icon: '💭', text: '想法' },
  { icon: '🍰', text: '美食' }, { icon: '🌙', text: '晚安' }, { icon: '💌', text: '联系' }
];

/* ================= 存储适配层 ================= */
const Store = {
  async getState() {
    if (!sb) {
      const raw = localStorage.getItem('lwa_online');
      return raw ? JSON.parse(raw) : { settings: {}, posts: [], notes: [], grid: DEF_GRID, music: {}, messages: [], favs: [] };
    }
    const [s, p, n, g, m, msg] = await Promise.all([
      sb.from('site_settings').select('*').limit(1).maybeSingle(),
      sb.from('posts').select('*').order('created_at', { ascending: false }),
      sb.from('notes').select('*').order('created_at', { ascending: false }),
      sb.from('grid').select('*').order('idx'),
      sb.from('music').select('*').limit(1).maybeSingle(),
      sb.from('messages').select('*').order('created_at', { ascending: false }).limit(100)
    ]);
    return {
      settings: Object.assign({}, DEF_SET, Store.mapSet(s.data)),
      posts: p.data || [], notes: (n.data || []).map(x => ({ id: x.id, text: x.text })),
      grid: (g.data && g.data.length) ? g.data : DEF_GRID,
      music: m.data || {}, messages: msg.data || [], favs: []
    };
  },
  mapSet(r) { if (!r) return {}; return { siteName: r.site_name, heroName: r.hero_name, heroSign: r.hero_sign, heroDesc: r.hero_desc, noteTitle: r.note_title }; },
  async addPost(d) {
    if (!sb) return localPush('posts', d);
    return sb.from('posts').insert([d]).select().single();
  },
  async updPost(id, d) {
    if (!sb) return localUpd('posts', id, d);
    return sb.from('posts').update(d).eq('id', id);
  },
  async delPost(id) {
    if (!sb) { let s = this._l(); s.posts = s.posts.filter(p => p.id !== id); localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    return sb.from('posts').delete().eq('id', id);
  },
  async saveSettings(d) {
    if (!sb) { let s = this._l(); s.settings = d; localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    const { data } = await sb.from('site_settings').select('id').limit(1).maybeSingle();
    const r = { site_name: d.siteName, hero_name: d.heroName, hero_sign: d.heroSign, hero_desc: d.heroDesc, note_title: d.noteTitle };
    return data ? sb.from('site_settings').update(r).eq('id', data.id) : sb.from('site_settings').insert([r]);
  },
  async saveGrid(arr) {
    if (!sb) { let s = this._l(); s.grid = arr; localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    await sb.from('grid').delete().neq('idx', -1);
    return sb.from('grid').insert(arr.map((c, i) => ({ idx: i, icon: c.icon, text: c.text, img: c.img || '', link: c.link || '' })));
  },
  async saveMusic(d) {
    if (!sb) { let s = this._l(); s.music = d; localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    const { data } = await sb.from('music').select('id').limit(1).maybeSingle();
    return data ? sb.from('music').update(d).eq('id', data.id) : sb.from('music').insert([d]);
  },
  async addNote(t) {
    if (!sb) { let s = this._l(); s.notes.push({ text: t }); localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    return sb.from('notes').insert([{ text: t }]);
  },
  async delNote(id) {
    if (!sb) { let s = this._l(); s.notes = s.notes.filter(n => n.id !== id); localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    return sb.from('notes').delete().eq('id', id);
  },
  async addMsg(d) {
    if (!sb) { let s = this._l(); s.messages.unshift(d); localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    return sb.from('messages').insert([d]);
  },
  async delMsg(id) {
    if (!sb) { let s = this._l(); s.messages = s.messages.filter(m => m.id !== id); localStorage.setItem('lwa_online', JSON.stringify(s)); return; }
    return sb.from('messages').delete().eq('id', id);
  },
  _l() { return JSON.parse(localStorage.getItem('lwa_online') || '{"settings":{},"posts":[],"notes":[],"grid":[],"music":{},"messages":[]}'); }
};
function localPush(k, d) { const s = Store._l(); d.id = uuid(); (s[k] = s[k] || []).unshift(d); localStorage.setItem('lwa_online', JSON.stringify(s)); return { data: d }; }
function localUpd(k, id, d) { const s = Store._l(); const o = (s[k] || []).find(x => x.id === id); if (o) Object.assign(o, d); localStorage.setItem('lwa_online', JSON.stringify(s)); }

/* ================= 状态 & 导航 ================= */
let DB = { settings: {}, posts: [], notes: [], grid: DEF_GRID, music: {}, messages: [], favs: [] };
let USER = null;
let curCat = '全部', listCat = '全部', editingCell = -1;

const TABS = [['home', '🏠', '首页'], ['grid', '▦', '格子'], ['list', '☰', '列表'], ['music', '🎵', '音乐'], ['fav', '♡', '收藏'], ['msg', '✉', '留言'], ['author', '☺', '我的']];
function buildNav() {
  $('nav').innerHTML = TABS.map(([id, ic, tx]) => `<button data-go="${id}"><i>${ic}</i>${tx}</button>`).join('');
  $('nav').onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); };
}
function go(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === id));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.go === id));
  window.scrollTo(0, 0);
  ({ home: renderHome, grid: renderGrid, list: renderList, music: renderMusic, fav: renderFav, msg: renderMsg, author: renderAuthor }[id] || renderHome)();
}
const canWrite = () => USER && (!AUTHOR_EMAIL || USER.email === AUTHOR_EMAIL);

/* ================= 首页 ================= */
async function renderHome() {
  const s = DB.settings;
  $('siteName').textContent = s.siteName || '梁未安';
  $('heroName').textContent = s.heroName || '梁未安';
  $('heroSign').textContent = s.heroSign || '';
  $('heroDesc').textContent = s.heroDesc || '';
  $('noteTitle').textContent = s.noteTitle || '碎碎念';
  const cats = ['全部', ...Array.from(new Set(DB.posts.map(p => p.cat).filter(Boolean)))];
  $('filters').innerHTML = cats.map(c => `<button data-cat="${esc(c)}" class="${c === curCat ? 'on' : ''}">${esc(c)}</button>`).join('');
  $('filters').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { curCat = b.dataset.cat; renderHome(); } };
  const list = DB.posts.filter(p => curCat === '全部' || p.cat === curCat)
    .sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.date).localeCompare(String(a.date)));
  $('posts').innerHTML = list.length ? list.map(p => `
    <div class="card post">
      ${p.cover ? `<img class="cover" src="${esc(p.cover)}" alt="">` : ''}
      <h3>${esc(p.title)}${p.top ? '<span class="badge">置顶</span>' : ''}</h3>
      ${p.en ? `<div class="muted">${esc(p.en)}</div>` : ''}
      <p>${esc((p.body || '').slice(0, 80))}${(p.body || '').length > 80 ? '…' : ''}</p>
      <div class="row">
        <span class="tag">${esc(p.cat || '未分类')}</span>
        <span class="muted">${esc(p.date || '')}</span>
        <button style="flex:0 0 auto" onclick="openDetail('${p.id}')">查看全文</button>
        <button style="flex:0 0 auto" onclick="toggleFav('${p.id}')">${DB.favs.includes(p.id) ? '★已收藏' : '☆收藏'}</button>
      </div>
    </div>`).join('') : '<div class="card muted">还没有内容' + (canWrite() ? '，去「我的」写第一篇吧' : '') + '</div>';
  $('notes').innerHTML = DB.notes.length ? DB.notes.map(n => `<div class="note">${esc(n.text)}</div>`).join('') : '<div class="muted">暂无</div>';
  $('stats').innerHTML = `<div><b>${DB.posts.length}</b><span>内容</span></div>
    <div><b>${DB.notes.length}</b><span>碎碎念</span></div>
    <div><b>${DB.messages.length}</b><span>留言</span></div>
    <div><b>${DB.favs.length}</b><span>收藏</span></div>`;
}
window.openDetail = function (id) {
  const p = DB.posts.find(x => x.id === id); if (!p) return;
  $('detailBox').innerHTML = `
    ${p.cover ? `<img class="avatar" src="${esc(p.cover)}" alt="">` : ''}
    <h2>${esc(p.title)}</h2>
    ${p.en ? `<div class="muted">${esc(p.en)}</div>` : ''}
    <div class="muted" style="margin:8px 0">${esc(p.cat || '')} · ${esc(p.date || '')}</div>
    <div class="rainbow"></div>
    <p style="white-space:pre-wrap;line-height:1.9">${esc(p.body)}</p>
    ${p.en_body || p.enBody ? `<p class="muted" style="white-space:pre-wrap">${esc(p.en_body || p.enBody)}</p>` : ''}
    ${p.type === 'voice' && p.cover ? `<audio controls src="${esc(p.cover)}"></audio>` : ''}
    <div class="row" style="margin-top:14px">
      <button style="flex:0 0 auto" onclick="toggleFav('${p.id}')">${DB.favs.includes(p.id) ? '★ 取消收藏' : '☆ 收藏'}</button>
      <button style="flex:0 0 auto" onclick="go('home')">返回</button>
    </div>`;
  go('detail');
};
window.toggleFav = function (id) {
  const i = DB.favs.indexOf(id); i > -1 ? DB.favs.splice(i, 1) : DB.favs.push(id);
  try { localStorage.setItem('lwa_favs', JSON.stringify(DB.favs)); } catch (e) { }
  toast(i > -1 ? '已取消收藏' : '已收藏'); renderHome();
};
function renderFav() {
  const l = DB.posts.filter(p => DB.favs.includes(p.id));
  $('favBox').innerHTML = l.length ? l.map(p => `<div class="post"><h3>${esc(p.title)}</h3>
    <p>${esc((p.body || '').slice(0, 60))}…</p>
    <button style="flex:0 0 auto" onclick="openDetail('${p.id}')">查看</button></div>`).join('')
    : '<div class="muted">还没有收藏内容（收藏保存在本机浏览器）</div>';
}

/* ================= 九宫格 ================= */
function renderGrid() {
  $('gridBox').innerHTML = (DB.grid || []).map((c, i) => `
    <div class="cell" onclick="tapCell(${i})">
      <div style="font-size:26px">${c.img ? `<img src="${esc(c.img)}" style="width:38px;height:38px;border-radius:50%;object-fit:cover">` : esc(c.icon || '·')}</div>
      <small>${esc(c.text || '')}</small>
    </div>`).join('') || '<div class="muted">暂无格子</div>';
}
window.tapCell = function (i) {
  const c = DB.grid[i] || {};
  if (c.link) { window.open(c.link, '_blank'); return; }
  if (canWrite()) editCell(i); else toast(c.text ? `「${c.text}」暂时没有内容` : '空格子');
};
function editCell(i) {
  editingCell = i; const c = DB.grid[i] || {};
  $('cellTitle').textContent = '编辑格子 ' + (i + 1);
  $('cellIcon').value = c.icon || ''; $('cellText').value = c.text || '';
  $('cellImage').value = c.img || ''; $('cellLink').value = c.link || '';
  $('cellEditor').hidden = false;
}
$('saveCell').onclick = async () => {
  DB.grid[editingCell] = { icon: $('cellIcon').value || '·', text: $('cellText').value, img: $('cellImage').value.trim(), link: $('cellLink').value.trim() };
  await Store.saveGrid(DB.grid); $('cellEditor').hidden = true; renderGrid(); toast('已保存');
};
$('cancelCell').onclick = () => $('cellEditor').hidden = true;
$('resetCell').onclick = async () => { DB.grid = JSON.parse(JSON.stringify(DEF_GRID)); await Store.saveGrid(DB.grid); $('cellEditor').hidden = true; renderGrid(); toast('已恢复默认'); };

/* ================= 列表 ================= */
function renderList() {
  const cats = ['全部', ...Array.from(new Set(DB.posts.map(p => p.cat).filter(Boolean)))];
  $('listFilters').innerHTML = cats.map(c => `<button data-c="${esc(c)}" class="${c === listCat ? 'on' : ''}">${esc(c)}</button>`).join('');
  $('listFilters').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { listCat = b.dataset.c; renderList(); } };
  const l = DB.posts.filter(p => listCat === '全部' || p.cat === listCat)
    .sort((a, b) => (b.top ? 1 : 0) - (a.top ? 1 : 0) || String(b.date).localeCompare(String(a.date)));
  $('listBox').innerHTML = l.length ? l.map(p => `<div class="post">
    <h3>${esc(p.title)}${p.top ? '<span class="badge">置顶</span>' : ''}</h3>
    <div class="muted">${esc(p.cat || '')} · ${esc(p.date || '')}</div>
    <button style="flex:0 0 auto;margin-top:6px" onclick="openDetail('${p.id}')">查看</button></div>`).join('')
    : '<div class="muted">暂无内容</div>';
}

/* ================= 音乐 ================= */
function renderMusic() {
  const m = DB.music || {};
  $('musicBox').innerHTML = (m.name || m.url || m.link) ? `
    <h3>${esc(m.name || '喜欢的歌')}</h3>
    ${m.url ? `<audio controls src="${esc(m.url)}"></audio>` : '<div class="muted">未填写音频直链</div>'}
    ${m.link ? `<p><a href="${esc(m.link)}" target="_blank" rel="noopener">在音乐平台打开 →</a></p>` : ''}`
    : '<div class="muted">还没有添加音乐</div>';
}

/* ================= 留言 ================= */
function renderMsg() {
  $('messages').innerHTML = DB.messages.length ? DB.messages.map(m => `
    <div class="comment"><b>${esc(m.name || '匿名')}</b> <small>${esc((m.created_at || m.date || '').toString().slice(0, 16).replace('T', ' '))}</small>${esc(m.text)}</div>`).join('')
    : '<div class="muted">还没有留言，来抢沙发～</div>';
}
$('sendMsg').onclick = async () => {
  const n = $('msgName').value.trim(), t = $('msgText').value.trim();
  if (!t) return toast('写点内容再发送吧');
  const { error } = await Store.addMsg({ name: n || '匿名', text: t, date: new Date().toISOString() });
  if (error) return toast('发送失败：' + error.message);
  $('msgText').value = ''; await reload(); renderMsg(); toast('留言成功');
};

/* ================= 作者后台 ================= */
function renderAuthor() {
  const ok = !!USER;
  $('authorGate').hidden = ok; $('editor').classList.toggle('on', ok);
  if (ok) { renderManage(); renderSettingFields(); $('authTip').textContent = canWrite() ? '已登录：' + USER.email : '已登录，但此账号不是作者账号（只读）'; }
}
$('unlock').onclick = async () => {
  const e = $('authorEmail').value.trim(), p = $('authorPw').value;
  if (!e || !p) return toast('请填写邮箱和密码');
  const { data, error } = await sb.auth.signInWithPassword({ email: e, password: p });
  if (error) return toast('登录失败：' + error.message);
  USER = data.user; toast('欢迎回来'); renderAuthor();
};
$('signupBtn').onclick = async () => {
  const e = $('authorEmail').value.trim(), p = $('authorPw').value;
  if (!e || p.length < 6) return toast('密码至少 6 位');
  const { error } = await sb.auth.signUp({ email: e, password: p });
  toast(error ? '注册失败：' + error.message : '注册成功，请去邮箱确认后再登录');
};
$('logoutAuthor').onclick = async () => { if (sb) await sb.auth.signOut(); USER = null; renderAuthor(); };
$('loginBtn').onclick = () => go('author');

function renderManage() {
  $('managePosts').innerHTML = DB.posts.map(p => `
    <div class="comment">
      <b>${esc(p.title)}</b> <span class="tag">${esc(p.cat || '')}</span>
      <div class="row" style="margin-top:6px">
        <button style="flex:0 0 auto" onclick="editPost('${p.id}')">编辑</button>
        <button class="del" style="flex:0 0 auto" onclick="delPost('${p.id}')">删除</button>
      </div>
    </div>`).join('') || '<div class="muted">暂无</div>';
  $('manageNotes').innerHTML = DB.notes.map(n => `<div class="note">${esc(n.text)}
    <button class="del" onclick="delNote('${n.id}')">删</button></div>`).join('') || '<div class="muted">暂无</div>';
  $('manageMsg').innerHTML = DB.messages.map(m => `<div class="comment">
    <b>${esc(m.name)}</b> <small>${esc((m.created_at || m.date || '').toString().slice(0, 16).replace('T', ' '))}</small>${esc(m.text)}
    <button class="del" onclick="delMsg('${m.id}')">删</button></div>`).join('') || '<div class="muted">暂无留言</div>';
}
window.delPost = async id => { if (!confirm('确定删除？')) return; await Store.delPost(id); await reload(); renderManage(); toast('已删除'); };
window.delNote = async id => { await Store.delNote(id); await reload(); renderManage(); };
window.delMsg = async id => { await Store.delMsg(id); await reload(); renderManage(); };
window.editPost = function (id) {
  const p = DB.posts.find(x => x.id === id) || { title: '', en: '', body: '', en_body: '', cover: '', type: 'text', top: false, cat: '' };
  $('postId').value = id || ''; $('postTitle').value = p.title; $('postEn').value = p.en || '';
  $('postBody').value = p.body || ''; $('postEnBody').value = p.en_body || p.enBody || '';
  $('postCover').value = p.cover || ''; $('postCat').value = p.cat || '';
  $('postType').value = p.type || 'text'; $('postTop').checked = !!p.top;
  $('delPostBtn').hidden = !id;
  $('postEditor').hidden = false; $('postEditor').scrollIntoView({ behavior: 'smooth' });
};
$('newPost').onclick = () => editPost('');
$('cancelPost').onclick = () => $('postEditor').hidden = true;
$('delPostBtn').onclick = () => delPost($('postId').value);
$('savePost').onclick = async () => {
  const t = $('postTitle').value.trim(); if (!t) return toast('请填写标题');
  const data = {
    title: t, en: $('postEn').value.trim(), body: $('postBody').value, en_body: $('postEnBody').value,
    cover: $('postCover').value.trim(), type: $('postType').value, top: $('postTop').checked,
    cat: $('postCat').value.trim() || '未分类', date: new Date().toISOString().slice(0, 10)
  };
  const id = $('postId').value;
  const r = id ? await Store.updPost(id, data) : await Store.addPost(data);
  if (r && r.error) return toast('保存失败：' + r.error.message);
  $('postEditor').hidden = true; await reload(); renderManage(); toast('已发布');
};
$('addNote').onclick = async () => {
  const v = $('noteInput').value.trim(); if (!v) return;
  const r = await Store.addNote(v); if (r && r.error) return toast(r.error.message);
  $('noteInput').value = ''; await reload(); renderManage();
};
const SET_FIELDS = [['siteName', '站点名'], ['heroName', '首页大标题'], ['heroSign', '签名'], ['heroDesc', '简介'], ['noteTitle', '碎碎念标题']];
function renderSettingFields() {
  $('settingFields').innerHTML = SET_FIELDS.map(([k, n]) => `<label>${n}<input data-sk="${k}" value="${esc(DB.settings[k] || '')}"></label>`).join('');
}
$('editSettings').onclick = () => { $('settingsEditor').hidden = false; $('postEditor').hidden = true; $('musicEditor').hidden = true; };
$('saveSettings').onclick = async () => {
  const d = {}; document.querySelectorAll('[data-sk]').forEach(i => d[i.dataset.sk] = i.value.trim());
  const r = await Store.saveSettings(d); if (r && r.error) return toast(r.error.message);
  await reload(); toast('设置已保存');
};
$('editMusic').onclick = () => {
  $('musicEditor').hidden = false; $('postEditor').hidden = true; $('settingsEditor').hidden = true;
  $('musicName').value = DB.music.name || ''; $('musicUrl').value = DB.music.url || ''; $('musicLink').value = DB.music.link || '';
};
$('saveMusic').onclick = async () => {
  const r = await Store.saveMusic({ name: $('musicName').value.trim(), url: $('musicUrl').value.trim(), link: $('musicLink').value.trim() });
  if (r && r.error) return toast(r.error.message);
  $('musicEditor').hidden = true; await reload(); renderMusic(); toast('音乐已保存');
};

/* ================= 启动 ================= */
async function reload() {
  DB = await Store.getState();
  try { DB.favs = JSON.parse(localStorage.getItem('lwa_favs') || '[]'); } catch (e) { DB.favs = []; }
}
(async function init() {
  buildNav();
  try { DB.favs = JSON.parse(localStorage.getItem('lwa_favs') || '[]'); } catch (e) { }
  if (sb) {
    sb.auth.onAuthStateChange((_e, sess) => { USER = sess?.user || null; if ($('author').classList.contains('on')) renderAuthor(); });
    const { data } = await sb.auth.getSession(); USER = data?.session?.user || null;
  }
  await reload();
  renderHome();
  if (USE_LOCAL) console.log('%c提示：还没填 Supabase 配置，当前为本地演示模式', 'color:#c35396');
})();
