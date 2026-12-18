// Love Lap — 홈 화면, 주인 편집, 파이어베이스 저장
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, addDoc, serverTimestamp, writeBatch, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getStorage, ref as sRef, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import * as X from './extras.js?v=1218j';
import * as TH from './theme.js?v=1218j';
import * as W from './widgets.js?v=1218j';
import * as K from './cats.js?v=1218j';
import * as T from './tpl.js?v=1218j';
import * as S from './series.js?v=1218j';
import * as LD from './landing.js?v=1218j';

const C = window.LL_CONFIG;
const app = initializeApp(C.firebase);
const auth = getAuth(app), db = getFirestore(app), st = getStorage(app);

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec = s => { const t = document.createElement('textarea'); t.innerHTML = String(s ?? ''); return t.value; };
const store = { get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} } };
const params = new URLSearchParams(location.search);
const HOST_HOME = C.homes[location.hostname];
// my.luvlap.me/홈이름 처럼 주소 뒤에 홈 이름을 붙여 여는 곳
const PATH_HOST = (C.pathHosts || []).includes(location.hostname);
const PATH_H = PATH_HOST ? decodeURIComponent(location.pathname.split('/')[1] || '').toLowerCase() : '';
const HANDLE = params.get('h') || HOST_HOME || PATH_H || C.defaultHandle;
// blog.luvlap.me 첫 화면 (주소 뒤에 홈 이름이 없을 때)
const LANDING = PATH_HOST && !PATH_H && !params.get('h');
// 도메인이 정해진 홈(예: yvan.love)에서는 다른 홈을 ?h= 로 못 보게 해요 (로그인한 주인만 예외)
const FOREIGN = !!(HOST_HOME && params.get('h') && params.get('h') !== HOST_HOME);
const today = () => { const d = new Date(); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let D = null;          // 홈 데이터 (home 문서 + 글 + 사진)
let user = null, isOwner = false;
let editing = false, editSnap = null;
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
// 작은 그림(픽셀펫·스티커·파비콘): 투명 배경과 픽셀이 깨지지 않게 PNG로, 같은 크기로 다시 그려요
async function cleanSmall(file){
  if (file.type === 'image/gif') return { blob: file, ext: 'gif' };
  const bmp = await createImageBitmap(file);
  const max = 640, s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  const g = c.getContext('2d'); g.imageSmoothingEnabled = s < 1; g.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  return { blob, ext: 'png' };
}
// 글꼴 · 소리 같은 파일은 그대로 올려요
async function uploadRaw(file){
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
  const r = sRef(st, 'homes/' + HANDLE + '/' + newId() + '.' + ext);
  await uploadBytes(r, file, { contentType: file.type || 'application/octet-stream' });
  return getDownloadURL(r);
}
async function uploadImage(file, kind){
  const { blob, ext } = kind === 'small' ? await cleanSmall(file) : await cleanImage(file);
  const r = sRef(st, 'homes/' + HANDLE + '/' + newId() + '.' + ext);
  await uploadBytes(r, blob, { contentType: blob.type || file.type });
  return getDownloadURL(r);
}

// 배너 게시판 첨부파일: 움짤(gif)은 그대로, 나머지는 같은 형식으로 다시 그려 숨은 정보를 지워요
const isFileCat = c => /배너|banner/i.test(c || '');
async function uploadAttach(file){
  let blob = file, type = file.type || 'image/png';
  if (type !== 'image/gif'){
    try{
      const bmp = await createImageBitmap(file);
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      const t = type === 'image/jpeg' ? 'image/jpeg' : type === 'image/webp' ? 'image/webp' : 'image/png';
      blob = await new Promise(r => c.toBlob(r, t, 0.95)); type = t;
    }catch(e){ blob = file; }
  }
  const ext = { 'image/gif': 'gif', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[type] || 'png';
  const r = sRef(st, 'homes/' + HANDLE + '/files/' + newId() + '.' + ext);
  await uploadBytes(r, blob, { contentType: type });
  const name = (file.name || 'banner').replace(/\.[^.]+$/, '') + '.' + ext;
  return { name, url: await getDownloadURL(r), type, size: blob.size };
}
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
async function downloadAttach(f){
  try{
    const b = await (await fetch(f.url)).blob();
    const u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = f.name || 'banner'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }catch(e){ window.open(f.url, '_blank'); }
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
  if (!isOwner) D.posts = D.posts.filter(p => !p.pubAt || p.pubAt <= Date.now());   // 예약 글은 그 시간 전엔 안 보여요
}
async function lockedBody(id){
  const s = await getDoc(doc(db, 'homes', HANDLE, 'locked', id));
  return s.exists() ? s.data().body : '';
}

/* ───────── 화면 그리기 ───────── */
// 홈에서 바로 고치는 위젯(투두 체크 · 해빗 · 달력 · 일기)이 쓰는 도구
let wSaveT = null;
function wctx(){
  return { isOwner, handle: HANDLE, toast,
    save(){ if (editing) return; clearTimeout(wSaveT); wSaveT = setTimeout(() => updateDoc(doc(db, 'homes', HANDLE), { ['modes.' + mode + '.side']: D.modes[mode].side }).catch(e => { console.error(e); toast('저장을 못 했어요'); }), 600); } };
}
function ytId(u){ const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : ''; }
// 음악: 홈을 열 때 유튜브 플레이어를 미리 숨겨서 띄워두고, 첫 터치 순간 바로 재생해요
let ytPre = null, ytPreId = '', ytLoaded = false;
function preloadBgm(){
  const id = ytId(bgmUrl); if (!id || (ytPre && ytPreId === id)) return;
  if (ytPre) ytPre.remove();
  ytLoaded = false; ytPreId = id;
  ytPre = document.createElement('iframe'); ytPre.className = 'bgm-yt'; ytPre.allow = 'autoplay; encrypted-media';
  ytPre.onload = () => { ytLoaded = true; };
  ytPre.src = 'https://www.youtube.com/embed/' + id + '?enablejsapi=1&loop=1&playlist=' + id + '&playsinline=1&controls=0&origin=' + encodeURIComponent(location.origin);
  document.body.appendChild(ytPre);
}
function ytCmd(f){ try{ ytPre && ytPre.contentWindow.postMessage(JSON.stringify({ event: 'command', func: f, args: [] }), '*'); }catch(e){} }
function bgmStop(){ if (yt) ytCmd('pauseVideo'); yt = null; document.querySelectorAll('.bgm-btn').forEach(b => b.textContent = '▶'); }
function bgmToggle(btn, url){
  if (yt){ bgmStop(); bgmStopped = true; return; }
  bgmStopped = false;
  const id = ytId(url); if (!id) return;
  if (ytPre && ytPreId === id && ytLoaded){ ytCmd('unMute'); ytCmd('playVideo'); }
  else {   // 아직 준비가 안 됐으면 자동재생으로 새로 띄워요
    if (ytPre) ytPre.remove();
    ytPreId = id; ytLoaded = false;
    ytPre = document.createElement('iframe'); ytPre.className = 'bgm-yt'; ytPre.allow = 'autoplay; encrypted-media';
    ytPre.onload = () => { ytLoaded = true; };
    ytPre.src = 'https://www.youtube.com/embed/' + id + '?enablejsapi=1&autoplay=1&loop=1&playlist=' + id + '&playsinline=1&controls=0&origin=' + encodeURIComponent(location.origin);
    document.body.appendChild(ytPre);
  }
  yt = true; document.querySelectorAll('.bgm-btn').forEach(b => b.textContent = '❚❚');
}
// 휴대폰·컴퓨터 모두, 화면을 처음 건드리는 순간 음악을 틀어요 — 브라우저는 그 전엔 소리를 막아요
function autoBgm(){
  if (yt || bgmStopped || !bgmUrl) return;
  const btn = document.querySelector('.bgm-btn');
  if (btn) bgmToggle(btn, bgmUrl);
}
const firstTouch = e => {
  if (gestured) return; gestured = true;
  if (!(e.target.closest && e.target.closest('.bgm-btn'))) autoBgm();
};
['pointerdown', 'touchend', 'keydown'].forEach(t => document.addEventListener(t, firstTouch, { capture: true }));
// 위젯 높이를 기억해 둬요: 편집·꾸미기로 다시 그릴 때 잠깐 작아져서 아래 칸이 헤더를 덮는 걸 막아요
let HMEM = {}; try{ HMEM = JSON.parse(localStorage.getItem('ll-hmem-' + HANDLE) || '{}') || {}; }catch(e){}
function fitFrame(f){
  // 러브로그와 같은 방법: 높이를 0으로 줄였다가 내용 높이를 재요 (사파리도 정확해요)
  try{
    const d = f.contentDocument; if (!d || !d.documentElement) return;
    const save = h => { if (f._hk && h > 150){ HMEM[f._hk] = h; try{ localStorage.setItem('ll-hmem-' + HANDLE, JSON.stringify(HMEM)); }catch(e){} } };
    const fit = () => { try{
      const dd = f.contentDocument; if (!dd || !dd.documentElement) return;
      const prev = f.style.height; f.style.height = '0px';
      const h = Math.max(dd.documentElement.scrollHeight, dd.body ? dd.body.scrollHeight : 0) + 2;
      if (h <= 10){ f.style.height = prev; return; }
      f.style.height = h + 'px'; save(h);
    }catch(e){} };
    const grow = () => { try{
      const dd = f.contentDocument; if (!dd || !dd.documentElement) return;
      const h = Math.max(dd.documentElement.scrollHeight, dd.body ? dd.body.scrollHeight : 0) + 2;
      if (h - (parseFloat(f.style.height) || 0) > 4){ f.style.height = h + 'px'; save(h); }
    }catch(e){} };
    fit(); setTimeout(fit, 300); setTimeout(fit, 1200); setTimeout(fit, 3000);
    if (f._fitDoc === d) return;
    f._fitDoc = d;
    if (window.ResizeObserver && d.body) new ResizeObserver(grow).observe(d.body);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);
    d.querySelectorAll('img').forEach(im => { if (!im.complete) im.addEventListener('load', fit); });
  }catch(e){}
}
function widget(w, i){
  // data-wi는 러브로그 CSS가 위치를 정할 때 쓰는 번호라, 지우거나 옮겨도 바뀌지 않게 따로 저장해요
  const el = document.createElement('div'); el.dataset.wi = w.wi ?? i; el.dataset.ix = i;
  if (W.renders(w.t)) return W.render(w, el, wctx());
  if (w.t === 'series'){ el.className = 'side ww wt-series'; el.innerHTML = S.widget(D, w, isOwner); return el; }
  if (w.t === 'html'){
    const p = prepWidget(w);
    el.className = 'side sw-html w-bare w-html' + (w.flush ? ' w-flush' : '') + (w.edge ? ' w-edge' : '') + (w.top ? ' w-top' : '') + (w.bottom ? ' w-bottom' : '');
    const box = document.createElement('div'); box.className = 'hw-box'; el.appendChild(box);
    if (p.iframe){
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-same-origin allow-popups');
      f._hk = mode + ':' + (w.wi ?? i) + ':' + (w.html || '').length; if (HMEM[f._hk]) f.style.height = HMEM[f._hk] + 'px';
      f.srcdoc = '<!doctype html><meta charset="utf-8"><base target="_blank"><style>html,body{margin:0;overflow:hidden}</style>' + p.html;
      f.addEventListener('load', () => fitFrame(f)); box.appendChild(f);
      // 다시 그릴 때 load 신호를 놓치는 경우가 있어서, 잠깐씩 다시 확인해요
      [60, 400, 1200, 3000, 6000].forEach(ms => setTimeout(() => { const d = f.contentDocument; if (d && d.readyState === 'complete' && d.body && d.body.childNodes.length) fitFrame(f); }, ms));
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
  } else if (w.t === 'menu'){
    el.className = 'side sw-menu';
    const M = D.modes[mode], n = c => D.posts.filter(p => p.cat === c && (isOwner || !p.priv)).length;
    const ic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    const homeI = ic + '<path d="M4 11l8-6.5 8 6.5"></path><path d="M6.5 9.5V19h11V9.5"></path></svg>';
    const galI = ic + '<rect x="4" y="5" width="16" height="14" rx="2.5"></rect><path d="M4 16l4.5-4.5 4 4 2.5-2.5L20 18"></path><circle cx="15.5" cy="9.5" r="1.4"></circle></svg>';
    const catI = ic + '<rect x="5" y="5" width="14" height="14" rx="2.5"></rect><path d="M9 10h6M9 14h4"></path></svg>';
    el.innerHTML = '<p class="label">' + esc(w.label || 'MENU') + '</p><nav class="m-list m-cats">' +
      '<a class="m-it" data-mc="home" title="' + esc(M.homeName || 'HOME') + '">' + homeI + '<span class="t">' + esc(M.homeName || 'HOME') + '</span></a>' +
      '<a class="m-it" data-mc="__gal" title="' + esc(M.galName || 'GALLERY') + '">' + galI + '<span class="t">' + esc(M.galName || 'GALLERY') + '</span><span class="n">' + D.gallery.length + '</span></a>' +
      D.cats.map(c => '<a class="m-it has-ini" data-mc="' + esc(c) + '" title="' + esc(c) + '">' + catI + '<i class="ini">' + esc([...c][0] || '') + '</i><span class="t">' + esc(c) + '</span><span class="n">' + n(c) + '</span></a>').join('') + '</nav>';
    el.querySelectorAll('[data-mc]').forEach(x => x.onclick = () => { const c = x.dataset.mc; location.hash = c === 'home' ? '#/' : c === '__gal' ? '#/gal' : '#/c/' + encodeURIComponent(c); });
  } else if (w.t === 'category'){
    el.className = 'side sw-category';
    const M = D.modes[mode], n = c => D.posts.filter(p => p.cat === c && (isOwner || !p.priv)).length;
    el.innerHTML = '<p class="label">' + esc(w.label || 'CATEGORY') + '</p><ul id="cats" class="cats-w">' +
      D.cats.map(c => '<li><a data-c="' + esc(c) + '"><span>' + esc(c) + '</span><span class="n">' + n(c) + '</span></a></li>').join('') +
      '<li><a data-c="__gal"><span>' + esc(M.galName || 'GALLERY') + '</span><span class="n">' + D.gallery.length + '</span></a></li></ul>';
    el.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { const c = x.dataset.c; location.hash = c === '__gal' ? '#/gal' : '#/c/' + encodeURIComponent(c); });
  } else if (['mag', 'recent', 'pinned', 'star'].includes(w.t)){
    const vis = D.posts.filter(p => isOwner || !p.priv);
    const sorted = vis.slice().sort((x, y) => String(y.date).localeCompare(x.date) || (y.at || 0) - (x.at || 0));
    const list = w.t === 'pinned' ? sorted.filter(p => p.pinned) : w.t === 'star' ? sorted.filter(p => p.feat)
      : sorted.slice().sort((x, y) => !!y.pinned - !!x.pinned).slice(0, +w.n || 5);
    const def = { mag: 'LATEST', recent: 'LATEST', pinned: 'PINNED', star: 'BEST' }[w.t];
    el.className = 'side sw-postlist sw-' + w.t;
    el.innerHTML = '<p class="label">' + esc(w.label || def) + '</p>' + (list.length ? '<ul class="wl">' + list.map(p =>
      '<li><a class="wl-it" href="#/p/' + esc(p.id) + '">' + (p.pinned && w.t !== 'pinned' ? '<i class="wl-pin">PIN</i>' : '') + '<b>' + esc(p.title || '(제목 없음)') + '</b><span class="wl-d">' + esc(p.date) + '</span></a></li>').join('') + '</ul>'
      : '<p class="wl-empty">' + (w.t === 'star' ? '글을 쓸 때 「대표글」을 켜면 여기 모여요' : w.t === 'pinned' ? '고정한 글이 아직 없어요' : '아직 글이 없어요') + '</p>');
  } else if (w.t === 'notice'){
    el.className = 'side sw-notice';
    el.innerHTML = '<p class="label">' + esc(w.label || 'NOTICE') + '</p>' + (w.title ? '<b class="nt-t">' + esc(w.title) + '</b>' : '') + '<div class="nt-b">' + esc(w.body || '').replace(/\n/g, '<br>') + '</div>';
  } else if (w.t === 'search'){
    el.className = 'side sw-search';
    el.innerHTML = '<p class="label">' + esc(w.label || 'SEARCH') + '</p><input type="search" class="sr-in" placeholder="글 찾기" aria-label="글 찾기"><ul class="wl sr-out"></ul>';
    const inp = $('.sr-in', el), out = $('.sr-out', el);
    inp.oninput = () => {
      const q = inp.value.trim().toLowerCase();
      out.innerHTML = !q ? '' : D.posts.filter(p => (isOwner || !p.priv) && ((p.title || '') + ' ' + (p.sub || '') + ' ' + (p.excerpt || '')).toLowerCase().includes(q)).slice(0, 8)
        .map(p => '<li><a class="wl-it" href="#/p/' + esc(p.id) + '"><b>' + esc(p.title || '(제목 없음)') + '</b><span class="wl-d">' + esc(p.date) + '</span></a></li>').join('') || '<li class="wl-empty">찾는 글이 없어요</li>';
    };
  } else if (w.t === 'letter'){
    el.className = 'side sw-letter';
    const at = Date.parse(w.open || ''), open = !at || Date.now() >= at;
    const when = at ? new Date(at) : null;
    const fmt = when ? (when.getMonth() + 1) + '월 ' + when.getDate() + '일 ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0') : '';
    el.innerHTML = '<p class="label">' + esc(w.label || 'LETTER') + '</p><div class="lt-env' + (open ? ' open' : '') + '"><span class="lt-seal" aria-hidden="true">' + (open ? '✉' : '🔒') + '</span><b class="lt-t">' + esc(w.title || '편지') + '</b>' +
      (open ? '<div class="lt-b">' + esc(w.body || '').replace(/\n/g, '<br>') + '</div>'
        : '<p class="lt-wait">' + esc(fmt) + '에 열려요</p><p class="lt-cd" data-at="' + at + '"></p>' + (isOwner ? '<details class="lt-own"><summary>주인만 미리 보기</summary><div class="lt-b">' + esc(w.body || '').replace(/\n/g, '<br>') + '</div></details>' : '')) + '</div>';
    if (!open){
      let seen = false;
      const cd = $('.lt-cd', el), tick = () => {
        const s = Math.max(0, Math.floor((at - Date.now()) / 1000));
        if (!el.isConnected){ if (seen) clearInterval(t); return; }
        seen = true;
        if (!s){ clearInterval(t); renderMode(); return; }
        cd.textContent = Math.floor(s / 86400) + '일 ' + String(Math.floor(s % 86400 / 3600)).padStart(2, '0') + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      };
      const t = setInterval(tick, 1000); tick();
    }
  } else return null;
  return el;
}

function renderMode(){
  const M = D.modes[mode], other = mode === 'a' ? 'b' : 'a', O = D.modes[other];
  document.body.classList.remove('mode-a', 'mode-b'); document.body.classList.add('mode-' + mode);
  document.body.classList.toggle('ll-autoflow', !!M.autoFlow);
  document.title = D.name + ' · Love Lap';
  $('#user-css').textContent = M.css || '';
  renderHead(M);
  ['#band-above', '#band-foot', '#hcol-l', '#hcol-c', '#hcol-r', '#bgm-float-slot'].forEach(s => $(s).innerHTML = '');
  const prevUrl = bgmUrl;
  bgmUrl = ((M.side || []).find(w => w.t === 'bgm') || {}).url || '';
  if (bgmUrl !== prevUrl) bgmStop();
  preloadBgm();
  if (yt) document.querySelectorAll('.bgm-btn').forEach(b => b.textContent = '❚❚');
  const wcss = [];
  (M.side || []).forEach((w, i) => {
    const el = widget(w, i); if (!el) return;
    if (w.vis) el.classList.add('w-vis-' + w.vis);
    if (w.area && !M.autoFlow) el.style.setProperty('grid-area', w.area, 'important');
    if (el.dataset.css){ wcss.push(el.dataset.css); delete el.dataset.css; }
    if (w.band === 'above') $('#band-above').appendChild(el);
    else if (w.band === 'foot') $('#band-foot').appendChild(el);
    else $('#hcol-' + (w.col === 'l' ? 'l' : w.col === 'c' ? 'c' : 'r')).appendChild(el);
  });
  $('#widget-css').textContent = wcss.join('\n');
  X.applyFree(M);
  // 배너 위젯이 여러 개면 한 칸 안에 위아래로 쌓아요 (CSS가 같은 자리에 겹쳐 놓는 경우 대비)
  const bns = editing ? [] : [...document.querySelectorAll('#home-grid .sw-banner')];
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
  X.initPets(M); X.applyFavicon(D, M); X.placeSwitch(D);
  if (editing) decorateEdit();
}

let heroTimer = null;
function renderHead(M){
  // 러브로그 기본 헤더 (사진이 바뀌는 큰 머리 칸) + 배경 사진 / 배경 HTML
  const H = M.head || { mode: 'none' };
  const hd = $('#ll-head');
  clearInterval(heroTimer);
  if (!H.mode || H.mode === 'none'){ hd.hidden = true; }
  else {
    hd.hidden = false; hd.className = 'head hm-' + H.mode; hd.style.setProperty('--headH', (H.h || 380) + 'px');
    const imgs = H.imgs || [], a = $('#pg-hero'), b = $('#pg-hero2');
    const put = (el, x) => { el.style.backgroundImage = x ? 'url("' + x.img + '")' : ''; el.style.backgroundPosition = x ? (x.x ?? 50) + '% ' + (x.y ?? 50) + '%' : ''; };
    put(a, imgs[0]); put(b, imgs[1]); b.style.opacity = 0;
    $('#pg-over').textContent = H.over || ''; $('#pg-name').textContent = H.name || ''; $('#pg-sub').textContent = H.sub || '';
    if (imgs.length > 1){
      let i = 0, top = false;
      heroTimer = setInterval(() => { i = (i + 1) % imgs.length; const el = top ? a : b; put(el, imgs[i]); b.style.opacity = top ? 0 : 1; top = !top; }, (H.sec || 5) * 1000);
    }
  }
  const bp = $('#bgphoto');
  bp.style.display = M.bgImg ? 'block' : 'none'; bp.style.backgroundImage = M.bgImg ? 'url("' + M.bgImg + '")' : '';
  bp.style.setProperty('--dim', ((M.bgDim ?? 34) / 100).toFixed(2));
  $('#bg-html').innerHTML = M.bgHtml || '';
  document.body.classList.add('h-' + HANDLE);
  // 러브로그 테마·메뉴 모양 (새로 불러온 홈만)
  [...document.body.classList].filter(c => /^(theme|catsh)-/.test(c)).forEach(c => document.body.classList.remove(c));
  if (M.theme) document.body.classList.add('theme-' + M.theme, 'catsh-' + (M.catShape || 'pill'));
  const pri = M.pri || (HANDLE === 'yvanstadel' ? '' : M.col) || '';
  if (pri) document.body.style.setProperty('--pri', pri); else document.body.style.removeProperty('--pri');
  if (M.bgC) document.body.style.setProperty('--bg', M.bgC); else document.body.style.removeProperty('--bg');
  X.applyHead(M, D, HANDLE); X.applyLook(M); TH.apply(M);
}
let catCur = 'home';
function renderCatbar(cur){
  if (cur != null) catCur = cur;
  const M = D.modes[mode];
  const bar = $('#catbar');
  bar.innerHTML = K.catbarItems(D, M, catCur); bar.classList.add('sub-open');
  bar.querySelectorAll('a').forEach(a => { a.classList.toggle('on', a.dataset.c === catCur); a.onclick = () => {
    const c = a.dataset.c;
    location.hash = c === 'home' ? '#/' : c === '__gal' ? '#/gal' : c === 'recent' ? '#/all' : '#/c/' + encodeURIComponent(c);
  }; });
}
const setOn = key => renderCatbar(key);
const show = which => { document.body.dataset.view = which; };

function cardHtml(p){
  const lock = p.priv ? '🔏 비공개 글' : p.locked ? '🔒 비밀글' : '';
  return '<a class="post-card" href="#/p/' + esc(p.id) + '"><div class="pc-top"><span class="pc-cat">' + esc(p.cat) + '</span><span>' +
    (p.pinned ? '<span class="pc-pin">PIN · </span>' : '') + esc(p.date) + '</span></div><h3 class="pc-title">' + esc(p.title) + '</h3>' +
    (lock ? '<p class="pc-lock">' + lock + '</p>' : '<p class="pc-ex">' + esc(dec(p.excerpt)) + '</p>') + '</a>';
}
let boardPage = 0, boardKey = '';
function renderBoard(title, list, cat){
  const Lk = D.modes[mode].look || {}, old = Lk.order === 'old';
  let sorted = list.slice().sort((a, b) => (!!b.pinned - !!a.pinned) || (old ? -1 : 1) * (String(b.date).localeCompare(a.date) || (b.at || 0) - (a.at || 0)));
  const key = title + '|' + (cat || ''); if (key !== boardKey){ boardKey = key; boardPage = 0; }
  const per = +Lk.perPage || 0, pages = per ? Math.max(1, Math.ceil(sorted.length / per)) : 1;
  if (boardPage >= pages) boardPage = pages - 1;
  const shown = per ? sorted.slice(boardPage * per, (boardPage + 1) * per) : sorted;
  $('#board main').innerHTML = '<div class="bd-head"><h2>' + esc(title) + '</h2><span>' + sorted.length + ' LAPS</span></div>' +
    (isOwner ? '<button type="button" class="own-btn bd-write" data-write="' + esc(cat || D.cats[0]) + '">＋ 글쓰기</button>' : '') +
    (() => { const b = K.boardList(D, cat, shown, cardHtml); return b.desc + (shown.length ? b.html : '<p class="empty">아직 글이 없어요.</p>'); })() +
    (pages > 1 ? '<nav class="ll-pager pg-' + esc(Lk.pageSt || 'box') + '">' + Array.from({ length: pages }, (_, i) => '<button type="button" data-bpg="' + i + '"' + (i === boardPage ? ' class="on"' : '') + '>' + (Lk.pageSt === 'dot' ? '' : i + 1) + '</button>').join('') + '</nav>' : '');
  S.chips(D, $('#board main'), isOwner);
  $('#board main').querySelectorAll('[data-bpg]').forEach(b => b.onclick = () => { boardPage = +b.dataset.bpg; renderBoard(title, list, cat); window.scrollTo({ top: 0, behavior: 'smooth' }); });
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

function filesHtml(p){
  const fs = p.files || []; if (!fs.length) return '';
  return '<div class="pv-files"><div class="pf-h">⬇ 첨부파일 <span>' + fs.length + '</span></div>' + fs.map((f, i) =>
    '<div class="pf-it"><img src="' + esc(f.url) + '" alt="" loading="lazy" draggable="false"><div class="pf-n"><b>' + esc(f.name) + '</b><span>' + fmtSize(f.size || 0) + '</span></div><button type="button" class="pf-dl" data-dl="' + i + '">다운로드</button></div>').join('') + '</div>';
}
// HTML 문서 글: 칸 안(iframe)에 그대로 띄우고, 높이는 내용에 맞춰요
function docFrame(p){
  const fit = '<script>(function(){var s=function(){parent.postMessage({llDoc:1,h:Math.max(document.documentElement.offsetHeight,document.body?document.body.offsetHeight:0)},"*")};addEventListener("load",s);new ResizeObserver(s).observe(document.documentElement);setTimeout(s,300);setTimeout(s,1500)})()<\/script>';
  return '<iframe class="pv-doc" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" style="width:100%;min-height:300px;border:0;display:block" srcdoc="' + esc('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank">' + p.htmlDoc + fit) + '"></iframe>' +
    (p.tplBy ? '<p class="pv-tpl" style="margin:14px 0 0;font:11px \'IBM Plex Mono\',monospace;letter-spacing:.12em;color:var(--muted);text-align:right">template by @' + esc(p.tplBy) + '</p>' : '');
}
addEventListener('message', e => { if (!e.data || !e.data.llDoc) return; document.querySelectorAll('iframe.pv-doc').forEach(f => { if (f.contentWindow === e.source) f.style.height = Math.max(200, +e.data.h || 0) + 'px'; }); });
async function route(){
  if (!D) return;
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  if (!document.body.classList.contains('stk-editing')) X.renderStickers(D.modes[mode], { home: !h || h === '/' });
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
      '</div>' + S.nav(D, p, isOwner, 'top') + '<h1 class="pv-title">' + esc(p.title) + '</h1>' + (p.sub ? '<p class="pv-sub">' + esc(p.sub) + '</p>' : '') +
      (hidden ? '<p class="pv-lock">🔒 주인만 볼 수 있는 글이에요.</p>' : (p.htmlDoc != null ? docFrame(p) : '<div class="pv-body">' + body + '</div>') + filesHtml(p)) + S.nav(D, p, isOwner, 'end') + '</div>';
    S.bindNav($('#view-post'));
    $('#view-post').querySelectorAll('[data-dl]').forEach(b => b.onclick = () => downloadAttach((p.files || [])[+b.dataset.dl]));
    if ((D.modes[mode].look || {}).talk) $('#view-post').querySelectorAll('.pv-body p').forEach(el => { el.innerHTML = el.innerHTML.replace(/^(\s*)([^:<\n]{1,14}?)(\s*[:：])/, '$1<b class="tk">$2</b>$3'); });
    return;
  }
  if (h.startsWith('c/')){ const c = h.slice(2), fam = K.familyOf(D, c); setOn(c); show('board'); renderBoard(c, D.posts.filter(p => fam.includes(p.cat)), c); return; }
  if (h.startsWith('s/')){ setOn(''); show('board'); $('#board main').innerHTML = S.page(D, h.slice(2), isOwner); return; }
  if (h === 'all'){ setOn('recent'); show('board'); renderBoard((D.tabs && D.tabs.allName) || 'ALL LAPS', D.posts); return; }
  if (h === 'gal'){
    setOn('__gal'); show('board');
    $('#board main').innerHTML = '<div class="bd-head"><h2>' + esc(D.modes[mode].galName || 'GALLERY') + '</h2><span>' + D.gallery.length + ' SHOTS</span></div>' +
      (isOwner ? '<label class="own-btn bd-write">＋ 사진 올리기<input type="file" accept="image/*" multiple hidden id="gal-up"></label>' : '') +
      '<div class="gal-grid">' + D.gallery.map(galItem).join('') + '</div>';
    const up = $('#gal-up'); if (up) up.onchange = () => addPhotos([...up.files]);
    return;
  }
  setOn('home'); show('home'); renderGalleryStrip();
  { let hp = $('#ll-hp'); if (!hp){ const g = $('#home-grid'), hw = document.createElement('div'); hw.id = 'll-hw'; g.before(hw); hp = document.createElement('div'); hp.id = 'll-hp'; hw.append(hp, g); } hp.innerHTML = TH.homePosts(D.modes[mode], D, isOwner); }
  X.renderStickers(D.modes[mode], { home: true });
}

/* ───────── 주인 도구 ───────── */
function ownerBar(){
  $('#own-bar')?.remove();
  if (!isOwner) return;
  const bar = document.createElement('div'); bar.id = 'own-bar';
  bar.innerHTML = '<button type="button" id="bar-tog" aria-label="주인 메뉴 열기">✎</button><div class="ob-menu"><button type="button" data-write="' + esc(D.cats[0]) + '">＋ 글</button><button type="button" id="bar-gal">＋ 사진</button><button type="button" id="bar-edit">위젯 편집</button><button type="button" id="bar-deco">꾸미기</button><button type="button" id="bar-tpl">✦ 템플릿</button><button type="button" id="bar-backup">백업</button><button type="button" id="bar-imp">불러오기</button><button type="button" id="bar-new">＋ 새 홈</button></div>';
  document.body.appendChild(bar);
  $('#bar-tog').onclick = () => bar.classList.toggle('open');
  bar.querySelector('.ob-menu').addEventListener('click', e => { if (e.target.closest('button,label')) bar.classList.remove('open'); });
  $('#bar-gal').onclick = () => openEditor(null, null, 'gal');
  $('#bar-deco').onclick = openDeco;
  $('#bar-tpl').onclick = openTemplates;
  $('#bar-edit').onclick = startEdit;
  $('#bar-backup').onclick = backup;
  $('#bar-imp').onclick = async () => { if (await confirmBox('러브로그 백업을 다시 불러올까요? 꾸미기는 백업 내용으로 바뀌고, 같은 글은 덮어써요.')){ show('import'); importScreen(); } };
  $('#bar-new').onclick = newHome;
}
function openTemplates(){
  T.open({ user, handle: HANDLE, toast, modal, confirm: confirmBox, upload: f => uploadImage(f),
    onImport: (html, t) => openEditor(null, D.cats[0], null, { doc: html, tplBy: t.byHandle, title: t.name }) });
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
    location.href = PATH_HOST ? '/' + encodeURIComponent(h) : location.pathname + '?h=' + encodeURIComponent(h);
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

async function addPhotos(files, opt = {}){
  if (!files.length) return;
  toast('사진 올리는 중… (' + files.length + '장)');
  for (const f of files){
    const url = await uploadImage(f);
    const at = Date.now(), id = newId();
    const g = { img: url, priv: !!opt.priv, title: opt.title || '', at };
    await setDoc(doc(db, 'homes', HANDLE, 'gallery', id), g);
    D.gallery.unshift({ id, ...g });
  }
  toast('올렸어요'); route();
}

function openEditor(p, cat, startTab, preset){
  const isNew = !p; p = p || { title: '', sub: '', cat: cat || D.cats[0], body: '', priv: false, locked: false, pinned: false };
  if (preset && preset.doc != null) p = { ...p, htmlDoc: preset.doc, tplBy: preset.tplBy || '', title: p.title || '' };
  const ac = (D.modes[mode] || {}).col || '#e0475b';
  const tb = (cmd, label, title, arg) => '<button type="button" data-cmd="' + cmd + '"' + (arg ? ' data-arg="' + arg + '"' : '') + ' title="' + title + '" aria-label="' + title + '">' + label + '</button>';
  const m = document.createElement('div'); m.className = 'wr'; m.style.setProperty('--ac', ac);
  m.innerHTML =
    '<button type="button" class="wr-x" aria-label="닫기">✕</button>' +
    '<div class="wr-in">' +
    '<nav class="wr-tabs"><button type="button" data-wt="post" class="on">새 글</button>' + (isNew ? '<button type="button" data-wt="gal">갤러리</button>' : '') + '</nav>' +
    /* 글 */
    '<section class="wr-post">' +
      '<input id="ed-title" class="wr-title" placeholder="제목" value="' + esc(p.title) + '" autocomplete="off">' +
      '<input id="ed-sub" class="wr-sub" placeholder="부제목 (선택) — 제목 아래 작은 글씨" value="' + esc(p.sub || '') + '" autocomplete="off">' +
      '<div class="wr-metarow"><span class="wr-meta" id="ed-meta"></span>' +
        '<div class="wr-pubw"><button type="button" class="wr-pub" id="ed-pubbtn">⇅ 발행 설정 ▾</button>' +
        '<div class="wr-pop" id="ed-pop" hidden>' +
          '<label class="wr-pf">게시판<select id="ed-cat">' + D.cats.map(c => '<option' + (c === p.cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select></label>' + S.editorField(p, D) +
          '<label class="wr-tg"><input type="checkbox" id="ed-pin"' + (p.pinned ? ' checked' : '') + '><span>맨 위 고정</span></label>' +
          '<label class="wr-tg"><input type="checkbox" id="ed-feat"' + (p.feat ? ' checked' : '') + '><span>대표글</span></label>' +
          '<label class="wr-tg"><input type="checkbox" id="ed-lock"' + (p.locked ? ' checked' : '') + '><span>비밀글 · 제목만 보여요</span></label>' +
          '<label class="wr-tg"><input type="checkbox" id="ed-priv"' + (p.priv ? ' checked' : '') + '><span>비공개 · 나만 보기</span></label>' +
          '<label class="wr-tg"><input type="checkbox" id="ed-doc"' + (p.htmlDoc != null ? ' checked' : '') + '><span>HTML 문서로 — 스타일 · 스크립트 그대로 칸 안에</span></label>' +
          '<label class="wr-pf">HTML 파일<input type="file" accept=".html,.htm,text/html" id="ed-docf"></label>' +
          '<label class="wr-pf">예약 발행 (비우면 바로)<input type="datetime-local" id="ed-at" value="' + (p.pubAt && p.pubAt > Date.now() ? new Date(p.pubAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '') + '"></label>' +
        '</div></div></div>' +
      '<div class="wr-bar" role="toolbar">' +
        tb('bold', '<b>B</b>', '굵게') + tb('italic', '<i>I</i>', '기울임') + tb('underline', '<u>U</u>', '밑줄') + tb('strikeThrough', '<s>S</s>', '취소선') + '<i></i>' +
        '<label class="wr-color" title="글자색"><span>A</span><input type="color" id="ed-color" value="' + esc(ac) + '"></label>' +
        '<label class="wr-color hl" title="형광펜"><span>▬</span><input type="color" id="ed-hl" value="#fff176"></label><i></i>' +
        tb('formatBlock', 'H', '소제목', 'H2') + tb('formatBlock', 'P', '본문', 'P') + tb('insertUnorderedList', '•', '목록') + '<i></i>' +
        '<label class="wr-ib" title="사진 넣기">🖼<input type="file" accept="image/*" multiple hidden id="ed-img"></label>' +
        '<button type="button" id="ed-link" title="링크">🔗</button>' +
      '</div><div class="wr-bar wr-bar2" id="ed-bar2" role="toolbar"></div>' +
      '<div id="ed-body" class="wr-body" contenteditable="true" data-ph="본문 — 여기에 이야기를 적어 주세요"></div>' +
      '<div class="wr-files" id="ed-files" hidden><div class="wr-fh"><b>📎 첨부파일</b><span>배너 게시판 전용 · 방문자가 다운로드 버튼으로 저장할 수 있어요 (이미지·움짤, 10MB까지)</span>' +
        '<label class="wr-fadd">＋ 파일 추가<input type="file" accept="image/*" multiple hidden id="ed-fin"></label></div><div class="wr-flist" id="ed-flist"></div></div>' +
    '</section>' +
    /* 갤러리 */
    '<section class="wr-gal" hidden>' +
      '<h3 class="wr-h">갤러리에 이미지 추가</h3>' +
      '<label class="wr-drop" id="g-drop"><input type="file" accept="image/*" multiple hidden id="g-files"><b>🖼 사진을 끌어다 놓거나 눌러서 고르기</b><span>여러 장 한 번에 올릴 수 있고, 붙여넣기(⌘V)도 돼요. 올라간 사진은 방문자가 우클릭·드래그로 저장할 수 없어요.</span><em id="g-count"></em></label>' +
      '<div class="wr-grow"><span>공개</span><label class="wr-tg"><input type="checkbox" id="g-priv"><span>비공개</span></label></div>' +
      '<div class="wr-grow"><span>제목</span><input id="g-title" placeholder="이미지 제목 (선택) — 여러 장이면 모두 같은 제목이 붙어요"></div>' +
    '</section>' +
    '</div>' +
    '<footer class="wr-foot"><span class="wr-state" id="ed-state">● 저장 전</span><button type="button" class="wr-cancel">수정 취소</button><button type="button" class="wr-go ll-save">발행</button></footer>';
  document.body.appendChild(m); document.body.classList.add('wr-open');
  const close = () => { m.remove(); document.body.classList.remove('wr-open'); };
  const askClose = async () => { if (!dirty || await confirmBox('쓰던 내용을 닫을까요? 저장 안 한 내용은 사라져요.')) close(); };
  $('.wr-x', m).onclick = askClose; $('.wr-cancel', m).onclick = askClose;
  let dirty = false, tab = 'post', gFiles = [];
  const body = $('#ed-body', m);
  const meta = () => { const pr = $('#ed-priv', m).checked, lk = $('#ed-lock', m).checked, pn = $('#ed-pin', m).checked;
    $('#ed-meta', m).innerHTML = '<b>' + esc($('#ed-cat', m).value) + '</b> · ' + (pr ? '비공개' : lk ? '비밀글' : '공개') + ' · ' + esc(p.date || today()) + (pn ? ' · 📌 고정' : ''); };
  const markEmpty = () => body.classList.toggle('empty', !body.textContent.trim() && !body.querySelector('img'));
  m.addEventListener('input', () => { dirty = true; $('#ed-state', m).textContent = '● 저장 전 · 고치는 중'; markEmpty(); });
  let files = (p.files || []).slice();
  const drawFiles = () => {
    $('#ed-files', m).hidden = !(isFileCat($('#ed-cat', m).value) || files.length);
    $('#ed-flist', m).innerHTML = files.map((f, i) => '<div class="wr-fit"><img src="' + esc(f.url) + '" alt=""><span>' + esc(f.name) + ' · ' + fmtSize(f.size || 0) + '</span><button type="button" data-frm="' + i + '" aria-label="빼기">✕</button></div>').join('') || '<p class="wr-fnone">아직 첨부한 파일이 없어요.</p>';
    $('#ed-flist', m).querySelectorAll('[data-frm]').forEach(b => b.onclick = () => { files.splice(+b.dataset.frm, 1); dirty = true; drawFiles(); });
  };
  $('#ed-fin', m).onchange = async e => {
    const fs = [...e.target.files]; if (!fs.length) return; toast('파일 올리는 중…');
    for (const f of fs){ if (f.size > 10 * 1024 * 1024){ toast(f.name + ' — 10MB가 넘어요'); continue; } try{ files.push(await uploadAttach(f)); }catch(err){ toast('못 올렸어요: ' + f.name); } }
    dirty = true; drawFiles(); e.target.value = '';
  };
  m.addEventListener('change', meta); meta(); drawFiles();
  $('#ed-cat', m).addEventListener('change', () => { drawFiles(); $('#ed-pop', m).hidden = true; if (!$('#ed-files', m).hidden) $('#ed-files', m).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  // 발행 설정 창 밖을 누르면 닫혀요 (첨부파일 칸을 가리지 않게)
  m.addEventListener('pointerdown', e => { const pop = $('#ed-pop', m); if (!pop.hidden && !e.target.closest('#ed-pop, #ed-pubbtn')) pop.hidden = true; });
  $('#ed-pubbtn', m).onclick = () => { const pop = $('#ed-pop', m); pop.hidden = !pop.hidden; };
  m.querySelectorAll('[data-wt]').forEach(b => b.onclick = () => {
    tab = b.dataset.wt; m.querySelectorAll('[data-wt]').forEach(x => x.classList.toggle('on', x === b));
    $('.wr-post', m).hidden = tab !== 'post'; $('.wr-gal', m).hidden = tab !== 'gal';
    $('.wr-go', m).textContent = tab === 'gal' ? '업로드' : '발행';
  });
  // HTML 문서 모드: 템플릿 · 채팅 로그 같은 완성된 HTML을 그대로 (글 화면에선 칸 안에 따로 떠요)
  const docTa = document.createElement('textarea'); docTa.className = 'wr-html wr-doc'; docTa.spellcheck = false; docTa.placeholder = '<!-- 여기에 HTML 문서를 붙여 넣어요 -->';
  docTa.value = p.htmlDoc || ''; body.after(docTa);
  const setDoc = on => { docTa.hidden = !on; body.hidden = on; m.querySelectorAll('.wr-bar').forEach(b => b.hidden = on); $('#ed-doc', m).checked = on; };
  setDoc(p.htmlDoc != null);
  $('#ed-doc', m).onchange = e => { if (e.target.checked && !docTa.value.trim()) docTa.value = body.innerHTML; setDoc(e.target.checked); dirty = true; };
  $('#ed-docf', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; docTa.value = await f.text(); setDoc(true); dirty = true; if (!$('#ed-title', m).value) $('#ed-title', m).value = f.name.replace(/\.html?$/i, ''); };
  if (p.tplBy) toast('template by @' + p.tplBy + ' — 발행하면 내 글이 돼요');
  if (preset && preset.title && !$('#ed-title', m).value) $('#ed-title', m).value = preset.title;
  X.writeTools(m, body, { toast, dirty: () => { dirty = true; $('#ed-state', m).textContent = '● 저장 전 · 고치는 중'; markEmpty(); } });
  m.querySelectorAll('[data-cmd]').forEach(b => b.onmousedown = e => { e.preventDefault(); document.execCommand(b.dataset.cmd, false, b.dataset.arg || null); body.focus(); });
  $('#ed-color', m).oninput = e => { body.focus(); document.execCommand('foreColor', false, e.target.value); };
  $('#ed-hl', m).oninput = e => { body.focus(); document.execCommand('hiliteColor', false, e.target.value); };
  $('#ed-link', m).onmousedown = e => { e.preventDefault(); const u = prompt('링크 주소'); if (u) document.execCommand('createLink', false, u); };
  $('#ed-img', m).onchange = async e => {
    const fs = [...e.target.files]; if (!fs.length) return; toast('사진 올리는 중…');
    for (const f of fs){ const url = await uploadImage(f); body.focus(); document.execCommand('insertHTML', false, '<p><img src="' + esc(url) + '" alt=""></p>'); }
    markEmpty(); e.target.value = '';
  };
  // 갤러리: 고르기 · 끌어놓기 · 붙여넣기
  const setG = fs => { gFiles = fs.filter(f => f.type.startsWith('image/')); $('#g-count', m).textContent = gFiles.length ? gFiles.length + '장 골랐어요' : ''; dirty = true; };
  $('#g-files', m).onchange = e => setG([...e.target.files]);
  const drop = $('#g-drop', m);
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); setG([...e.dataTransfer.files]); };
  m.addEventListener('paste', e => { if (tab === 'gal'){ const fs = [...e.clipboardData.files]; if (fs.length){ e.preventDefault(); setG(fs); } } });
  (async () => { body.innerHTML = p.locked && !isNew ? await lockedBody(p.id) : (p.body || ''); markEmpty(); })();
  setTimeout(() => (isNew ? $('#ed-title', m) : body).focus(), 50);
  if (startTab === 'gal') $('[data-wt=gal]', m)?.click();
  $('.ll-save', m).onclick = async () => {
    if (tab === 'gal'){
      if (!gFiles.length){ toast('사진을 골라 주세요'); return; }
      $('.ll-save', m).disabled = true;
      await addPhotos(gFiles, { priv: $('#g-priv', m).checked, title: $('#g-title', m).value.trim() });
      close(); return;
    }
    const title = $('#ed-title', m).value.trim(); if (!title){ toast('제목을 적어 주세요'); return; }
    X.flushHtml(m, body);
    const isDoc = $('#ed-doc', m).checked;
    const html = isDoc ? '' : body.innerHTML;
    const text = isDoc ? (new DOMParser().parseFromString(docTa.value, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim() : body.innerText.replace(/\s+/g, ' ').trim();
    const locked = $('#ed-lock', m).checked, priv = $('#ed-priv', m).checked;
    const id = isNew ? newId() : p.id;
    const data = { title, sub: $('#ed-sub', m).value.trim(), cat: $('#ed-cat', m).value, date: isNew ? today() : p.date, at: isNew ? Date.now() : (p.at || Date.now()),
      pinned: $('#ed-pin', m).checked, feat: $('#ed-feat', m).checked, priv, locked, pubAt: $('#ed-at', m).value ? new Date($('#ed-at', m).value).getTime() : null, excerpt: locked || priv ? '' : text.slice(0, 120), body: locked ? '' : html, files, htmlDoc: isDoc ? docTa.value : null, tplBy: isDoc ? (p.tplBy || '') : '', ...S.readEditor(m) };
    if (isDoc && docTa.value.length > 900000){ toast('HTML이 너무 커요 (900KB까지) — 사진은 주소로 넣어 주세요'); return; }
    $('.ll-save', m).disabled = true; $('#ed-state', m).textContent = '● 저장하는 중…';
    await setDoc(doc(db, 'homes', HANDLE, 'posts', id), data);
    if (locked) await setDoc(doc(db, 'homes', HANDLE, 'locked', id), { body: html });
    else if (!isNew && p.locked) await deleteDoc(doc(db, 'homes', HANDLE, 'locked', id));
    const i = D.posts.findIndex(x => x.id === id); const full = { id, ...data };
    if (i >= 0) D.posts[i] = full; else D.posts.push(full);
    close(); toast('발행했어요'); location.hash = '#/p/' + id; route();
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

/* ───────── 위젯 편집: 홈 화면에서 바로 끌어서 옮기고, 추가·수정·삭제 ───────── */
const WCAT_OLD = [
  ['기간 한정', [['letter', '편지함', '정한 날짜·시간에 열리는 편지']]],
  ['글 · 탐색', [['menu', '메뉴', '홈·갤러리·카테고리 세로 목록'], ['category', '카테고리', '카테고리와 글 수'], ['search', '검색', '글 제목·내용 찾기'],
    ['mag', '최신글', '고정글 + 최신 5개'], ['pinned', '고정글', '맨 위 고정한 글 모음'], ['star', '대표글', '「대표글」을 켠 글 모음'], ['notice', '공지', '제목 + 내용 고정 카드']]],
  ['꾸밈 · 연결', [['bgm', '음악', '유튜브 노래'], ['banner', '배너', '이웃·링크 배너 모음'], ['html', '직접 쓰기 (HTML)', 'HTML을 직접 넣는 칸']]]
];
const WCAT = W.CATALOG;
const WNAME = { ...Object.fromEntries(WCAT_OLD.flatMap(g => g[1].map(x => [x[0], x[1]]))), ...W.NAMES };
function startEdit(){
  (D.modes[mode].side || []).forEach((w, i) => { if (w.wi == null) w.wi = i; });
  editSnap = JSON.parse(JSON.stringify(D.modes[mode].side || []));
  editing = true; document.body.classList.add('ll-editing'); location.hash = '#/';
  $('#own-bar').style.display = 'none';
  const bar = document.createElement('div'); bar.id = 'edit-bar';
  bar.innerHTML = '<span class="eb-t">위젯 편집 · ' + esc(D.modes[mode].name || mode.toUpperCase()) + ' 테마</span><button type="button" id="eb-add">＋ 위젯 추가</button><button type="button" id="eb-flow"' + (D.modes[mode].autoFlow ? ' class="on2"' : '') + '>자동 정렬 ' + (D.modes[mode].autoFlow ? '켜짐' : '꺼짐') + '</button><button type="button" id="eb-free"' + (D.modes[mode].free ? ' class="on2"' : '') + '>자유 배치 ' + (D.modes[mode].free ? '켜짐' : '꺼짐') + '</button><button type="button" id="eb-cancel">취소</button><button type="button" id="eb-done" class="on">저장</button>';
  document.body.appendChild(bar);
  $('#eb-add').onclick = () => addWidget();
  $('#eb-flow').onclick = () => {
    const M = D.modes[mode]; M.autoFlow = !M.autoFlow;
    $('#eb-flow').textContent = '자동 정렬 ' + (M.autoFlow ? '켜짐' : '꺼짐'); $('#eb-flow').classList.toggle('on2', M.autoFlow);
    toast(M.autoFlow ? '위젯을 빈틈 없이 순서대로 쌓아요' : 'CSS가 정한 자리로 돌아가요'); renderMode();
  };
  $('#eb-free').onclick = () => {
    const M = D.modes[mode];
    if (!M.free) X.captureFree(M);
    M.free = !M.free;
    $('#eb-free').textContent = '자유 배치 ' + (M.free ? '켜짐' : '꺼짐'); $('#eb-free').classList.toggle('on2', M.free);
    toast(M.free ? '위젯 이름표(⠿)를 끌어 아무 데나 놓고, 오른쪽 아래 동그라미로 크기를 바꿔요 · 휴대폰에선 차례로 쌓여요' : '칸 배치로 돌아가요'); renderMode();
  };
  const flowSnap = !!D.modes[mode].autoFlow, freeSnap = !!D.modes[mode].free;
  $('#eb-cancel').onclick = () => { D.modes[mode].side = editSnap; D.modes[mode].autoFlow = flowSnap; D.modes[mode].free = freeSnap; endEdit(); };
  $('#eb-done').onclick = async () => {
    await updateDoc(doc(db, 'homes', HANDLE), { ['modes.' + mode + '.side']: D.modes[mode].side, ['modes.' + mode + '.autoFlow']: !!D.modes[mode].autoFlow, ['modes.' + mode + '.free']: !!D.modes[mode].free });
    toast('위젯 배치를 저장했어요'); endEdit();
  };
  renderMode();
}
function endEdit(){
  editing = false; editSnap = null; document.body.classList.remove('ll-editing');
  $('#edit-bar')?.remove(); $('#ed-float')?.remove(); if ($('#own-bar')) $('#own-bar').style.display = '';
  renderMode();
}
function decorateEdit(){
  const side = D.modes[mode].side || [];
  ['#hcol-l', '#hcol-c', '#hcol-r'].forEach(s => {
    const col = $(s); col.classList.add('ed-col');
    if (!col.querySelector('.ed-drop-hint')){ const h = document.createElement('div'); h.className = 'ed-drop-hint'; h.textContent = { '#hcol-l': '왼쪽', '#hcol-c': '가운데', '#hcol-r': '오른쪽' }[s]; col.prepend(h); }
  });
  document.querySelectorAll('#home-grid [data-ix]').forEach(el => {
    const w = side[+el.dataset.ix]; if (!w) return;
    const t = document.createElement('div'); t.className = 'ed-tag';
    t.innerHTML = '<span class="ed-grip" title="끌어서 옮기기">⠿</span><b>' + esc(w.note || w.label || WNAME[w.t] || w.t) + '</b><button type="button" data-ed="set" aria-label="설정">✎</button><button type="button" data-ed="del" aria-label="지우기">✕</button>';
    el.prepend(t); el.classList.add('ed-w');
    $('[data-ed=set]', t).onclick = () => widgetSettings(+el.dataset.ix);
    $('[data-ed=del]', t).onclick = async () => { if (await confirmBox('「' + (w.note || w.label || WNAME[w.t] || w.t) + '」 위젯을 지울까요?')){ side.splice(+el.dataset.ix, 1); renderMode(); } };
    $('.ed-grip', t).addEventListener('pointerdown', e => X.freeOn(D.modes[mode]) ? X.freeDrag(e, el, w) : dragWidget(e, el));
    el.querySelector(':scope > .fx-rs')?.addEventListener('pointerdown', e => X.freeDrag(e, el, w));
  });
  // 홈에 안 보이는 위젯(떠 있는 음악 등)도 고칠 수 있게 목록으로 보여요
  const hidden = side.map((w, i) => ({ w, i })).filter(x => !document.querySelector('#home-grid [data-ix="' + x.i + '"]'));
  $('#ed-float')?.remove();
  if (hidden.length){
    const box = document.createElement('div'); box.id = 'ed-float';
    box.innerHTML = '<span>칸 밖 위젯</span>' + hidden.map(x => '<button type="button" data-hi="' + x.i + '">' + esc(x.w.note || x.w.title || WNAME[x.w.t] || x.w.t) + ' ✎</button>').join('');
    box.querySelectorAll('[data-hi]').forEach(b => b.onclick = () => widgetSettings(+b.dataset.hi));
    $('#edit-bar').after(box);
  }
}
function dragWidget(e, el){
  e.preventDefault();
  const side = D.modes[mode].side, r = el.getBoundingClientRect();
  const ghost = el.cloneNode(true); ghost.className += ' ed-ghost'; ghost.style.width = r.width + 'px';
  document.body.appendChild(ghost);
  const ph = document.createElement('div'); ph.className = 'ed-ph'; ph.style.height = Math.min(r.height, 160) + 'px';
  el.after(ph); el.classList.add('ed-lift');
  const dx = e.clientX - r.left, dy = e.clientY - r.top;
  const move = ev => {
    ghost.style.transform = 'translate(' + (ev.clientX - dx) + 'px,' + (ev.clientY - dy) + 'px)';
    ghost.style.visibility = 'hidden'; const under = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.visibility = '';
    const col = under && under.closest('.ed-col'); if (!col) return;
    const items = [...col.querySelectorAll(':scope > .ed-w:not(.ed-lift)')];
    const before = items.find(it => { const b = it.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
    if (before) before.before(ph); else col.appendChild(ph);
    if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > innerHeight - 90) window.scrollBy(0, 14);
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    ghost.remove(); ph.replaceWith(el); el.classList.remove('ed-lift');
    // 화면에 놓인 순서대로 위젯 목록을 다시 짜요
    const order = [], seen = new Set();
    [['l', '#hcol-l'], ['c', '#hcol-c'], ['r', '#hcol-r']].forEach(([c, s]) => $(s).querySelectorAll(':scope > .ed-w').forEach(x => {
      const w = side[+x.dataset.ix]; if (!w) return; w.col = c; delete w.band; order.push(w); seen.add(+x.dataset.ix);
    }));
    side.forEach((w, i) => { if (!seen.has(i)) order.push(w); });
    D.modes[mode].side = order; renderMode();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  move(e);
}
function addWidget(){
  const m = modal('<h2>위젯 추가</h2><label class="ll-f">넣을 자리<select id="aw-col"><option value="l">왼쪽</option><option value="c">가운데</option><option value="r" selected>오른쪽</option></select></label>' +
    WCAT.map(([g, items]) => '<p class="aw-g">' + esc(g) + '</p><div class="aw-list">' + items.map(([t, n, d]) => '<button type="button" class="aw-it" data-t="' + t + '"><b>' + esc(n) + '</b><span>' + esc(d) + '</span></button>').join('') + '</div>').join('') +
    '<div class="ll-act"><button type="button" class="ll-cancel">닫기</button></div>');
  $('.ll-cancel', m).onclick = () => m.remove();
  m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const t = b.dataset.t, col = $('#aw-col', m).value;
    const used = (D.modes[mode].side || []).map((x, i) => x.wi ?? i);
    const base = { t, col, id: 'w' + newId().slice(0, 8), wi: used.length ? Math.max(...used) + 1 : 0 };
    const w = t === 'letter' ? { ...base, label: 'LETTER', title: '편지', open: '', body: '' }
      : t === 'notice' ? { ...base, label: 'NOTICE', title: '', body: '' }
      : t === 'banner' ? { ...base, label: 'BANNERS', items: [] }
      : t === 'bgm' ? { ...base, title: '', url: '', style: 'f-pill' }
      : t === 'html' ? { ...base, note: '직접 쓰기', html: '<div style="padding:16px">여기에 HTML</div>' }
      : W.has(t) ? { ...base, ...W.defaults(t) }
      : base;
    (D.modes[mode].side = D.modes[mode].side || []).push(w);
    m.remove(); renderMode();
    if (['letter', 'notice', 'bgm', 'html'].includes(t) || (W.has(t) && !['cnt', 'clock'].includes(t))) widgetSettings(D.modes[mode].side.length - 1);
  });
}
// 러브로그 디자인처럼 칸 이름(grid-area)으로 자리를 정한 홈이면, 그 칸 중에서 위젯 자리를 고를 수 있어요
function gridSpots(){
  const g = $('#home-grid'); if (!g) return [];
  const raw = getComputedStyle(g).gridTemplateAreas; if (!raw || raw === 'none') return [];
  const rows = (raw.match(/"[^"]*"/g) || []).map(r => r.slice(1, -1).trim().split(/\s+/));
  const seen = {}, out = [];
  rows.forEach((r, ri) => r.forEach((n, ci) => {
    if (n === '.' || seen[n]) return; seen[n] = 1;
    const v = rows.length < 2 ? '' : ri === 0 ? '위' : ri === rows.length - 1 ? '아래' : '가운데';
    const span = r.filter(x => x === n).length;
    const h = span >= r.length ? '한 줄 전체' : ci === 0 ? '왼쪽' : ci + span >= r.length ? '오른쪽' : '가운데';
    out.push({ n, label: (v ? v + ' · ' : '') + h + ' (' + n + ')' });
  }));
  return out;
}
const spotSelect = (cur, attr) => {
  const sp = gridSpots(); if (!sp.length) return '';
  return '<label class="ll-f">자리 (디자인 칸)<select ' + attr + '><option value="">자동 · 빈 곳에 들어가요</option>' + sp.map(s => '<option value="' + esc(s.n) + '"' + (cur === s.n ? ' selected' : '') + '>' + esc(s.label) + '</option>').join('') + '</select></label><p class="dc-tip" style="margin:-4px 0 8px">같은 칸을 고르면 배너끼리는 위아래로 쌓이고, 다른 위젯은 겹쳐요.</p>';
};

function widgetSettings(i, arr, after){
  const list = arr || D.modes[mode].side, w = list[i]; if (!w) return;
  if (W.has(w.t) && W.settings(w, { upload: f => uploadImage(f), toast, modal, spot: c => spotSelect(c, 'data-k="area"'),
    done: nw => { list[i] = nw; if (after) return after(); renderMode(); if (!editing) updateDoc(doc(db, 'homes', HANDLE), { ['modes.' + mode + '.side']: D.modes[mode].side }).then(() => toast('저장했어요')); } })) return;
  const f = (k, label, v, type) => '<label class="ll-f">' + label + (type === 'area'
    ? '<textarea data-k="' + k + '" style="min-height:120px;font:15px/1.6 \'Pretendard Variable\',sans-serif">' + esc(v || '') + '</textarea>'
    : '<input data-k="' + k + '" type="' + (type || 'text') + '" value="' + esc(v || '') + '">') + '</label>';
  const toLocal = s => { const t = Date.parse(s || ''); if (!t) return ''; const d = new Date(t - new Date().getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
  let body = '';
  if (w.t === 'letter') body = f('label', '위젯 이름', w.label) + f('title', '편지 제목', w.title) + f('open', '열리는 날짜·시간', toLocal(w.open), 'datetime-local') + f('body', '편지 내용 (그 시간 전엔 주인만 보여요)', w.body, 'area');
  else if (w.t === 'notice') body = f('label', '위젯 이름', w.label) + f('title', '공지 제목', w.title) + f('body', '공지 내용', w.body, 'area');
  else if (w.t === 'mag' || w.t === 'recent') body = f('label', '위젯 이름', w.label) + f('n', '보여줄 글 수', w.n || 5, 'number');
  else if (w.t === 'bgm') body = f('title', '노래 제목', w.title) + f('sub', '작은 글씨', w.sub) + f('url', '유튜브 주소', w.url);
  else if (w.t === 'html') body = f('note', '위젯 이름 (나만 보여요)', w.note) + '<label class="ll-f">HTML<textarea data-k="html" spellcheck="false" style="min-height:260px">' + esc(w.html || '') + '</textarea></label>';
  else if (w.t === 'banner'){ openDeco('banner'); return; }
  else body = f('label', '위젯 이름', w.label);
  body += spotSelect(w.area || '', 'data-k="area"');
  const m = modal('<h2>' + esc(WNAME[w.t] || w.t) + ' 위젯</h2>' + body + '<div class="ll-act"><button type="button" class="ll-cancel">닫기</button><button type="button" class="ll-save">적용</button></div>');
  $('.ll-cancel', m).onclick = () => m.remove();
  $('.ll-save', m).onclick = () => {
    m.querySelectorAll('[data-k]').forEach(x => {
      const k = x.dataset.k; let v = x.value;
      if (k === 'open') v = v ? new Date(v).toISOString() : '';
      if (k === 'n') v = Math.max(1, Math.min(20, +v || 5));
      if (k === 'url') v = v.trim();
      w[k] = v;
    });
    if (w.t === 'bgm' && w.url && !ytId(w.url)){ toast('유튜브 주소가 아닌 것 같아요'); return; }
    if (after){ m.remove(); return after(); }
    m.remove(); renderMode();
    if (!editing) updateDoc(doc(db, 'homes', HANDLE), { ['modes.' + mode + '.side']: D.modes[mode].side }).then(() => toast('저장했어요'));
  };
}

/* 꾸미기: 모드별 CSS, 위젯 HTML, 배너 위젯을 바로 고쳐요 */
function openDeco(startTab){
  if (typeof startTab !== 'string') startTab = 'name';
  const M = D.modes[mode];
  const side = JSON.parse(JSON.stringify(M.side || []));   // 저장 전까지는 복사본을 고쳐요
  const NAV = [['HOME', [['info', '기본 정보'], ['widgets', '위젯 구성'], ['board', '카테고리']]],
    ['DESIGN', [['theme', '테마 · 레이아웃'], ['bg', '배경'], ['dual', '듀얼 테마'], ['stk', '스티커']]],
    ['MANAGE', [['act', '활동'], ['manage', '관리']]]];
  const SUBS = { info: [['name', '이름 · 라벨'], ['icon', '아이콘'], ['head', '헤더 사진'], ['gate', '입장 화면'], ['lock', '공개 · 잠금']], theme: [['struct', '구조 · 헤더'], ['font', '글씨'], ['color', '색'], ['list', '글 · 목록'], ['shape', '모양 · 화면'], ['fx', '효과 · 커서'], ['css', '커스텀 CSS'], ['reset', '초기화']] };
  const KW = { info: '헤더 사진 입장 대문 파비콘 아이콘 홈 이름', widgets: '위젯 음악 bgm 배너 html 달력 시계 프로필 투두 날씨', board: '카테고리 메뉴 탭 게시판',
    theme: '색 글씨 폰트 글꼴 css 모양 메뉴 테두리 둥글기 폭', bg: '배경 사진 무늬 덮개', dual: '듀얼 a b 테마 버튼 시간', stk: '스티커 펫 픽셀', act: '방문자 도장 활동', manage: '백업 불러오기 새 홈 러브로그' };
  const pageOf = t => Object.keys(SUBS).find(p => SUBS[p].some(s => s[0] === t)) || (['banner', 'bgm', 'widget'].includes(t) ? 'widgets' : t);
  const otherMode = D.modes.b ? (mode === 'a' ? 'b' : 'a') : null;
  const m = modal('<div class="ld"><aside class="ld-nav"><div class="ld-logo"><b>Love Lap</b><span>꾸미기</span></div>' +
    '<label class="ld-modew">편집할 모드<select id="ld-mode">' + Object.keys(D.modes).sort().map(k => '<option value="' + k + '"' + (k === mode ? ' selected' : '') + '>● ' + esc(D.modes[k].name || k.toUpperCase()) + ' · ' + k.toUpperCase() + '</option>').join('') + '</select></label>' +
    NAV.map(([g, items]) => '<p class="ld-g">' + g + '</p>' + items.map(([k, n]) => '<button type="button" data-page="' + k + '">' + n + '</button>').join('')).join('') +
    '<p class="ld-url">' + esc(location.host + (HOST_HOME ? '' : PATH_HOST ? '/' + HANDLE : '/?h=' + HANDLE)) + '</p></aside>' +
    '<section class="ld-main"><div class="ld-top"><input id="ld-find" placeholder="⌕ 설정 찾기 — 예: 커서, 헤더, 글자색" autocomplete="off"><button type="button" class="ld-onhome" id="ld-onhome">홈 위에서 꾸미기</button><button type="button" class="ld-x ll-cancel" aria-label="닫기">✕</button></div>' +
    '<div class="ld-scroll"><h1 class="ld-h" id="ld-h"></h1><nav class="ld-sub" id="ld-sub"></nav><div id="dc-body"></div></div>' +
    '<footer class="ld-foot"><span class="ld-dirty" id="ld-dirty"></span><button type="button" class="ll-save ld-save">● 저장</button></footer></section></div>');
  m.classList.add('ld-wrap');
  let tab = startTab, page = pageOf(tab), dirty = false;
  const paintNav = () => {
    m.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('on', b.dataset.page === page));
    $('#ld-h', m).textContent = (NAV.flatMap(g => g[1]).find(x => x[0] === page) || ['', ''])[1];
    const subs = SUBS[page];
    $('#ld-sub', m).innerHTML = subs ? subs.map(([k, n]) => '<button type="button" data-sub="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + n + '</button>').join('') : '';
    $('#ld-sub', m).hidden = !subs;
  };
  const go = (p, t) => { sync(); page = p; tab = t || (SUBS[p] ? SUBS[p][0][0] : p); paintNav(); draw(); $('.ld-scroll', m).scrollTop = 0; };
  m.querySelectorAll('[data-page]').forEach(b => b.onclick = () => go(b.dataset.page));
  $('#ld-sub', m).addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (b) go(page, b.dataset.sub); });
  $('#ld-find', m).addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    m.querySelectorAll('[data-page]').forEach(b => { const k = b.dataset.page; b.classList.toggle('dim', !!q && !(b.textContent + ' ' + KW[k]).toLowerCase().includes(q)); });
  });
  $('#ld-find', m).addEventListener('keydown', e => { if (e.key === 'Enter'){ const b = m.querySelector('[data-page]:not(.dim)'); if (b) go(b.dataset.page); } });
  $('#ld-onhome', m).onclick = async () => { if (dirty && !(await confirmBox('저장 안 한 꾸미기가 있어요. 저장하지 않고 홈 위에서 꾸밀까요?'))) return; m.remove(); startEdit(); };
  $('#ld-mode', m).onchange = async e => {
    const v = e.target.value;
    if (dirty && !(await confirmBox('저장 안 한 꾸미기가 있어요. 저장하지 않고 ' + esc(D.modes[v].name || v.toUpperCase()) + ' 테마로 넘어갈까요?'))){ e.target.value = mode; return; }
    m.remove(); mode = v; store.set('ll-mode-' + HANDLE, mode); renderMode(); openDeco(tab);
  };
  m.addEventListener('input', () => { dirty = true; $('#ld-dirty', m).textContent = '● 저장 안 한 내용이 있어요'; });
  m.addEventListener('change', () => { dirty = true; $('#ld-dirty', m).textContent = '● 저장 안 한 내용이 있어요'; });
  // 테마 · 레이아웃 칸을 바꾸면 홈에 바로 미리 보여요
  let pvT = 0;
  const pvSoon = () => { if (!['struct', 'font', 'color', 'list', 'shape', 'fx'].includes(tab)) return; clearTimeout(pvT); pvT = setTimeout(() => { try{ X.sync(body, xd); livePrev(); }catch(e){} }, 120); };
  m.addEventListener('change', pvSoon); m.addEventListener('input', pvSoon);
  const body = $('#dc-body', m);
  const bannerBox = (w, i) => '<div class="dc-banner" data-bi="' + i + '"><div class="dc-bhead"><label class="ll-f">배너 위젯 이름<input data-blabel value="' + esc(w.label || '') + '"></label>' +
    '<label class="ll-f">위치<select data-bcol><option value="l"' + (w.col === 'l' ? ' selected' : '') + '>왼쪽</option><option value="c"' + (w.col === 'c' ? ' selected' : '') + '>가운데</option><option value="r"' + (w.col !== 'l' && w.col !== 'c' ? ' selected' : '') + '>오른쪽</option></select></label>' +
    spotSelect(w.area || '', 'data-barea') +
    '<button type="button" class="dc-x" data-bdel aria-label="배너 위젯 지우기">위젯 지우기</button></div>' +
    '<div class="dc-items">' + (w.items || []).map((it, j) => '<div class="dc-item" data-ii="' + j + '">' +
      (it.img ? '<img src="' + esc(it.img) + '" alt="">' : '<span class="dc-noimg">' + esc(it.name || it.h || '글자 배너') + '</span>') +
      '<input data-iurl placeholder="눌렀을 때 갈 주소 (없으면 비워두기)" value="' + esc(it.url || '') + '">' +
      (it.img ? '' : '<input data-iname placeholder="보일 이름" value="' + esc(it.name || it.h || '') + '">') +
      '<button type="button" class="dc-x" data-idel aria-label="배너 지우기">✕</button></div>').join('') + '</div>' +
    '<div class="dc-adds"><label class="own-btn">＋ 배너 이미지<input type="file" accept="image/*" multiple hidden data-iadd></label><button type="button" class="own-btn" data-itext>＋ 글자 배너</button></div></div>';
  const xd = X.makeDraft(D, M), kd = K.makeDraft(D, M);
  const sets = JSON.parse(JSON.stringify(M.sets || []));
  let wAdd = false, wq = '';
  const VIS = [['', '모든 화면'], ['pc', 'PC만'], ['m', '모바일만']];
  const widgetsPage = () => {
    const back = '';
    const add = '<div class="ld-sec">사이드 위젯</div><button type="button" class="ld-addw' + (wAdd ? ' on' : '') + '" data-wadd>＋ 위젯 추가</button>' +
      (wAdd ? '<div class="ld-acc"><input class="ld-wq" data-wq placeholder="⌕ 위젯 찾기 — 예: 달력, 프로필" value="' + esc(wq) + '">' +
        WCAT.map(([g, items], gi) => { const its = items.filter(([t, n, d]) => !wq || (n + ' ' + d).toLowerCase().includes(wq.toLowerCase())); if (!its.length) return '';
          return '<details class="ld-grp"' + (gi < 2 || wq ? ' open' : '') + '><summary>' + esc(g) + ' <i>' + its.length + '</i></summary>' + its.map(([t, n, d]) => '<button type="button" class="ld-wit" data-wt="' + t + '"><b>' + esc(n) + '</b><span>' + esc(d) + '</span></button>').join('') + '</details>'; }).join('') + '</div>' : '');
    const list = '<div class="ld-sec">켜둔 위젯 <i>' + side.length + '</i><span>위에서부터 순서대로 보입니다</span></div>' +
      side.map((w, i) => '<div class="ld-wr" data-wr="' + i + '"><b>' + esc(WNAME[w.t] || w.t) + (w.t === 'banner' ? ' (' + (w.items || []).length + ')' : '') + '</b>' +
        '<input class="ld-memo" data-wmemo="' + i + '" value="' + esc(w.note || w.label || w.title || '') + '" placeholder="메모 (나만 보여요)">' +
        '<select data-wvis="' + i + '">' + VIS.map(([v, n]) => '<option value="' + v + '"' + ((w.vis || '') === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
        '<button type="button" data-wed="' + i + '">편집</button><button type="button" class="ic" data-wdup="' + i + '" title="복제">⧉</button>' +
        '<button type="button" class="ic" data-wup="' + i + '" title="위로"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="ic" data-wdn="' + i + '" title="아래로"' + (i < side.length - 1 ? '' : ' disabled') + '>↓</button>' +
        '<button type="button" class="ic" data-wdel="' + i + '" title="지우기">✕</button></div>').join('') + (side.length ? '' : '<p class="dc-tip">아직 위젯이 없어요. ＋ 위젯 추가로 넣어 보세요.</p>');
    const setz = '<div class="ld-sec">위젯 구성 세트</div><p class="dc-tip">지금 위젯 구성을 이름 붙여 보관하고 나중에 갈아끼웁니다. 색·헤더는 그대로, 위젯 구성만 바뀝니다. 5개까지.</p>' +
      sets.map((s, i) => '<div class="ld-wr"><b>' + esc(s.name) + '</b><span class="mut">위젯 ' + (s.side || []).length + '개</span><button type="button" data-setload="' + i + '">불러오기</button><button type="button" class="ic" data-setdel="' + i + '">✕</button></div>').join('') +
      (sets.length < 5 ? '<div class="ld-setadd"><input data-setname placeholder="세트 이름 (예: 겨울)"><button type="button" data-setsave>＋ 지금 구성 저장</button></div>' : '');
    return back + '<nav class="ld-sub2"><button type="button" data-wtab="w" class="' + (wtab === 'w' ? 'on' : '') + '">위젯</button><button type="button" data-wtab="s" class="' + (wtab === 's' ? 'on' : '') + '">구성 세트</button></nav>' + (wtab === 'w' ? add + list : setz);
  };
  let wtab = 'w';
  const draw = () => {
    paintNav();
    if (X.TABS.some(t => t[0] === tab)){ body.innerHTML = X.section(tab, xd); return; }
    if (tab === 'board'){ body.innerHTML = K.section(kd); return; }
    if (tab === 'widgets'){ body.innerHTML = widgetsPage(); return; }
    if (tab === 'act'){ body.innerHTML = '<p class="dc-tip">방문자 수와 발도장이에요. (방문자수 · 발도장 위젯을 홈에 켜 두면 세기 시작해요)</p><div id="ld-act">불러오는 중…</div>';
      (async () => {
        const v = await getDoc(doc(db, 'homes', HANDLE, 'stats', 'visit')).then(s => s.exists() ? s.data() : null).catch(() => null);
        const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
        const mx = Math.max(1, ...days.map(k => (v && v.d && v.d[k]) || 0));
        const box = $('#ld-act', m); if (!box) return;
        box.innerHTML = '<div class="ld-stat"><div><span>TODAY</span><b>' + ((v && v.d && v.d[days[13]]) || 0) + '</b></div><div><span>TOTAL</span><b>' + ((v && v.total) || 0) + '</b></div></div>' +
          '<div class="ld-bars">' + days.map(k => { const n = (v && v.d && v.d[k]) || 0; return '<i title="' + k + ' · ' + n + '명" style="height:' + Math.max(3, n / mx * 100) + '%"></i>'; }).join('') + '</div><p class="dc-tip" style="margin-top:6px">최근 14일 · 주인은 세지 않아요</p>';
      })();
      return; }
    if (tab === 'manage'){ body.innerHTML = '<div class="ld-sec">백업</div><p class="dc-tip">홈 전체(글 · 사진 주소 · 꾸미기 · 비밀글)를 파일 하나로 받아요.</p><button type="button" class="own-btn" data-mg="backup">↓ 백업 받기</button>' +
      '<div class="ld-sec">러브로그 백업 불러오기</div><p class="dc-tip">러브로그에서 받은 백업을 다시 불러와요. 꾸미기는 백업 내용으로 바뀌고 같은 글은 덮어써요.</p><button type="button" class="own-btn" data-mg="imp">러브로그 백업 불러오기</button>' +
      '<div class="ld-sec">홈 이름</div><label class="ll-f">홈 이름 (탭 제목에 보여요)<input data-x="name" value="' + esc(xd.name) + '"></label>' +
      '<div class="ld-sec">새 홈</div><button type="button" class="own-btn" data-mg="new">＋ 새 홈 만들기</button>'; return; }
    const ws = side.map((w, i) => ({ w, i }));
    const sec = {
      board: '<p class="dc-tip">쉼표로 나눠서 적으면 그 순서대로 메뉴에 나와요.</p><label class="ll-f">게시판 이름<input id="dc-cats" value="' + esc(catsDraft) + '"></label>',
      banner: '<p class="dc-tip">배너 칸을 여러 개 만들 수 있어요. 넘치면 칸 안에서 스크롤돼요.</p>' + ws.filter(x => x.w.t === 'banner').map(x => bannerBox(x.w, x.i)).join('') +
        '<button type="button" class="dc-add" id="dc-newbanner">＋ 새 배너 칸 만들기</button>',
      bgm: '<p class="dc-tip">유튜브 주소를 넣으면 그 노래가 나와요. 지금 보고 있는 ' + esc(M.name || mode.toUpperCase()) + ' 테마의 음악만 바뀌어요.</p>' + (ws.filter(x => x.w.t === 'bgm').map(x => '<div class="dc-banner dc-bgm" data-gi="' + x.i + '"><label class="ll-f">노래 제목<input data-gtitle value="' + esc(x.w.title || '') + '"></label><label class="ll-f">작은 글씨 (없으면 비워두기)<input data-gsub value="' + esc(x.w.sub || '') + '"></label><label class="ll-f">유튜브 주소<input data-gurl placeholder="https://youtu.be/..." value="' + esc(x.w.url || '') + '"></label></div>').join('') || '<p class="dc-tip">음악 위젯이 없어요.</p><button type="button" class="dc-add" id="dc-newbgm">＋ 음악 위젯 만들기</button>'),
      widget: '<p class="dc-tip">위젯 안의 HTML을 고칠 수 있어요.</p>' + (ws.filter(x => x.w.t === 'html').map(x => '<details class="dc-w"><summary>' + esc(x.w.note || x.w.id) + '</summary><textarea class="dc-code" data-wi="' + x.i + '" spellcheck="false">' + esc(x.w.html) + '</textarea></details>').join('') || '<p class="dc-tip">HTML 위젯이 없어요.</p>'),
      css: '<p class="dc-tip">아는 사람만 만지세요 · 잘못 쓰면 홈이 깨질 수 있어요 — 문제 생기면 비우고 저장하세요.</p><div class="dx-row" style="align-items:flex-end"><label class="ll-f">프리셋<select id="dc-cpre">' + TH.CSS_PRESETS.map(([k, n]) => '<option value="' + k + '">' + esc(n) + '</option>').join('') + '</select></label><button type="button" class="own-btn" id="dc-cadd" style="margin-bottom:14px">넣어보기</button><button type="button" class="own-btn" id="dc-cclr" style="margin-bottom:14px">비우기</button></div><textarea id="dc-css" class="dc-code tall" spellcheck="false" placeholder="/* 예: .side{border-radius:0} */">' + esc(cssDraft) + '</textarea>'
    };
    body.innerHTML = (['banner', 'bgm', 'widget'].includes(tab) ? '<button type="button" class="ld-back" data-back>‹ 위젯 구성</button>' : '') + sec[tab];
  };
  let cssDraft = M.css || '', catsDraft = D.cats.join(', ');
  // 테마 · 레이아웃은 저장 전에도 홈에 바로 보여요 (닫으면 원래대로)
  let previewed = false;
  const livePrev = () => {
    try{
      const pv = { ...M, look: xd.look }; previewed = true;
      TH.apply(pv);
      const hp = $('#ll-hp'); if (hp && (document.body.dataset.view || 'home') === 'home') hp.innerHTML = TH.homePosts(pv, D, isOwner);
    }catch(e){ console.warn(e); }
  };
  const sync = () => {   // 입력한 값을 복사본에 담아요
    if (X.TABS.some(t => t[0] === tab)) X.sync(body, xd);
    if (['struct', 'font', 'color', 'list', 'shape', 'fx'].includes(tab)) livePrev();
    if (tab === 'board') K.sync(body, kd);
    body.querySelectorAll('[data-wmemo]').forEach(i => { const w = side[+i.dataset.wmemo]; if (!w) return; if (w.t === 'html' || !('label' in w)) w.note = i.value; else w.label = i.value; });
    body.querySelectorAll('[data-wvis]').forEach(s => { const w = side[+s.dataset.wvis]; if (w){ if (s.value) w.vis = s.value; else delete w.vis; } });
    const nm = body.querySelector('[data-x="name"]'); if (nm && tab === 'manage') xd.name = nm.value.trim() || xd.name;
    const c = $('#dc-css', m); if (c) cssDraft = c.value;
    const k = $('#dc-cats', m); if (k) catsDraft = k.value;
    m.querySelectorAll('[data-gi]').forEach(g => { const w = side[+g.dataset.gi]; w.title = $('[data-gtitle]', g).value; w.sub = $('[data-gsub]', g).value; w.url = $('[data-gurl]', g).value.trim(); });
    m.querySelectorAll('textarea[data-wi]').forEach(t => { side[+t.dataset.wi].html = t.value; });
    m.querySelectorAll('.dc-banner:not(.dc-bgm)').forEach(b => {
      const w = side[+b.dataset.bi];
      w.label = $('[data-blabel]', b).value; w.col = $('[data-bcol]', b).value; const ba = $('[data-barea]', b); if (ba) w.area = ba.value;
      b.querySelectorAll('.dc-item').forEach(r => {
        const it = w.items[+r.dataset.ii]; it.url = $('[data-iurl]', r).value.trim();
        const n = $('[data-iname]', r); if (n){ it.name = n.value; if (!it.h) it.h = ''; }
      });
    });
  };
  draw();
  const saveAll = async () => {
    sync();
    const badUrl = side.find(w => w.t === 'bgm' && w.url && !ytId(w.url));
    if (badUrl){ toast('유튜브 주소가 아닌 것 같아요. 다시 확인해 주세요'); return false; }
    const kc = K.commit(kd);
    if (kc.error){ toast(kc.error); return false; }
    M.css = cssDraft; M.side = side; M.sets = sets;
    M.homeName = kc.homeName; M.galName = kc.galName;
    const homeFields = X.commit(xd, D, M);
    D.cats = kc.cats; D.catMeta = kc.catMeta; D.nav = kc.nav; D.tabs = kc.tabs;
    // 이름 바뀐 · 지운 카테고리의 글을 옮겨요
    const moves = { ...kc.renames, ...kc.deleted };
    const moved = D.posts.filter(p => moves[p.cat]);
    for (let i = 0; i < moved.length; i += 400){
      const b = writeBatch(db);
      moved.slice(i, i + 400).forEach(p => { p.cat = moves[p.cat]; b.update(doc(db, 'homes', HANDLE, 'posts', p.id), { cat: p.cat }); });
      await b.commit();
    }
    if (moved.length) toast('글 ' + moved.length + '개의 카테고리를 옮겼어요');
    await updateDoc(doc(db, 'homes', HANDLE), { cats: D.cats, catMeta: D.catMeta, nav: D.nav, tabs: D.tabs, ...homeFields });   // modes 통째로 (듀얼 테마 이름·복사 포함)
    return true;
  };
  K.bind(body, kd, () => { if (tab === 'board') draw(); }, { toast, confirm: confirmBox, upload: f => uploadImage(f, 'small') });
  X.bind(body, xd, () => { if (X.TABS.some(t => t[0] === tab)) draw(); }, {
    upload: uploadImage, toast, uploadRaw, confirm: confirmBox,
    sound: (k, v, url) => { if (k === 'custom' && url){ const au = new Audio(url); au.volume = Math.min(1, (v ?? 40) / 100); au.play().catch(() => {}); } else TH.sound(k, v); },
    resetWidgets: () => { side.splice(0, side.length); }, resetCss: () => { cssDraft = ''; },
    previewGate: () => { sync(); const g = JSON.parse(JSON.stringify(xd.gate)); if ('off2' in g) delete g.off2; gate({ enterImg: xd.enterImg, enterText: xd.enterText, gate: g, gateBtn: xd.gateBtn, gateTag: xd.gateTag }); $('#view-gate').style.zIndex = 2147483000; },
    placeStickers: async () => {
      if (!(await saveAll())) return;
      m.remove(); location.hash = '#/'; renderMode();
      X.editStickers(M, async list => {
        M.stickers = list;
        await updateDoc(doc(db, 'homes', HANDLE), { ['modes.' + mode + '.stickers']: list });
        toast('스티커 위치를 저장했어요'); renderMode();
      });
    }
  });
  body.addEventListener('click', async e => {
    const t = e.target, at = n => t.closest('[data-' + n + ']')?.dataset;
    if (at('back')){ go('widgets'); return; }
    if (at('wtab')){ sync(); wtab = at('wtab').wtab; draw(); return; }
    if (at('wadd')){ sync(); wAdd = !wAdd; draw(); return; }
    if (at('wt')){
      sync(); const tt = at('wt').wt;
      const used = side.map((x, i) => x.wi ?? i);
      const base = { t: tt, col: 'r', id: 'w' + newId().slice(0, 8), wi: used.length ? Math.max(...used) + 1 : 0 };
      const w = tt === 'letter' ? { ...base, label: 'LETTER', title: '편지', open: '', body: '' } : tt === 'notice' ? { ...base, label: 'NOTICE', title: '', body: '' }
        : tt === 'banner' ? { ...base, label: 'BANNERS', items: [] } : tt === 'bgm' ? { ...base, title: '', url: '', style: 'f-pill' }
        : tt === 'html' ? { ...base, note: '직접 쓰기', html: '<div style="padding:16px">여기에 HTML</div>' } : W.has(tt) ? { ...base, ...W.defaults(tt) } : base;
      side.push(w); wAdd = false; dirty = true; draw(); toast((WNAME[tt] || tt) + ' 위젯을 넣었어요 — [저장]을 눌러야 홈에 나와요');
      editW(side.length - 1); return;
    }
    if (at('wed')){ sync(); editW(+at('wed').wed); return; }
    if (at('wdup')){ sync(); const i = +at('wdup').wdup, c = JSON.parse(JSON.stringify(side[i])); const used = side.map((x, j) => x.wi ?? j); c.id = 'w' + newId().slice(0, 8); c.wi = Math.max(...used) + 1; side.splice(i + 1, 0, c); dirty = true; draw(); return; }
    if (at('wup') || at('wdn')){ sync(); const i = +(at('wup')?.wup ?? at('wdn').wdn), j = at('wup') ? i - 1 : i + 1; if (side[j]){ [side[i], side[j]] = [side[j], side[i]]; dirty = true; draw(); } return; }
    if (at('wdel')){ sync(); const i = +at('wdel').wdel; if (await confirmBox('「' + (WNAME[side[i].t] || side[i].t) + '」 위젯을 지울까요?')){ side.splice(i, 1); dirty = true; draw(); } return; }
    if (at('setsave')){ sync(); const n = (body.querySelector('[data-setname]').value || '').trim() || ('세트 ' + (sets.length + 1)); sets.push({ name: n, side: JSON.parse(JSON.stringify(side)) }); dirty = true; draw(); toast('「' + n + '」 세트로 보관했어요'); return; }
    if (at('setload')){ const s = sets[+at('setload').setload]; if (await confirmBox('지금 위젯 구성을 「' + s.name + '」 세트로 바꿀까요?')){ side.splice(0, side.length, ...JSON.parse(JSON.stringify(s.side || []))); dirty = true; wtab = 'w'; draw(); } return; }
    if (at('setdel')){ sets.splice(+at('setdel').setdel, 1); dirty = true; draw(); return; }
    if (at('mg')){ const k = at('mg').mg;
      if (k === 'backup') return backup();
      if (k === 'new'){ m.remove(); return newHome(); }
      if (k === 'imp'){ if (await confirmBox('러브로그 백업을 다시 불러올까요? 꾸미기는 백업 내용으로 바뀌고, 같은 글은 덮어써요.')){ m.remove(); show('import'); importScreen(); } return; }
    }
    if (t.id === 'dc-cadd'){ sync(); const p = TH.CSS_PRESETS.find(x => x[0] === $('#dc-cpre', m).value); if (p){ cssDraft = (cssDraft ? cssDraft + '\n\n' : '') + p[2]; dirty = true; draw(); toast('CSS 끝에 넣었어요 — [저장]을 눌러야 홈에 나와요'); } return; }
    if (t.id === 'dc-cclr'){ if (await confirmBox('커스텀 CSS를 전부 비울까요?')){ cssDraft = ''; dirty = true; draw(); } return; }
    if (t.id === 'dc-newbgm'){ sync(); side.push({ t: 'bgm', col: 'r', title: '', url: '', style: 'f-pill' }); draw(); return; }
    if (t.id === 'dc-newbanner'){ sync(); side.push({ t: 'banner', col: 'l', label: 'BANNERS', items: [] }); draw(); return; }
    const b = t.closest('.dc-banner'); if (!b) return;
    const w = side[+b.dataset.bi];
    if (t.matches('[data-bdel]')){ sync(); side.splice(+b.dataset.bi, 1); draw(); return; }
    if (t.matches('[data-idel]')){ sync(); w.items.splice(+t.closest('.dc-item').dataset.ii, 1); draw(); return; }
    if (t.matches('[data-itext]')){ sync(); w.items = w.items || []; w.items.push({ h: 'link', name: '새 배너', url: '' }); draw(); return; }
  });
  body.addEventListener('input', e => { if (e.target.matches('[data-wq]')){ wq = e.target.value; const pos = e.target.selectionStart; draw(); const q = body.querySelector('[data-wq]'); q.focus(); q.setSelectionRange(pos, pos); } });
  // 위젯 편집: 배너 · 음악은 큰 화면, 나머지는 작은 창 (저장 전 복사본을 고쳐요)
  const editW = i => {
    const w = side[i]; if (!w) return;
    if (w.t === 'banner'){ go('widgets', 'banner'); return; }
    if (w.t === 'bgm'){ go('widgets', 'bgm'); return; }
    widgetSettings(i, side, () => { dirty = true; $('#ld-dirty', m).textContent = '● 저장 안 한 내용이 있어요'; draw(); });
  };
  body.addEventListener('change', async e => {
    if (!e.target.matches('[data-iadd]')) return;
    const b = e.target.closest('.dc-banner'), w = side[+b.dataset.bi], files = [...e.target.files];
    sync(); toast('배너 올리는 중… (' + files.length + '장)');
    for (const f of files){ const url = await uploadImage(f); (w.items = w.items || []).push({ img: url, url: '' }); }
    draw();
  });
  $('.ll-cancel', m).onclick = async () => { if (dirty && !(await confirmBox('저장 안 한 꾸미기가 있어요. 그냥 닫을까요?'))) return; m.remove(); if (previewed){ renderMode(); route(); } };
  m.addEventListener('click', e => { if (e.target === m) e.stopImmediatePropagation(); }, true);   // 바깥을 눌러도 안 닫혀요
  $('.ll-save', m).onclick = async () => {
    if (!(await saveAll())) return;
    bgmStop(); if (ytPre){ ytPre.remove(); ytPre = null; ytPreId = ''; }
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
// 주인(관리자) 계정인지: 초대코드 목록을 볼 수 있으면 주인이에요
let adminP = null;
const amAdmin = () => adminP || (adminP = user ? getDocs(query(collection(db, 'invites'), limit(1))).then(() => true, () => false) : Promise.resolve(false));
const savedInvite = () => { try{ return sessionStorage.getItem('ll-invite') || ''; }catch(e){ return ''; } };
// 새 홈 문서 만들기 — 주인은 그냥, 다른 사람은 초대코드를 같이 「썼음」으로 바꿔요
async function createHome(name){
  const admin = await amAdmin();
  const code = admin ? '' : LD.cleanCode(($('#imp-code') || {}).value || savedInvite());
  if (!admin && !code) throw new Error('code');
  const b = writeBatch(db);
  b.set(doc(db, 'homes', HANDLE), { owner: user.uid, handle: HANDLE, name, createdAt: serverTimestamp(), ...(admin ? {} : { invite: code }) });
  if (!admin) b.update(doc(db, 'invites', code), { used: true, usedBy: user.uid, usedFor: HANDLE, usedAt: serverTimestamp() });
  await b.commit();
  try{ sessionStorage.removeItem('ll-invite'); }catch(e){}
}
async function importScreen(){
  show('import');
  const admin = user ? await amAdmin() : false;
  $('#view-import').innerHTML = '<div class="side imp"><h1>' + esc(HANDLE) + ' 홈 만들기</h1>' +
    (user && !admin ? '<p>초대코드<br><input id="imp-code" class="ll-in" placeholder="LAP-XXXX-XXXX" maxlength="20" autocomplete="off" style="text-transform:uppercase;letter-spacing:.06em;padding:10px 12px;font-size:15px" value="' + esc(savedInvite()) + '"></p>' : '') +
    (isOwnerCandidate() ? '<p>러브로그 백업 <b>.json</b> 파일을 골라 주세요. 러브로그에 올려둔 사진은 자동으로 이쪽 저장소로 옮겨요. (zip을 풀었다면 img 폴더 사진도 같이 골라도 돼요)</p><label class="own-btn">파일 고르기<input type="file" multiple hidden id="imp-files" accept=".json,image/*"></label><p class="imp-or">또는</p><button type="button" class="own-btn" id="imp-blank">빈 홈으로 시작하기</button><p id="imp-log" class="imp-log"></p>'
      : '<p>아직 열리지 않은 홈이에요.</p>') + '</div>';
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
  try{ await createHome(bk.deco?.name || HANDLE); }
  catch(e){ log(e && e.message === 'code' ? '초대코드를 넣어 주세요.' : '홈을 만들 수 없어요. 초대코드가 맞는지, 이미 쓰인 코드가 아닌지 확인해 주세요.'); return; }
  if (false) await setDoc(doc(db, 'homes', HANDLE), { owner: user.uid, handle: HANDLE, name: bk.deco?.name || HANDLE, createdAt: serverTimestamp() });
  // 러브로그 서버에 있는 사진은 1/31에 지워지니까 전부 내 저장소로 옮겨요
  const map = {}, local = bk.localImages || {};
  const raw = JSON.stringify(bk);
  const urls = [...new Set((raw.match(/https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/lovelog[^"'\s)\\]+/g) || []).map(u => u.replace(/&amp;/g, '&')))];
  let n = 0, fail = 0;
  for (const url of urls){
    log('사진 옮기는 중… ' + (++n) + ' / ' + urls.length);
    try{
      const rel = local[url] || local[url.replace(/&/g, '&amp;')];
      let f = rel && imgs[rel.split('/').pop()];
      if (!f){
        const r = await fetch(url); if (!r.ok) throw 0;
        const bl = await r.blob(); f = new File([bl], 'x', { type: bl.type || 'image/jpeg' });
      }
      map[url] = await uploadImage(f);
    }catch(e){ fail++; }
  }
  if (fail) console.warn('못 옮긴 사진', fail);
  const swap = s => { let t = JSON.stringify(s); for (const [u, v] of Object.entries(map)){ t = t.split(u).join(v).split(u.replace(/&/g, '&amp;')).join(v); } return JSON.parse(t); };
  const deco = bk.deco, modes = {};
  for (const k of ['a', 'b']){
    const mm = deco.modes?.[k]; if (!mm?.snap) continue;
    const s = mm.snap;
    modes[k] = swap({
      name: mm.name || k.toUpperCase(), btn: mm.btn || '', col: mm.col || '#888', css: s.customCss || '',
      side: (s.side || []).map((w, wi) => ({ ...w, wi })).map(w => w.t === 'banner' ? { ...w, items: (w.items || []).map(it => it.h ? { h: it.h, name: (NEIGH[it.h] || [it.h])[0], url: (NEIGH[it.h] || [0, '#'])[1] } : { img: it.img, url: it.url || '' }) } : w),
      enterImg: s.enterImg || deco.enterImg || '', enterText: s.enterText ?? deco.enterText ?? '', homeName: s.homeName || 'GRID', galName: s.galName || 'GALLERY',
      head: { mode: s.headMode || deco.headMode || 'none', h: s.headH || deco.headH || 380, sec: s.hdSec || deco.hdSec || 5,
        imgs: (deco.heroImgs || []).map(x => ({ img: x.img, x: x.x ?? 50, y: x.y ?? 50 })).filter(x => x.img).concat(s.heroImg || deco.heroImg ? [{ img: s.heroImg || deco.heroImg, x: 50, y: 50 }] : []),
        over: deco.hdOver || '', name: deco.hdName === false ? '' : (deco.name || ''), sub: deco.hdSub === false ? '' : (deco.sub || '') },
      bgImg: s.bgImg || '', bgHtml: s.bgHtml || '', bgDim: s.bgDim ?? 34, pri: s.priColor || '', bgC: s.bgC || '',
      theme: s.theme || deco.theme || 'default', catShape: s.catShape || deco.catShape || 'pill'
    });
  }
  if (!Object.keys(modes).length) modes.a = swap({ name: 'A', css: deco.customCss || '', side: deco.side || [], homeName: deco.homeName || 'HOME', galName: deco.galName || 'GALLERY', enterImg: deco.enterImg || '', enterText: deco.enterText || '' });
  const cats = [...new Set((bk.posts || []).map(p => p.cat).filter(Boolean))].sort();
  log('꾸미기 저장 중…');
  await updateDoc(doc(db, 'homes', HANDLE), { modes, def: deco.modes?.def || 'a', cats: cats.length ? cats : ['DIARY'], gateBtn: deco.gateBtn || 'ENTER', gate: { off: !!deco.gateOff, color: deco.gateColor || '', btnC: deco.gateBtnC || '', grad: deco.gateGrad !== false, font: deco.gateFont || '' } });
  let i = 0;
  for (const p of bk.posts || []){
    log('글 옮기는 중… ' + (++i) + ' / ' + bk.posts.length);
    const locked = !!p.secret, body = swap(p.body || '');
    await setDoc(doc(db, 'homes', HANDLE, 'posts', p.id), { title: p.title || '', cat: p.cat || cats[0], date: p.date || today(), at: Date.parse((p.date || '').replace(/\./g, '-')) || Date.now(),
      pinned: !!p.pinned, feat: !!p.feat, sub: p.subt || '', priv: !!p.priv, locked, excerpt: locked || p.priv ? '' : (p.excerpt || ''), body: locked ? '' : body });
    if (locked) await setDoc(doc(db, 'homes', HANDLE, 'locked', p.id), { body });
  }
  for (const g of bk.gallery || []){
    await setDoc(doc(db, 'homes', HANDLE, 'gallery', g.id), { img: swap(g.img), priv: !!g.priv, title: g.title || '', at: Date.now() });
  }
  log('다 옮겼어요! 새로고침할게요.');
  setTimeout(() => location.reload(), 1200);
}

async function blankHome(){
  try{
    try{ await createHome(HANDLE); }
    catch(e){ $('#imp-log').textContent = e && e.message === 'code' ? '초대코드를 넣어 주세요.' : '홈을 만들 수 없어요. 초대코드가 맞는지, 이미 쓰인 코드가 아닌지 확인해 주세요.'; return; }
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
document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG' && !e.target.closest('.wr')) e.preventDefault(); });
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

function gate(pv){
  let seen = false; try{ seen = sessionStorage.getItem('ll-gate-' + HANDLE) === '1'; }catch(e){}
  const M = pv ? { ...D.modes[mode], enterImg: pv.enterImg, enterText: pv.enterText } : D.modes[mode], G = pv ? pv.gate : (D.gate || {});
  if (!pv){
    if (seen || G.off || !(M.enterImg || M.enterText)) return;
    if (G.skipPost && /^#\/?p\//.test(location.hash)) return;   // 글 주소로 바로 오면 대문 건너뛰기
  }
  const vgc = $('#view-gate'); [...vgc.classList].filter(c => /^(gs|gp)-/.test(c)).forEach(c => vgc.classList.remove(c));
  if (G.shape) vgc.classList.add('gs-' + G.shape);
  if (G.pos) vgc.classList.add('gp-' + G.pos);
  const pri = M.pri || M.col || '#888', bg = M.bgC || '#0b0b0d';
  const vg0 = $('#view-gate');
  // 인라인 대신 CSS 변수로 넣어서, 꾸미기(사용자 CSS)가 있으면 그게 이기게 해요
  vg0.style.setProperty('--gimg', M.enterImg ? 'url("' + M.enterImg + '")' : 'none');
  $('#enter-cover').style.filter = '';
  vg0.style.setProperty('--gbg', bg);
  vg0.style.setProperty('--gshade', M.enterImg ? 'linear-gradient(transparent 40%,rgba(0,0,0,.55))' : (G.grad !== false ? 'radial-gradient(120% 90% at 50% 110%,' + pri + '66,transparent 60%),linear-gradient(180deg,' + bg + ',color-mix(in srgb,' + bg + ' 70%,' + pri + '))' : 'none'));
  const tag = pv ? pv.gateTag : D.gateTag;
  $('#enter-over').textContent = tag ? tag : '@' + String(HANDLE).toUpperCase();
  const vg = $('#view-gate'); vg.style.setProperty('--gc', G.color || '#fff'); vg.style.setProperty('--gb', G.btnC || G.color || '#fff');
  if (G.font) vg.style.fontFamily = G.font;
  $('#gate-name').textContent = D.name;
  $('#enter-text').textContent = M.enterText || '';
  $('#gate-go').textContent = (pv ? pv.gateBtn : D.gateBtn) || 'ENTER';
  vgc.style.fontFamily = G.font || '';
  $('#view-gate').classList.remove('hidden');
  $('#gate-go').onclick = () => { $('#view-gate').classList.add('hidden'); $('#view-gate').style.zIndex = ''; if (pv) return; try{ sessionStorage.setItem('ll-gate-' + HANDLE, '1'); }catch(e){} autoBgm(); };
}

let first = true;
onAuthStateChanged(auth, async u => {
  user = u;
  if (LANDING){
    document.body.classList.remove('loading');
    const domains = {}; Object.entries(C.homes || {}).forEach(([d, h]) => { if (!d.startsWith('www.') && !domains[h]) domains[h] = d; });
    LD.render({ db, user: u, toast, domains, F: { getDocs, getDoc, doc, collection, query, where, limit, setDoc, deleteDoc, serverTimestamp },
      login: () => signInWithPopup(auth, new GoogleAuthProvider()).catch(() => toast('로그인을 못 했어요')), logout: () => signOut(auth) });
    return;
  }
  if (FOREIGN && !u){
    document.body.classList.remove('loading'); show('import');
    $('#view-import').innerHTML = '<div class="side imp"><h1>@' + esc(HANDLE) + '</h1><p>이 주소에서는 홈 주인만 볼 수 있어요. 오른쪽 위 <b>LOGIN</b>으로 로그인해 주세요.</p><p><a href="/">→ ' + esc(HOST_HOME) + ' 홈으로 가기</a></p></div>';
    return;
  }
  $('#tb-login').textContent = u ? 'LOGOUT' : 'LOGIN';
  let denied = false;
  try{ await load(); }catch(e){ console.error(e); D = null; denied = e && e.code === 'permission-denied'; }
  document.body.classList.remove('loading');
  if (!D && denied){ show('import'); $('#view-import').innerHTML = '<div class="side imp"><h1>Not found</h1><p>없는 홈이에요. 주소가 바뀌었거나 닫힌 홈일 수 있어요.</p></div>'; return; }
  if (!D){ importScreen(); return; }
  if (first){
    const saved = store.get('ll-mode-' + HANDLE);
    mode = D.modes[saved] ? saved : (D.modes[D.def] ? D.def : 'a');
    // 들어올 때마다 A/B 테마 중 하나를 랜덤으로 (꾸미기에서 켠 홈만)
    let seenG = false; try{ seenG = sessionStorage.getItem('ll-gate-' + HANDLE) === '1'; }catch(e){}
    if (D.rndMode && !seenG && D.modes.a && D.modes.b) mode = Math.random() < .5 ? 'a' : 'b';
    const pm = X.pickMode(D); if (pm && (D.dualOff || !D.modes.b || !seenG)) mode = pm;   // 듀얼 끔 · 시간에 따라
  }
  renderMode(); ownerBar();
  if (first) gate();
  first = false;
});
