// Love Lap — 홈 화면, 주인 편집, 파이어베이스 저장
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, addDoc, serverTimestamp, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getStorage, ref as sRef, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';

const C = window.LL_CONFIG;
const app = initializeApp(C.firebase);
const auth = getAuth(app), db = getFirestore(app), st = getStorage(app);

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec = s => { const t = document.createElement('textarea'); t.innerHTML = String(s ?? ''); return t.value; };
const store = { get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} } };
const params = new URLSearchParams(location.search);
const HANDLE = params.get('h') || C.homes[location.hostname] || C.defaultHandle;
const today = () => { const d = new Date(); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let D = null;          // 홈 데이터 (home 문서 + 글 + 사진)
let user = null, isOwner = false;
let mode = 'a', yt = null, bgmUrl = '', bgmStopped = false, gestured = false;

/* ───────── 위젯 CSS 범위 지정 (러브로그와 같은 방식) ───────── */
function splitRules(css){
  const out = []; let i = 0; const n = css.length;
  while (i < n){
    const j = css.indexOf('{', i), semi = css.indexOf(';', i);
    if (j === -1) break;
    if (semi !== -1 && semi < j && css.slice(i, semi).trim().startsWith('@')){ out.push([css.slice(i, semi + 1).trim(), null]); i = semi + 1; continue; }
    let depth = 0, k = j;
    for (; k < n; k++){ if (css[k] === '{') depth++; else if (css[k] === '}'){ depth--; if (!depth) break; } }
    out.push([css.slice(i, j).trim(), css.slice(j + 1, k)]); i = k + 1;
  }
  return out;
}
function scopeCss(css, pre){
  return splitRules(css).map(([sel, body]) => {
    if (body === null) return sel;
    if (/^@(media|supports|container)/.test(sel)) return sel + '{' + scopeCss(body, pre) + '}';
    if (sel.startsWith('@')) return sel + '{' + body + '}';
    return sel.split(',').map(p => p.trim()).map(p => [':root', 'html', 'body'].includes(p) ? pre : pre + ' ' + p).join(',') + '{' + body + '}';
  }).join('\n');
}
function prepWidget(w){
  const h = w.html || '';
  if (/(^|[}\s,])(html|body)\s*[,{]/.test(h) || h.includes('@import')) return { iframe: true, html: h };
  const styles = [...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]);
  return { iframe: false, html: h.replace(/<style[^>]*>[\s\S]*?<\/style>/g, ''), css: styles.map(s => scopeCss(s, '.hw-' + w.id)).join('\n') };
}

/* ───────── 사진: 크기 줄이고 숨은 정보(프롬프트 등) 지우기 ───────── */
async function cleanImage(file){
  if (file.type === 'image/gif') return { blob: file, ext: 'gif' };   // 움직이는 사진은 그대로
  const bmp = await createImageBitmap(file);
  const max = 2400, s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', 0.9));
  return { blob, ext: 'webp' };   // 다시 그려서 저장하면 파일 안의 프롬프트·작가 태그가 사라져요
}
async function uploadImage(file){
  const { blob, ext } = await cleanImage(file);
  const r = sRef(st, 'homes/' + HANDLE + '/' + newId() + '.' + ext);
  await uploadBytes(r, blob, { contentType: blob.type || file.type });
  return getDownloadURL(r);
}

/* ───────── 불러오기 ───────── */
async function load(){
  const hs = await getDoc(doc(db, 'homes', HANDLE));
  if (!hs.exists()){ D = null; return; }
  const home = hs.data();
  isOwner = !!user && home.owner === user.uid;
  const pq = isOwner ? collection(db, 'homes', HANDLE, 'posts') : query(collection(db, 'homes', HANDLE, 'posts'), where('priv', '==', false));
  const gq = isOwner ? collection(db, 'homes', HANDLE, 'gallery') : query(collection(db, 'homes', HANDLE, 'gallery'), where('priv', '==', false));
  const [ps, gs] = await Promise.all([getDocs(pq), getDocs(gq)]);
  D = { ...home, posts: ps.docs.map(d => ({ id: d.id, ...d.data() })), gallery: gs.docs.map(d => ({ id: d.id, ...d.data() })) };
  D.gallery.sort((a, b) => (b.at || 0) - (a.at || 0));
}
async function lockedBody(id){
  const s = await getDoc(doc(db, 'homes', HANDLE, 'locked', id));
  return s.exists() ? s.data().body : '';
}

/* ───────── 화면 그리기 ───────── */
function ytId(u){ const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/); return m ? m[1] : ''; }
function bgmToggle(btn, url){
  if (yt){ yt.remove(); yt = null; bgmStopped = true; document.querySelectorAll('.bgm-btn').forEach(b => b.textContent = '▶'); return; }
  bgmStopped = false;
  const id = ytId(url); if (!id) return;
  yt = document.createElement('iframe'); yt.className = 'bgm-yt'; yt.allow = 'autoplay';
  yt.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&loop=1&playlist=' + id;
  document.body.appendChild(yt); btn.textContent = '❚❚';
}
// 첫 클릭(입장 버튼, 테마 버튼 등) 때 음악을 바로 틀어요 — 브라우저는 클릭 전 소리를 막아서 이게 최선이에요
function autoBgm(){
  if (yt || bgmStopped || !bgmUrl) return;
  const btn = document.querySelector('.bgm-btn');
  if (btn) bgmToggle(btn, bgmUrl);
}
document.addEventListener('pointerdown', e => {
  if (gestured) return; gestured = true;
  if (!e.target.closest('.bgm-btn')) setTimeout(autoBgm, 0);
}, { capture: true });
function fitFrame(f){
  try{
    const d = f.contentDocument; if (!d) return;
    const set = () => { f.style.height = Math.ceil(d.documentElement.scrollHeight) + 'px'; };
    set(); setTimeout(set, 300); setTimeout(set, 1200);
    if (window.ResizeObserver) new ResizeObserver(set).observe(d.body);
  }catch(e){}
}
function widget(w, i){
  const el = document.createElement('div'); el.dataset.wi = i;
  if (w.t === 'html'){
    const p = prepWidget(w);
    el.className = 'side sw-html w-bare w-html' + (w.flush ? ' w-flush' : '') + (w.edge ? ' w-edge' : '') + (w.bottom ? ' w-bottom' : '');
    const box = document.createElement('div'); box.className = 'hw-box'; el.appendChild(box);
    if (p.iframe){
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-same-origin allow-popups');
      f.srcdoc = '<!doctype html><meta charset="utf-8"><base target="_blank">' + p.html;
      f.addEventListener('load', () => fitFrame(f)); box.appendChild(f);
    } else {
      box.innerHTML = '<div class="hw-in hw-' + esc(w.id) + '">' + p.html + '</div>';
      el.dataset.css = p.css;
    }
  } else if (w.t === 'pair'){
    el.className = 'side sw-pair w-cp cp-' + (w.style || 'holo');
    const card = p => '<div class="cp-card"><span class="cp-qr" aria-hidden="true"></span><div class="cp-hltop">' +
      (p.img ? '<span class="cp-imw"><img class="cp-img" src="' + esc(p.img) + '" alt=""></span>' : '') +
      '<span><b class="cp-nm">' + esc(p.name) + '</b><i class="cp-sub">' + esc(p.sub) + '</i></span></div></div>';
    el.innerHTML = '<div class="cp-pair">' + card(w.a || {}) + card(w.b || {}) + '</div>';
  } else if (w.t === 'banner'){
    el.className = 'side sw-banner w-ownbg w-banner';
    if (w.wbg) el.style.setProperty('--wbg', w.wbg);
    el.innerHTML = (w.label ? '<p class="label">' + esc(w.label) + '</p>' : '') + '<div class="bn-list">' +
      (w.items || []).map(it => it.h
        ? '<a class="bn-h' + (it.img ? '' : ' noimg') + '" href="' + esc(it.url || '#') + '" target="_blank" rel="noopener" title="' + esc(it.name || it.h) + '">' + (it.img ? '<img src="' + esc(it.img) + '" alt="" draggable="false">' : '') + '<span class="bn-cap"><b>' + esc(it.name || it.h) + '</b>' + (it.h && it.h !== 'link' ? '<i>@' + esc(it.h) + '</i>' : '') + '</span></a>'
        : '<a' + (it.url ? ' href="' + esc(it.url) + '" target="_blank" rel="noopener"' : '') + '><img src="' + esc(it.img) + '" alt="" draggable="false"></a>').join('') + '</div>';
    el.querySelectorAll('img').forEach(im => im.onerror = () => im.parentNode.classList.add('noimg'));
  } else if (w.t === 'bgm'){
    const vars = '--bgmBg:' + (w.bg || '#111') + ';--bgmTx:' + (w.tc || '#fff') + ';--bgmAc:' + (w.ac || '#888');
    const inner = '<span class="bgm-disc"></span><span class="bgm-i"><b>' + esc(w.title) + '</b>' + (w.sub ? '<small>' + esc(w.sub) + '</small>' : '') + '</span><button type="button" class="bgm-btn" aria-label="음악 재생">▶</button>';
    if (w.noDock || String(w.style || '').startsWith('f-')){
      const fl = document.createElement('div'); fl.className = 'bgmm bgm-float'; fl.setAttribute('style', vars); fl.innerHTML = inner;
      fl.querySelector('button').onclick = e => bgmToggle(e.currentTarget, w.url);
      $('#bgm-float-slot').appendChild(fl); return null;
    }
    el.className = 'side sw-bgm'; el.setAttribute('style', vars + ';background:' + (w.bg || 'transparent') + ';color:' + (w.tc || 'inherit'));
    el.innerHTML = inner; el.querySelector('button').onclick = e => bgmToggle(e.currentTarget, w.url);
  } else return null;
  return el;
}

function renderMode(){
  const M = D.modes[mode], other = mode === 'a' ? 'b' : 'a', O = D.modes[other];
  document.body.classList.remove('mode-a', 'mode-b'); document.body.classList.add('mode-' + mode);
  document.title = D.name + ' · Love Lap';
  $('#user-css').textContent = M.css || '';
  ['#band-above', '#band-foot', '#hcol-l', '#hcol-c', '#hcol-r', '#bgm-float-slot'].forEach(s => $(s).innerHTML = '');
  if (yt){ yt.remove(); yt = null; }
  bgmUrl = ((M.side || []).find(w => w.t === 'bgm') || {}).url || '';
  const wcss = [];
  (M.side || []).forEach((w, i) => {
    const el = widget(w, i); if (!el) return;
    if (el.dataset.css){ wcss.push(el.dataset.css); delete el.dataset.css; }
    if (w.band === 'above') $('#band-above').appendChild(el);
    else if (w.band === 'foot') $('#band-foot').appendChild(el);
    else $('#hcol-' + (w.col === 'l' ? 'l' : w.col === 'c' ? 'c' : 'r')).appendChild(el);
  });
  $('#widget-css').textContent = wcss.join('\n');
  // 배너 위젯이 여러 개면 한 칸 안에 위아래로 쌓아요 (CSS가 같은 자리에 겹쳐 놓는 경우 대비)
  const bns = [...document.querySelectorAll('#home-grid .sw-banner')];
  if (bns.length > 1){
    const area = getComputedStyle(bns[0]).gridArea;
    const stack = document.createElement('div'); stack.className = 'bn-stack';
    if (area && area !== 'auto' && !/^auto/.test(area)) stack.style.gridArea = area;
    bns[0].before(stack); bns.forEach(b => stack.appendChild(b));
  }
  const ft = document.createElement('footer'); ft.className = 'ft-in'; ft.textContent = 'LOVE LAP'; $('#band-foot').appendChild(ft);
  const sw = $('#dual-sw');
  if (O){
    sw.hidden = false; sw.style.setProperty('--swc', O.col || '#888');
    const parts = (O.btn || O.name || '').split(' ');
    sw.innerHTML = '<span class="em">' + esc(parts[0]) + '</span><span>' + esc(parts.slice(1).join(' ')) + '</span>';
    sw.setAttribute('aria-label', (O.name || '') + ' 테마로 전환');
  } else sw.hidden = true;
  renderCatbar(); route();
}

function renderCatbar(){
  const M = D.modes[mode];
  const items = [['home', M.homeName || 'GRID'], ...D.cats.map(c => [c, c]), ['__gal', M.galName || 'GALLERY']];
  items.splice(2, 0, items.pop());
  items.push(['recent', 'ALL']);
  $('#catbar').innerHTML = items.map(([k, l]) => '<a data-c="' + esc(k) + '">' + esc(l) + '</a>').join('');
  $('#catbar').querySelectorAll('a').forEach(a => a.onclick = () => {
    const c = a.dataset.c;
    location.hash = c === 'home' ? '#/' : c === '__gal' ? '#/gal' : c === 'recent' ? '#/all' : '#/c/' + encodeURIComponent(c);
  });
}
const setOn = key => $('#catbar').querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.c === key));
const show = which => { document.body.dataset.view = which; };

function cardHtml(p){
  const lock = p.priv ? '🔏 비공개 글' : p.locked ? '🔒 비밀글' : '';
  return '<a class="post-card" href="#/p/' + esc(p.id) + '"><div class="pc-top"><span class="pc-cat">' + esc(p.cat) + '</span><span>' +
    (p.pinned ? '<span class="pc-pin">PIN · </span>' : '') + esc(p.date) + '</span></div><h3 class="pc-title">' + esc(p.title) + '</h3>' +
    (lock ? '<p class="pc-lock">' + lock + '</p>' : '<p class="pc-ex">' + esc(dec(p.excerpt)) + '</p>') + '</a>';
}
function renderBoard(title, list, cat){
  const sorted = list.slice().sort((a, b) => (!!b.pinned - !!a.pinned) || String(b.date).localeCompare(a.date) || (b.at || 0) - (a.at || 0));
  $('#board main').innerHTML = '<div class="bd-head"><h2>' + esc(title) + '</h2><span>' + sorted.length + ' LAPS</span></div>' +
    (isOwner ? '<button type="button" class="own-btn bd-write" data-write="' + esc(cat || D.cats[0]) + '">＋ 글쓰기</button>' : '') +
    (sorted.length ? '<div class="post-list">' + sorted.map(cardHtml).join('') + '</div>' : '<p class="empty">아직 글이 없어요.</p>');
}
function galItem(x){
  return '<a data-img="' + esc(x.img) + '"><img src="' + esc(x.img) + '" alt="" loading="lazy" draggable="false">' + (x.priv ? '<i class="gpriv">🔏</i>' : '') +
    (isOwner ? '<button type="button" class="gdel" data-gdel="' + esc(x.id) + '" aria-label="사진 지우기">✕</button>' : '') + '</a>';
}
function renderGalleryStrip(){
  const g = D.gallery;
  $('#strip').innerHTML = (g.length || isOwner) ? '<div class="sec-head"><h2 id="strip-title">' + esc(D.modes[mode].galName || 'GALLERY') + '</h2><span class="en" id="gal-more">MORE</span></div><div id="gal">' +
    g.slice(0, 4).map(galItem).join('') + '</div>' : '';
  const more = $('#gal-more'); if (more) more.onclick = () => location.hash = '#/gal';
}

async function route(){
  if (!D) return;
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  window.scrollTo(0, 0);
  if (h.startsWith('p/')){
    const p = D.posts.find(x => x.id === h.slice(2));
    if (!p){ location.hash = '#/'; return; }
    setOn(p.cat); show('post');
    let body = p.body || '';
    const hidden = (p.locked || p.priv) && !isOwner;
    if (!hidden && p.locked) body = await lockedBody(p.id);
    $('#view-post').innerHTML = '<a class="pv-back" href="#/c/' + encodeURIComponent(p.cat) + '">‹ BACK</a><div class="side"><div class="pv-meta"><span class="pc-cat">' + esc(p.cat) + '</span><span>' + esc(p.date) + '</span>' +
      (isOwner ? '<span class="pv-own"><button type="button" class="own-btn" data-edit="' + esc(p.id) + '">✎ 수정</button><button type="button" class="own-btn" data-del="' + esc(p.id) + '">삭제</button></span>' : '') +
      '</div><h1 class="pv-title">' + esc(p.title) + '</h1>' +
      (hidden ? '<p class="pv-lock">🔒 주인만 볼 수 있는 글이에요.</p>' : '<div class="pv-body">' + body + '</div>') + '</div>';
    return;
  }
  if (h.startsWith('c/')){ const c = h.slice(2); setOn(c); show('board'); renderBoard(c, D.posts.filter(p => p.cat === c), c); return; }
  if (h === 'all'){ setOn('recent'); show('board'); renderBoard('ALL LAPS', D.posts); return; }
  if (h === 'gal'){
    setOn('__gal'); show('board');
    $('#board main').innerHTML = '<div class="bd-head"><h2>' + esc(D.modes[mode].galName || 'GALLERY') + '</h2><span>' + D.gallery.length + ' SHOTS</span></div>' +
      (isOwner ? '<label class="own-btn bd-write">＋ 사진 올리기<input type="file" accept="image/*" multiple hidden id="gal-up"></label>' : '') +
      '<div class="gal-grid">' + D.gallery.map(galItem).join('') + '</div>';
    const up = $('#gal-up'); if (up) up.onchange = () => addPhotos([...up.files]);
    return;
  }
  setOn('home'); show('home'); renderGalleryStrip();
}

/* ───────── 주인 도구 ───────── */
function ownerBar(){
  $('#own-bar')?.remove();
  if (!isOwner) return;
  const bar = document.createElement('div'); bar.id = 'own-bar';
  bar.innerHTML = '<button type="button" data-write="' + esc(D.cats[0]) + '">＋ 글</button><label>＋ 사진<input type="file" accept="image/*" multiple hidden id="bar-up"></label><button type="button" id="bar-deco">꾸미기</button><button type="button" id="bar-backup">백업</button><button type="button" id="bar-new">＋ 새 홈</button>';
  document.body.appendChild(bar);
  $('#bar-up').onchange = e => addPhotos([...e.target.files]);
  $('#bar-deco').onclick = openDeco;
  $('#bar-backup').onclick = backup;
  $('#bar-new').onclick = newHome;
}
function newHome(){
  const m = modal('<h2>새 홈 만들기</h2><label class="ll-f">홈 이름 (영어 소문자·숫자·- 만, 예: sinomiyahanya)<input id="nh-handle" autocomplete="off"></label>' +
    '<p class="ll-q">만들면 그 홈으로 넘어가요. 거기서 러브로그 백업을 불러오거나 빈 홈으로 시작할 수 있어요.</p>' +
    '<div class="ll-act"><button type="button" class="ll-cancel">취소</button><button type="button" class="ll-save">다음</button></div>');
  $('.ll-cancel', m).onclick = () => m.remove();
  $('.ll-save', m).onclick = async () => {
    const h = $('#nh-handle', m).value.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(h)){ toast('영어 소문자, 숫자, - 로 2글자 이상 적어 주세요'); return; }
    const ex = await getDoc(doc(db, 'homes', h));
    if (ex.exists()){ toast('이미 있는 홈 이름이에요'); return; }
    location.href = location.pathname + '?h=' + encodeURIComponent(h);
  };
}
function toast(msg){
  const t = document.createElement('div'); t.className = 'll-toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
function modal(html){
  const m = document.createElement('div'); m.className = 'll-modal'; m.innerHTML = '<div class="ll-sheet" role="dialog" aria-modal="true">' + html + '</div>';
  document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  return m;
}

async function addPhotos(files){
  if (!files.length) return;
  toast('사진 올리는 중… (' + files.length + '장)');
  for (const f of files){
    const url = await uploadImage(f);
    const at = Date.now(), id = newId();
    await setDoc(doc(db, 'homes', HANDLE, 'gallery', id), { img: url, priv: false, title: '', at });
    D.gallery.unshift({ id, img: url, priv: false, title: '', at });
  }
  toast('올렸어요'); route();
}

function openEditor(p, cat){
  const isNew = !p; p = p || { title: '', cat: cat || D.cats[0], body: '', priv: false, locked: false, pinned: false };
  const m = modal('<h2>' + (isNew ? '새 글' : '글 수정') + '</h2>' +
    '<label class="ll-f">제목<input id="ed-title" value="' + esc(p.title) + '"></label>' +
    '<label class="ll-f">게시판<select id="ed-cat">' + D.cats.map(c => '<option' + (c === p.cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>' +
    '<div class="ll-tools"><button type="button" data-cmd="bold"><b>B</b></button><button type="button" data-cmd="italic"><i>I</i></button><label class="ll-imgbtn">사진 넣기<input type="file" accept="image/*" hidden id="ed-img"></label></div>' +
    '<div id="ed-body" class="ll-body" contenteditable="true"></div>' +
    '<div class="ll-checks"><label><input type="checkbox" id="ed-pin"' + (p.pinned ? ' checked' : '') + '> 맨 위 고정</label><label><input type="checkbox" id="ed-lock"' + (p.locked ? ' checked' : '') + '> 비밀글 (제목만 보여요)</label><label><input type="checkbox" id="ed-priv"' + (p.priv ? ' checked' : '') + '> 비공개 (나만 보기)</label></div>' +
    '<div class="ll-act"><button type="button" class="ll-cancel">취소</button><button type="button" class="ll-save">저장</button></div>');
  const body = $('#ed-body', m);
  (async () => { body.innerHTML = p.locked && !isNew ? await lockedBody(p.id) : (p.body || ''); })();
  m.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => { body.focus(); document.execCommand(b.dataset.cmd); });
  $('#ed-img', m).onchange = async e => {
    const f = e.target.files[0]; if (!f) return; toast('사진 올리는 중…');
    const url = await uploadImage(f); body.focus();
    document.execCommand('insertHTML', false, '<img src="' + esc(url) + '" alt="">');
  };
  $('.ll-cancel', m).onclick = () => m.remove();
  $('.ll-save', m).onclick = async () => {
    const title = $('#ed-title', m).value.trim(); if (!title){ toast('제목을 적어 주세요'); return; }
    const html = body.innerHTML, text = body.innerText.replace(/\s+/g, ' ').trim();
    const locked = $('#ed-lock', m).checked, priv = $('#ed-priv', m).checked;
    const id = isNew ? newId() : p.id;
    const data = { title, cat: $('#ed-cat', m).value, date: isNew ? today() : p.date, at: isNew ? Date.now() : (p.at || Date.now()),
      pinned: $('#ed-pin', m).checked, priv, locked, excerpt: locked || priv ? '' : text.slice(0, 120), body: locked ? '' : html };
    $('.ll-save', m).disabled = true;
    await setDoc(doc(db, 'homes', HANDLE, 'posts', id), data);
    if (locked) await setDoc(doc(db, 'homes', HANDLE, 'locked', id), { body: html });
    else if (!isNew && p.locked) await deleteDoc(doc(db, 'homes', HANDLE, 'locked', id));
    const i = D.posts.findIndex(x => x.id === id); const full = { id, ...data };
    if (i >= 0) D.posts[i] = full; else D.posts.push(full);
    m.remove(); toast('저장했어요'); location.hash = '#/p/' + id; route();
  };
}
async function delPost(id){
  if (!(await confirmBox('이 글을 지울까요? 되돌릴 수 없어요.'))) return;
  await deleteDoc(doc(db, 'homes', HANDLE, 'posts', id));
  await deleteDoc(doc(db, 'homes', HANDLE, 'locked', id)).catch(() => {});
  D.posts = D.posts.filter(p => p.id !== id); toast('지웠어요'); location.hash = '#/';
}
async function delPhoto(id){
  if (!(await confirmBox('이 사진을 사진첩에서 뺄까요?'))) return;
  await deleteDoc(doc(db, 'homes', HANDLE, 'gallery', id));
  D.gallery = D.gallery.filter(g => g.id !== id); route();
}
function confirmBox(msg){
  return new Promise(res => {
    const m = modal('<p class="ll-q">' + esc(msg) + '</p><div class="ll-act"><button type="button" class="ll-cancel">아니요</button><button type="button" class="ll-save">네</button></div>');
    $('.ll-cancel', m).onclick = () => { m.remove(); res(false); };
    $('.ll-save', m).onclick = () => { m.remove(); res(true); };
  });
}

/* 꾸미기: 모드별 CSS, 위젯 HTML, 배너 위젯을 바로 고쳐요 */
function openDeco(){
  const M = D.modes[mode];
  const side = JSON.parse(JSON.stringify(M.side || []));   // 저장 전까지는 복사본을 고쳐요
  const m = modal('<h2>꾸미기 · ' + esc(M.name || mode.toUpperCase()) + ' 모드</h2><div id="dc-body"></div>' +
    '<div class="ll-act"><button type="button" class="ll-cancel">닫기</button><button type="button" class="ll-save">저장</button></div>');
  const body = $('#dc-body', m);
  const bannerBox = (w, i) => '<div class="dc-banner" data-bi="' + i + '"><div class="dc-bhead"><label class="ll-f">배너 위젯 이름<input data-blabel value="' + esc(w.label || '') + '"></label>' +
    '<label class="ll-f">위치<select data-bcol><option value="l"' + (w.col === 'l' ? ' selected' : '') + '>왼쪽</option><option value="c"' + (w.col === 'c' ? ' selected' : '') + '>가운데</option><option value="r"' + (w.col !== 'l' && w.col !== 'c' ? ' selected' : '') + '>오른쪽</option></select></label>' +
    '<button type="button" class="dc-x" data-bdel aria-label="배너 위젯 지우기">위젯 지우기</button></div>' +
    '<div class="dc-items">' + (w.items || []).map((it, j) => '<div class="dc-item" data-ii="' + j + '">' +
      (it.img ? '<img src="' + esc(it.img) + '" alt="">' : '<span class="dc-noimg">' + esc(it.name || it.h || '글자 배너') + '</span>') +
      '<input data-iurl placeholder="눌렀을 때 갈 주소 (없으면 비워두기)" value="' + esc(it.url || '') + '">' +
      (it.img ? '' : '<input data-iname placeholder="보일 이름" value="' + esc(it.name || it.h || '') + '">') +
      '<button type="button" class="dc-x" data-idel aria-label="배너 지우기">✕</button></div>').join('') + '</div>' +
    '<div class="dc-adds"><label class="own-btn">＋ 배너 이미지<input type="file" accept="image/*" multiple hidden data-iadd></label><button type="button" class="own-btn" data-itext>＋ 글자 배너</button></div></div>';
  const draw = () => {
    const ws = side.map((w, i) => ({ w, i }));
    body.innerHTML =
      '<label class="ll-f">게시판 (쉼표로 나눠서 적으면 그 순서대로 메뉴에 나와요)<input id="dc-cats" value="' + esc(D.cats.join(', ')) + '"></label>' +
      '<h3 class="dc-h">배너</h3>' + ws.filter(x => x.w.t === 'banner').map(x => bannerBox(x.w, x.i)).join('') +
      '<button type="button" class="own-btn" id="dc-newbanner">＋ 새 배너 위젯 만들기</button>' +
      '<h3 class="dc-h">CSS · 위젯</h3><label class="ll-f">홈 CSS<textarea id="dc-css" spellcheck="false">' + esc(cssDraft) + '</textarea></label>' +
      ws.filter(x => x.w.t === 'html').map(x => '<label class="ll-f">위젯 · ' + esc(x.w.note || x.w.id) + '<textarea data-wi="' + x.i + '" spellcheck="false">' + esc(x.w.html) + '</textarea></label>').join('');
  };
  let cssDraft = M.css || '';
  const sync = () => {   // 입력한 값을 복사본에 담아요
    const c = $('#dc-css', m); if (c) cssDraft = c.value;
    m.querySelectorAll('textarea[data-wi]').forEach(t => { side[+t.dataset.wi].html = t.value; });
    m.querySelectorAll('.dc-banner').forEach(b => {
      const w = side[+b.dataset.bi];
      w.label = $('[data-blabel]', b).value; w.col = $('[data-bcol]', b).value;
      b.querySelectorAll('.dc-item').forEach(r => {
        const it = w.items[+r.dataset.ii]; it.url = $('[data-iurl]', r).value.trim();
        const n = $('[data-iname]', r); if (n){ it.name = n.value; if (!it.h) it.h = ''; }
      });
    });
  };
  draw();
  body.addEventListener('click', e => {
    const t = e.target;
    if (t.id === 'dc-newbanner'){ sync(); side.push({ t: 'banner', col: 'l', label: 'BANNERS', items: [] }); draw(); return; }
    const b = t.closest('.dc-banner'); if (!b) return;
    const w = side[+b.dataset.bi];
    if (t.matches('[data-bdel]')){ sync(); side.splice(+b.dataset.bi, 1); draw(); return; }
    if (t.matches('[data-idel]')){ sync(); w.items.splice(+t.closest('.dc-item').dataset.ii, 1); draw(); return; }
    if (t.matches('[data-itext]')){ sync(); w.items = w.items || []; w.items.push({ h: 'link', name: '새 배너', url: '' }); draw(); return; }
  });
  body.addEventListener('change', async e => {
    if (!e.target.matches('[data-iadd]')) return;
    const b = e.target.closest('.dc-banner'), w = side[+b.dataset.bi], files = [...e.target.files];
    sync(); toast('배너 올리는 중… (' + files.length + '장)');
    for (const f of files){ const url = await uploadImage(f); (w.items = w.items || []).push({ img: url, url: '' }); }
    draw();
  });
  $('.ll-cancel', m).onclick = () => m.remove();
  $('.ll-save', m).onclick = async () => {
    sync();
    M.css = cssDraft; M.side = side;
    const cats = $('#dc-cats', m).value.split(',').map(x => x.trim()).filter(Boolean);
    if (cats.length) D.cats = cats;
    await updateDoc(doc(db, 'homes', HANDLE), { ['modes.' + mode]: M, cats: D.cats });
    m.remove(); toast('꾸미기를 저장했어요'); renderMode();
  };
}

/* 백업: 홈 전체(비밀글 포함)를 파일로 받아요 */
async function backup(){
  toast('백업 파일 만드는 중…');
  const locked = await getDocs(collection(db, 'homes', HANDLE, 'locked'));
  const lk = Object.fromEntries(locked.docs.map(d => [d.id, d.data().body]));
  const { posts, gallery, ...home } = D;
  const out = { service: 'lovelap', exported: new Date().toISOString(), handle: HANDLE, home, posts: posts.map(p => ({ ...p, body: p.locked ? lk[p.id] || '' : p.body })), gallery };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  a.download = 'lovelap-' + HANDLE + '-' + today().replace(/\./g, '') + '.json';
  document.body.appendChild(a); a.click(); a.remove();
}

/* 러브로그 백업 불러오기 (처음 한 번) */
const NEIGH = { burning: ['burning', '#'], demonricci: ['demonricci', 'https://demonricci.me'], sinomiyahanya: ['SEIKA FACTORY RACING', 'https://hanya.me'], nickblackwood: ['Who is the winner?', '#'], 'shane-blackwood': ['Ethan', '#'] };
function importScreen(){
  show('import');
  $('#view-import').innerHTML = '<div class="side imp"><h1>' + esc(HANDLE) + ' 홈 만들기</h1>' +
    (isOwnerCandidate() ? '<p>러브로그 「홈 전체 내려받기(zip)」 파일을 풀어서 나온 <b>backup.json</b>과 <b>img 폴더 안의 사진 전부</b>를 한 번에 골라 주세요.</p><label class="own-btn">파일 고르기<input type="file" multiple hidden id="imp-files" accept=".json,image/*"></label><p class="imp-or">또는</p><button type="button" class="own-btn" id="imp-blank">빈 홈으로 시작하기</button><p id="imp-log" class="imp-log"></p>'
      : user ? '<p>이 홈을 만들 수 있는 계정이 아니에요.</p>' : '<p>아직 열리지 않은 홈이에요.</p>') + '</div>';
  const f = $('#imp-files'); if (f) f.onchange = () => importLovelog([...f.files]);
  const bl = $('#imp-blank'); if (bl) bl.onclick = blankHome;
}
const isOwnerCandidate = () => !!user;
async function importLovelog(files){
  const log = s => { $('#imp-log').textContent = s; };
  const jf = files.find(f => f.name.endsWith('.json')); if (!jf){ log('backup.json이 없어요.'); return; }
  const bk = JSON.parse(await jf.text());
  const imgs = Object.fromEntries(files.filter(f => f.type.startsWith('image/')).map(f => [f.name, f]));
  log('홈 만드는 중…');
  try{ await setDoc(doc(db, 'homes', HANDLE), { owner: user.uid, handle: HANDLE, name: bk.deco?.name || HANDLE, createdAt: serverTimestamp() }); }
  catch(e){ log('이 계정으로는 홈을 만들 수 없어요.'); return; }
  if (false) await setDoc(doc(db, 'homes', HANDLE), { owner: user.uid, handle: HANDLE, name: bk.deco?.name || HANDLE, createdAt: serverTimestamp() });
  const map = {}; const entries = Object.entries(bk.localImages || {});
  let n = 0;
  for (const [url, rel] of entries){
    const f = imgs[rel.split('/').pop()]; if (!f) continue;
    log('사진 옮기는 중… ' + (++n) + ' / ' + entries.length);
    map[url] = await uploadImage(f);
  }
  const swap = s => { let t = JSON.stringify(s); for (const [u, v] of Object.entries(map)){ t = t.split(u).join(v).split(u.replace(/&/g, '&amp;')).join(v); } return JSON.parse(t); };
  const deco = bk.deco, modes = {};
  for (const k of ['a', 'b']){
    const mm = deco.modes?.[k]; if (!mm?.snap) continue;
    const s = mm.snap;
    modes[k] = swap({
      name: mm.name || k.toUpperCase(), btn: mm.btn || '', col: mm.col || '#888', css: s.customCss || '',
      side: (s.side || []).map(w => w.t === 'banner' ? { ...w, items: (w.items || []).map(it => it.h ? { h: it.h, name: (NEIGH[it.h] || [it.h])[0], url: (NEIGH[it.h] || [0, '#'])[1] } : { img: it.img, url: it.url || '' }) } : w),
      enterImg: s.enterImg || deco.enterImg || '', enterText: s.enterText ?? deco.enterText ?? '', homeName: s.homeName || 'GRID', galName: s.galName || 'GALLERY'
    });
  }
  if (!Object.keys(modes).length) modes.a = swap({ name: 'A', css: deco.customCss || '', side: deco.side || [], homeName: deco.homeName || 'HOME', galName: deco.galName || 'GALLERY', enterImg: deco.enterImg || '', enterText: deco.enterText || '' });
  const cats = [...new Set((bk.posts || []).map(p => p.cat).filter(Boolean))].sort();
  log('꾸미기 저장 중…');
  await updateDoc(doc(db, 'homes', HANDLE), { modes, def: deco.modes?.def || 'a', cats: cats.length ? cats : ['DIARY'], gateBtn: deco.gateBtn || 'ENTER' });
  let i = 0;
  for (const p of bk.posts || []){
    log('글 옮기는 중… ' + (++i) + ' / ' + bk.posts.length);
    const locked = !!p.secret, body = swap(p.body || '');
    await setDoc(doc(db, 'homes', HANDLE, 'posts', p.id), { title: p.title || '', cat: p.cat || cats[0], date: p.date || today(), at: Date.parse((p.date || '').replace(/\./g, '-')) || Date.now(),
      pinned: !!p.pinned, priv: !!p.priv, locked, excerpt: locked || p.priv ? '' : (p.excerpt || ''), body: locked ? '' : body });
    if (locked) await setDoc(doc(db, 'homes', HANDLE, 'locked', p.id), { body });
  }
  for (const g of bk.gallery || []){
    await setDoc(doc(db, 'homes', HANDLE, 'gallery', g.id), { img: map[g.img] || g.img, priv: !!g.priv, title: g.title || '', at: Date.now() });
  }
  log('다 옮겼어요! 새로고침할게요.');
  setTimeout(() => location.reload(), 1200);
}

async function blankHome(){
  try{
    await setDoc(doc(db, 'homes', HANDLE), { owner: user.uid, handle: HANDLE, name: HANDLE, createdAt: serverTimestamp() });
    await updateDoc(doc(db, 'homes', HANDLE), { cats: ['DIARY', 'NOTE'], def: 'a', gateBtn: 'ENTER', modes: { a: {
      name: 'A', btn: '', col: '#888', homeName: 'HOME', galName: 'GALLERY', enterImg: '', enterText: '',
      css: '/* 여기에 꾸미기 CSS를 적어요 */',
      side: [{ t: 'html', id: 'hello', note: '첫 위젯', col: 'c', html: '<div style="padding:28px;border:1px solid currentColor"><h2 style="margin:0 0 8px">' + esc(HANDLE) + '</h2><p style="margin:0">꾸미기 버튼으로 이 위젯을 바꿔 보세요.</p></div>' }]
    } } });
    location.reload();
  }catch(e){ $('#imp-log').textContent = '만들 수 없는 계정이에요.'; }
}

/* ───────── 이벤트 ───────── */
document.addEventListener('click', e => {
  const t = e.target;
  const w = t.closest('[data-write]'); if (w){ openEditor(null, w.dataset.write); return; }
  const ed = t.closest('[data-edit]'); if (ed){ openEditor(D.posts.find(p => p.id === ed.dataset.edit)); return; }
  const dl = t.closest('[data-del]'); if (dl){ delPost(dl.dataset.del); return; }
  const gd = t.closest('[data-gdel]'); if (gd){ e.preventDefault(); e.stopPropagation(); delPhoto(gd.dataset.gdel); return; }
  const a = t.closest('[data-img]');
  if (a){ const lb = document.createElement('div'); lb.id = 'lightbox'; lb.innerHTML = '<img src="' + esc(a.dataset.img) + '" alt="">'; lb.onclick = () => lb.remove(); document.body.appendChild(lb); }
});
document.addEventListener('contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
$('#dual-sw').onclick = () => { mode = mode === 'a' ? 'b' : 'a'; store.set('ll-mode-' + HANDLE, mode); renderMode(); autoBgm(); };
$('#tb-home').onclick = () => location.hash = '#/';
$('#tb-handle').textContent = '@' + HANDLE;
$('#tb-login').onclick = async () => {
  if (user){ await signOut(auth); return; }
  try{ await signInWithPopup(auth, new GoogleAuthProvider()); }catch(e){ toast('로그인을 못 했어요'); }
};
$('#gate-login').onclick = e => { e.preventDefault(); $('#tb-login').click(); };
window.addEventListener('hashchange', route);

function gate(){
  let seen = false; try{ seen = sessionStorage.getItem('ll-gate-' + HANDLE) === '1'; }catch(e){}
  const M = D.modes[mode];
  if (seen || !M.enterImg) return;
  $('#enter-cover').style.backgroundImage = 'url("' + M.enterImg + '")';
  $('#gate-name').textContent = D.name;
  $('#enter-text').textContent = M.enterText || '';
  $('#gate-go').textContent = D.gateBtn || 'ENTER';
  $('#view-gate').classList.remove('hidden');
  $('#gate-go').onclick = () => { $('#view-gate').classList.add('hidden'); try{ sessionStorage.setItem('ll-gate-' + HANDLE, '1'); }catch(e){} autoBgm(); };
}

let first = true;
onAuthStateChanged(auth, async u => {
  user = u;
  $('#tb-login').textContent = u ? 'LOGOUT' : 'LOGIN';
  try{ await load(); }catch(e){ console.error(e); D = null; }
  document.body.classList.remove('loading');
  if (!D){ importScreen(); return; }
  if (first){
    const saved = store.get('ll-mode-' + HANDLE);
    mode = D.modes[saved] ? saved : (D.modes[D.def] ? D.def : 'a');
  }
  renderMode(); ownerBar();
  if (first) gate();
  first = false;
});
