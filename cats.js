// Love Lap 카테고리 관리 — 순서 끌어 바꾸기 · 이름 · 하위 카테고리 · 숨기기 · 사진 버튼 · 글 목록 모양 · 고정 탭
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);

// 메뉴 순서: '__home' · '__gal' · '__all' 은 고정 탭, 나머지는 카테고리 이름
export function navOrder(D){
  const cats = D.cats || [];
  let nav = (D.nav || []).filter(k => k.startsWith('__') || cats.includes(k));
  if (!nav.length){ nav = ['__home', ...cats, '__all']; nav.splice(2, 0, '__gal'); }   // 원래 순서: 홈 · 첫 카테고리 · 갤러리 · … · ALL
  ['__home', '__gal', '__all'].forEach(k => { if (!nav.includes(k)) nav.push(k); });
  cats.forEach(c => { if (!nav.includes(c)) nav.splice(nav.indexOf('__all'), 0, c); });
  return nav;
}
export const metaOf = (D, c) => (D.catMeta || {})[c] || {};
export const childrenOf = (D, c) => (D.cats || []).filter(x => metaOf(D, x).parent === c);
// 이 카테고리 글 목록에 같이 보일 카테고리 (상위면 하위까지)
export const familyOf = (D, c) => [c, ...childrenOf(D, c)];

/* ───────── 메뉴 줄 그리기 ───────── */
const CSS = `
#catbar a.cb-img{padding:0!important;border:0!important;background:none!important;line-height:0}
#catbar a.cb-img img{height:var(--cbh,34px);width:auto;display:block;border-radius:4px;outline:2px solid transparent;outline-offset:2px;transition:outline-color .2s}
#catbar a.cb-img.on img{outline-color:var(--pri)}
#catbar a.cb-sub{display:none;font-size:.9em;opacity:.85}
#catbar a.cb-sub::before{content:"↳ ";opacity:.6}
#catbar.sub-open a.cb-sub.of-open{display:inline-block}
#catbar a.cb-par .cb-ar{font-size:.8em;margin-left:4px;opacity:.7}
.post-grid{display:grid;grid-template-columns:repeat(var(--gc,3),minmax(0,1fr));gap:12px}
.post-grid a{position:relative;display:block;aspect-ratio:1;overflow:hidden;background:var(--card);border:1px solid var(--line);text-decoration:none;color:#fff}
.post-grid img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}
.post-grid a:hover img{transform:scale(1.04)}
.post-grid .gt{position:absolute;left:0;right:0;bottom:0;padding:24px 10px 8px;font-size:12px;font-weight:700;background:linear-gradient(transparent,rgba(0,0,0,.7))}
.post-grid .noimg{display:grid;place-items:center;height:100%;padding:12px;color:var(--tx);font-size:13px;text-align:center}
@media(max-width:640px){.post-grid{--gc:2!important}}
.post-rows{display:flex;flex-direction:column}
.post-rows a{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:baseline;padding:12px 4px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--tx)}
.post-rows .rd{font:11px 'IBM Plex Mono',monospace;color:var(--muted)}.post-rows b{font-size:15px}.post-rows .rx{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw}
.bd-desc{margin:-6px 0 18px;font-size:13px;color:var(--muted)}
/* 관리 창 */
.cm-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px;border:1px solid #e3dfd8;border-radius:10px;background:#fff;margin-bottom:6px}
.cm-row.sub{margin-left:26px;background:#fbfaf7}
.cm-row.fixed{background:#f6f4ef}
.cm-row.drag{opacity:.4}.cm-row.over{box-shadow:0 -3px 0 #111}
.cm-grip{cursor:grab;padding:4px 6px;color:#999;user-select:none;touch-action:none;font-size:16px}
.cm-row input.cm-n{flex:1 1 140px;min-width:0;padding:8px 10px;border:1px solid #d8d4cf;border-radius:8px;font:15px 'Pretendard Variable',sans-serif}
.cm-row select{padding:7px 8px;border:1px solid #d8d4cf;border-radius:8px;font:13px 'Pretendard Variable',sans-serif;background:#fff;max-width:150px}
.cm-ic{min-width:32px;height:32px;border:1px solid #d8d4cf;border-radius:8px;background:#fff;cursor:pointer;font-size:13px}
.cm-ic.on{background:#111;color:#fff;border-color:#111}
.cm-ic:disabled{opacity:.3;cursor:default}
.cm-more{flex-basis:100%;display:none;gap:8px;flex-wrap:wrap;align-items:center;padding:6px 0 0 30px;font-size:12px;color:#666}
.cm-row.open .cm-more{display:flex}
.cm-more img{height:30px;border-radius:4px;border:1px solid #ddd}
.cm-more input[type=text]{flex:1 1 200px;padding:7px 9px;border:1px solid #d8d4cf;border-radius:8px;font:13px 'Pretendard Variable',sans-serif}
.cm-tag{font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:#999;padding:0 4px}
`;
function css(){ if ($('#ll-cats-css')) return; const s = document.createElement('style'); s.id = 'll-cats-css'; s.textContent = CSS; document.head.prepend(s); }

// 메뉴 줄 HTML (app.js renderCatbar 가 써요)
export function catbarItems(D, M, cur){
  css();
  const nav = navOrder(D), T = D.tabs || {}, out = [];
  const curCat = cur && !cur.startsWith('__') ? cur : '';
  const openPar = curCat ? (metaOf(D, curCat).parent || curCat) : '';
  nav.forEach(k => {
    if (k === '__home') return out.push({ k: 'home', l: M.homeName || 'GRID' });
    if (k === '__gal'){ if (!T.galHide) out.push({ k: '__gal', l: M.galName || 'GALLERY', img: T.galImg }); return; }
    if (k === '__all'){ if (!T.allHide) out.push({ k: 'recent', l: T.allName || 'ALL', img: T.allImg }); return; }
    const m = metaOf(D, k); if (m.hide || m.parent) return;
    const kids = childrenOf(D, k).filter(x => !metaOf(D, x).hide);
    out.push({ k, l: k, img: m.img, par: kids.length > 0 });
    kids.forEach(x => out.push({ k: x, l: x, img: metaOf(D, x).img, sub: true, open: openPar === k }));
  });
  return out.map(x => '<a data-c="' + esc(x.k) + '" class="' + (x.img ? 'cb-img ' : '') + (x.sub ? 'cb-sub ' : '') + (x.open ? 'of-open ' : '') + (x.par ? 'cb-par' : '') + '" title="' + esc(x.l) + '">' +
    (x.img ? '<img src="' + esc(x.img) + '" alt="' + esc(x.l) + '" draggable="false">' : esc(x.l) + (x.par && D.tabs?.arrow !== false ? '<span class="cb-ar">▾</span>' : '')) + '</a>').join('');
}

/* ───────── 글 목록 모양 ───────── */
const firstImg = p => { const m = String(p.body || '').match(/<img[^>]+src="([^"]+)"/i); return p.thumb || (m ? m[1].replace(/&amp;/g, '&') : ''); };
export function boardList(D, c, list, cardHtml){
  css();
  const m = c ? metaOf(D, c) : {}, view = m.view || 'card';
  const desc = m.desc ? '<p class="bd-desc">' + esc(m.desc) + '</p>' : '';
  if (!list.length) return { desc, html: '' };
  if (view === 'grid') return { desc, html: '<div class="post-grid" style="--gc:' + (+m.cols || 3) + '">' + list.map(p => { const im = !p.locked && !p.priv ? firstImg(p) : ''; return '<a href="#/p/' + esc(p.id) + '">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy" draggable="false"><span class="gt">' + esc(p.title) + '</span>' : '<span class="noimg">' + esc(p.title) + '</span>') + '</a>'; }).join('') + '</div>' };
  if (view === 'row') return { desc, html: '<div class="post-rows">' + list.map(p => '<a href="#/p/' + esc(p.id) + '"><span class="rd">' + esc(p.date) + '</span><b>' + (p.pinned ? '📌 ' : '') + esc(p.title) + '</b><span class="rx">' + (p.locked ? '🔒' : p.priv ? '🔏' : esc(String(p.excerpt || '').slice(0, 40))) + '</span></a>').join('') + '</div>' };
  return { desc, html: '<div class="post-list">' + list.map(cardHtml).join('') + '</div>' };
}

/* ───────── 꾸미기 창 「카테고리」 탭 ───────── */
export function makeDraft(D, M){
  const nav = navOrder(D);
  return {
    rows: nav.map(k => k.startsWith('__') ? { k, fixed: true } : { k, orig: k, name: k, ...JSON.parse(JSON.stringify(metaOf(D, k))) }),
    tabs: JSON.parse(JSON.stringify(D.tabs || {})), homeName: M.homeName || 'GRID', galName: M.galName || 'GALLERY', open: null,
    counts: Object.fromEntries((D.cats || []).map(c => [c, D.posts.filter(p => p.cat === c).length]))
  };
}
const VIEWS = [['card', '카드'], ['row', '한 줄씩'], ['grid', '사진 격자']];
export function section(X){
  css();
  const cats = X.rows.filter(r => !r.fixed && !r.del);
  const parentOpts = r => '<option value="">상위 없음</option>' + cats.filter(c => c !== r && !c.parent && c.name).map(c => '<option value="' + esc(c.name) + '"' + (r.parent === c.name ? ' selected' : '') + '>↳ ' + esc(c.name) + ' 아래로</option>').join('');
  const vis = X.rows.filter(r => !r.del);
  const row = (r, i) => {
    const up = '<button type="button" class="cm-ic" data-cup="' + i + '" title="위로"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="cm-ic" data-cdn="' + i + '" title="아래로"' + (i === vis.length - 1 ? ' disabled' : '') + '>↓</button>';
    if (r.fixed){
      const T = X.tabs;
      if (r.k === '__home') return '<div class="cm-row fixed" data-i="' + i + '"><span class="cm-grip" data-grip>⋮⋮</span><input class="cm-n" data-cfx="homeName" value="' + esc(X.homeName) + '" placeholder="GRID"><span class="cm-tag">홈 탭</span>' + up + '</div>';
      const g = r.k === '__gal', hide = g ? T.galHide : T.allHide, img = g ? T.galImg : T.allImg;
      return '<div class="cm-row fixed' + (X.open === r.k ? ' open' : '') + '" data-i="' + i + '"><span class="cm-grip" data-grip>⋮⋮</span><input class="cm-n" data-cfx="' + (g ? 'galName' : 'allName') + '" value="' + esc(g ? X.galName : (T.allName || 'ALL')) + '"><span class="cm-tag">' + (g ? '갤러리 탭' : '전체 글 탭') + '</span>' +
        '<button type="button" class="cm-ic' + (hide ? ' on' : '') + '" data-cfhide="' + r.k + '" title="메뉴에서 숨기기">' + (hide ? '숨김' : '보임') + '</button><button type="button" class="cm-ic" data-copen="' + r.k + '" title="더 보기">⋯</button>' + up +
        '<div class="cm-more">메뉴 버튼 사진 ' + (img ? '<img src="' + esc(img) + '" alt=""><button type="button" class="cm-ic" data-cfimgx="' + r.k + '">빼기</button>' : '') + '<label class="cm-ic" style="display:inline-grid;place-items:center;padding:0 8px">올리기<input type="file" accept="image/*" hidden data-cfimg="' + r.k + '"></label></div></div>';
    }
    return '<div class="cm-row' + (r.parent ? ' sub' : '') + (X.open === r.k ? ' open' : '') + '" data-i="' + i + '"><span class="cm-grip" data-grip>⋮⋮</span><input class="cm-n" data-cn="' + i + '" value="' + esc(r.name) + '" placeholder="카테고리 이름" maxlength="24">' +
      '<span class="cm-tag">' + (X.counts[r.orig] || 0) + '개</span>' +
      '<button type="button" class="cm-ic' + (r.hide ? ' on' : '') + '" data-chide="' + i + '" title="메뉴에서 숨기기 (글 주소로는 열려요)">' + (r.hide ? '숨김' : '보임') + '</button>' +
      '<button type="button" class="cm-ic" data-copen="' + esc(r.k) + '" title="더 보기">⋯</button>' + up + '<button type="button" class="cm-ic" data-cdel="' + i + '" title="지우기">✕</button>' +
      '<div class="cm-more"><select data-cpar="' + i + '">' + parentOpts(r) + '</select><select data-cview="' + i + '">' + VIEWS.map(([v, n]) => '<option value="' + v + '"' + ((r.view || 'card') === v ? ' selected' : '') + '>글 목록: ' + n + '</option>').join('') + '</select>' +
      ((r.view === 'grid') ? '<select data-ccols="' + i + '">' + [2, 3, 4].map(n => '<option value="' + n + '"' + ((+r.cols || 3) === n ? ' selected' : '') + '>' + n + '칸</option>').join('') + '</select>' : '') +
      '<input type="text" data-cdesc="' + i + '" value="' + esc(r.desc || '') + '" placeholder="목록 위 소개 한 줄 (선택)">' +
      '<span>메뉴 버튼 사진</span>' + (r.img ? '<img src="' + esc(r.img) + '" alt=""><button type="button" class="cm-ic" data-cimgx="' + i + '">빼기</button>' : '') + '<label class="cm-ic" style="display:inline-grid;place-items:center;padding:0 8px">올리기<input type="file" accept="image/*" hidden data-cimg="' + i + '"></label></div></div>';
  };
  return '<p class="dc-tip">⋮⋮ 를 끌거나 ↑↓ 로 메뉴 순서를 바꿔요. ⋯ 를 누르면 하위 카테고리 · 글 목록 모양 · 사진 버튼을 정할 수 있어요. 이름을 바꾸면 그 카테고리 글들도 같이 옮겨져요.</p>' +
    '<label class="dx-chk"><input type="checkbox" data-arrow' + (X.tabs.arrow !== false ? ' checked' : '') + '>하위가 있는 탭 이름 뒤에 ▾ 표시</label>' +
    '<div class="cm-list">' + vis.map(row).join('') + '</div><button type="button" class="dc-add" data-addcat style="margin-top:6px">＋ 카테고리 추가</button>';
}
export function sync(body, X){
  const vis = X.rows.filter(r => !r.del);
  body.querySelectorAll('[data-cn]').forEach(i => { vis[+i.dataset.cn].name = i.value.trim(); });
  body.querySelectorAll('[data-cfx]').forEach(i => { const k = i.dataset.cfx; if (k === 'allName') X.tabs.allName = i.value.trim(); else X[k] = i.value.trim(); });
  body.querySelectorAll('[data-cpar]').forEach(s => { vis[+s.dataset.cpar].parent = s.value; });
  body.querySelectorAll('[data-cview]').forEach(s => { vis[+s.dataset.cview].view = s.value; });
  body.querySelectorAll('[data-ccols]').forEach(s => { vis[+s.dataset.ccols].cols = +s.value; });
  body.querySelectorAll('[data-cdesc]').forEach(s => { vis[+s.dataset.cdesc].desc = s.value.trim(); });
  const ar = body.querySelector('[data-arrow]'); if (ar) X.tabs.arrow = ar.checked;
}
export function bind(body, X, redraw, deps){
  const vis = () => X.rows.filter(r => !r.del);
  const move = (from, to) => { const v = vis(); const a = v[from], b = v[to]; if (!a || !b) return; const ia = X.rows.indexOf(a), ib = X.rows.indexOf(b); X.rows.splice(ia, 1); X.rows.splice(ib, 0, a); };
  body.addEventListener('click', async e => {
    const t = e.target, g = n => t.closest('[data-' + n + ']')?.dataset[n];
    if (g('cup') != null){ sync(body, X); const i = +g('cup'); move(i, i - 1); redraw(); return; }
    if (g('cdn') != null){ sync(body, X); const i = +g('cdn'); move(i, i + 1); redraw(); return; }
    if (g('chide') != null){ sync(body, X); const r = vis()[+g('chide')]; r.hide = !r.hide; redraw(); return; }
    if (g('cfhide')){ sync(body, X); const k = g('cfhide') === '__gal' ? 'galHide' : 'allHide'; X.tabs[k] = !X.tabs[k]; redraw(); return; }
    if (g('copen')){ sync(body, X); X.open = X.open === g('copen') ? null : g('copen'); redraw(); return; }
    if (g('cimgx') != null){ sync(body, X); vis()[+g('cimgx')].img = ''; redraw(); return; }
    if (g('cfimgx')){ sync(body, X); X.tabs[g('cfimgx') === '__gal' ? 'galImg' : 'allImg'] = ''; redraw(); return; }
    if (t.closest('[data-addcat]')){ sync(body, X); const k = '+new' + Date.now(); X.rows.splice(X.rows.findIndex(r => r.k === '__all'), 0, { k, name: '', orig: '' }); X.open = null; redraw(); body.querySelector('.cm-list .cm-row:nth-last-child(2) .cm-n')?.focus(); return; }
    if (g('cdel') != null){
      sync(body, X); const r = vis()[+g('cdel')], n = X.counts[r.orig] || 0;
      if (vis().filter(x => !x.fixed).length <= 1){ deps.toast('카테고리는 하나는 있어야 해요'); return; }
      const others = vis().filter(x => !x.fixed && x !== r && x.name);
      if (n && !(await deps.confirm('「' + r.name + '」의 글 ' + n + '개를 「' + others[0].name + '」로 옮기고 카테고리를 지울까요? (저장을 눌러야 실제로 바뀌어요)'))) return;
      r.del = true; r.moveTo = others[0].name;
      X.rows.forEach(x => { if (x.parent === r.name) x.parent = ''; });
      redraw();
    }
  });
  body.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.cpar != null || t.dataset.cview != null){ sync(body, X); redraw(); return; }
    const f = t.files && t.files[0]; if (!f) return;
    sync(body, X); deps.toast('올리는 중…');
    try{
      const url = await deps.upload(f);
      if (t.dataset.cimg != null) vis()[+t.dataset.cimg].img = url; else X.tabs[t.dataset.cfimg === '__gal' ? 'galImg' : 'allImg'] = url;
      redraw();
    }catch(err){ deps.toast('못 올렸어요'); }
  });
  // ⋮⋮ 끌어서 순서 바꾸기
  body.addEventListener('pointerdown', e => {
    if (!e.target.closest('[data-grip]')) return;
    e.preventDefault(); sync(body, X);
    const row = e.target.closest('.cm-row'), from = +row.dataset.i; let to = from;
    row.classList.add('drag');
    const mv = ev => {
      body.querySelectorAll('.cm-row.over').forEach(x => x.classList.remove('over'));
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.cm-row'); if (!el) return;
      to = +el.dataset.i; el.classList.add('over');
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); row.classList.remove('drag'); if (to !== from){ const v = vis(); const a = v[from]; X.rows.splice(X.rows.indexOf(a), 1); X.rows.splice(X.rows.indexOf(v[to]) + (to > from ? 1 : 0), 0, a); } redraw(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
}
// 저장할 값: 카테고리 목록 · 메타 · 메뉴 순서 · 이름 바뀐 것 · 지운 것
export function commit(X){
  const live = X.rows.filter(r => !r.fixed && !r.del && r.name);
  const names = live.map(r => r.name);
  if (new Set(names).size !== names.length) return { error: '같은 이름의 카테고리가 두 개 있어요' };
  if (!names.length) return { error: '카테고리는 하나는 있어야 해요' };
  const renames = {}, deleted = {};
  live.forEach(r => { if (r.orig && r.orig !== r.name) renames[r.orig] = r.name; });
  X.rows.filter(r => r.del && r.orig).forEach(r => { deleted[r.orig] = renames[r.moveTo] || r.moveTo; });
  const catMeta = {};
  live.forEach(r => {
    const m = {}; ['hide', 'img', 'view', 'cols', 'desc'].forEach(k => { if (r[k]) m[k] = r[k]; });
    if (r.parent && names.includes(r.parent) && r.parent !== r.name) m.parent = r.parent;
    if (Object.keys(m).length) catMeta[r.name] = m;
  });
  const nav = X.rows.filter(r => !r.del && (r.fixed || r.name)).map(r => r.fixed ? r.k : r.name);
  return { cats: names, catMeta, nav, tabs: X.tabs, homeName: X.homeName || 'GRID', galName: X.galName || 'GALLERY', renames, deleted };
}
