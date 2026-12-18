// 연재 묶기 — 글을 「연재」로 묶어서 1화·2화 순서, 이전/다음 화, 연재 목록 페이지를 만들어요.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let done = false;
export function css(){
  if (done) return; done = true;
  const s = document.createElement('style'); s.id = 'll-series-css';
  s.textContent = `
.sr-box{margin:0 0 22px;padding:14px 16px;border:1px solid var(--line);border-radius:10px;background:color-mix(in srgb,var(--pri) 7%,var(--card))}
.sr-box.end{margin:26px 0 0}
.sr-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.sr-k{font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.18em;color:var(--pri)}
.sr-name{font-weight:700;color:var(--ink,var(--tx));text-decoration:none}.sr-name:hover{text-decoration:underline}
.sr-pos{margin-left:auto;font:500 11px 'IBM Plex Mono',monospace;color:var(--muted)}
.sr-bar{height:3px;margin:10px 0 0;border-radius:3px;background:color-mix(in srgb,var(--pri) 18%,transparent);overflow:hidden}.sr-bar i{display:block;height:100%;background:var(--pri)}
.sr-nav{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.sr-nav a,.sr-nav span{display:flex;flex-direction:column;gap:3px;min-width:0;padding:10px 12px;border:1px solid var(--line);border-radius:8px;color:var(--tx);text-decoration:none;font-size:13px}
.sr-nav a:hover{border-color:var(--pri)}.sr-nav span{opacity:.35}
.sr-nav small{font:500 10px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:var(--pri)}
.sr-nav b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sr-nav .nx{text-align:right;align-items:flex-end}
.sr-all{margin-top:10px;border:0;background:none;padding:0;color:var(--muted);font:500 12px inherit;cursor:pointer}
.sr-list{list-style:none;margin:10px 0 0;padding:0;max-height:300px;overflow:auto}
.sr-list[hidden]{display:none}
.sr-list a{display:flex;gap:12px;padding:8px 4px;border-top:1px dashed var(--line);color:var(--tx);text-decoration:none;font-size:13px}
.sr-list a.on{color:var(--pri);font-weight:700}
.sr-list em{flex:none;width:44px;font:500 11px 'IBM Plex Mono',monospace;font-style:normal;color:var(--pri)}
.sr-list span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sr-list i{flex:none;font:500 11px 'IBM Plex Mono',monospace;font-style:normal;color:var(--muted)}
.sr-chip{display:inline-block;margin:0 6px 0 0;padding:1px 7px;border-radius:99px;background:color-mix(in srgb,var(--pri) 20%,transparent);color:var(--pri);font:600 10.5px 'Pretendard Variable',sans-serif;vertical-align:2px;white-space:nowrap}
.sr-page h2{margin:4px 0 6px}.sr-page .sr-meta{color:var(--muted);font-size:13px;margin:0 0 18px}
.sr-page .sr-list{max-height:none}
.sr-page .sr-list a{padding:13px 6px;font-size:14.5px}
.sr-first{display:inline-block;margin:0 0 6px;padding:9px 16px;border-radius:8px;background:var(--pri);color:#fff;text-decoration:none;font-size:13px;font-weight:600}
.sr-ed{display:grid;grid-template-columns:1fr 90px;gap:8px}
.ww-sr{list-style:none;margin:0;padding:0}
.ww-sr li{display:flex;align-items:baseline;gap:8px;padding:7px 0;border-bottom:1px dashed var(--line)}
.ww-sr a{flex:1;min-width:0;color:var(--tx);text-decoration:none;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ww-sr i{flex:none;font:500 11px 'IBM Plex Mono',monospace;font-style:normal;color:var(--pri)}
`;
  document.head.appendChild(s);
}

const vis = (D, isOwner) => D.posts.filter(p => isOwner || !p.priv);
// 연재 이름들 (최근에 글이 올라온 순)
export function names(D, isOwner){
  const last = {};
  vis(D, isOwner).forEach(p => { if (p.series) last[p.series] = Math.max(last[p.series] || 0, p.at || 0); });
  return Object.keys(last).sort((a, b) => last[b] - last[a]);
}
// 한 연재의 글들 — 화 번호를 적었으면 그 순서, 아니면 올린 순서
export function list(D, name, isOwner){
  return vis(D, isOwner).filter(p => p.series === name)
    .sort((a, b) => ((+a.ep || 1e9) - (+b.ep || 1e9)) || ((a.at || 0) - (b.at || 0)));
}
const epOf = (p, i) => (+p.ep || i + 1) + '화';

// 글쓰기 화면의 칸
export function editorField(p, D){
  css();
  const ns = names(D, true);
  return '<label class="wr-pf">연재 (같은 이름끼리 묶여요 · 비우면 연재 아님)<span class="sr-ed"><input id="ed-ser" list="ed-ser-l" value="' + esc(p.series || '') + '" placeholder="예: 시즌 1 — 패독의 봄" autocomplete="off">' +
    '<input id="ed-ep" type="number" min="1" value="' + esc(p.ep || '') + '" placeholder="몇 화"></span>' +
    '<datalist id="ed-ser-l">' + ns.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist></label>';
}
export function readEditor(m){
  const s = (m.querySelector('#ed-ser')?.value || '').trim().slice(0, 60);
  const e = parseInt(m.querySelector('#ed-ep')?.value, 10);
  return { series: s, ep: s && e > 0 ? e : null };
}

// 글 위 · 아래에 붙는 연재 상자
export function nav(D, p, isOwner, where){
  if (!p.series) return '';
  css();
  const L = list(D, p.series, isOwner), i = L.findIndex(x => x.id === p.id);
  if (i < 0) return '';
  const prev = L[i - 1], next = L[i + 1], link = '#/s/' + encodeURIComponent(p.series);
  const cell = (q, k, cls) => q ? '<a class="' + cls + '" href="#/p/' + esc(q.id) + '"><small>' + k + ' · ' + epOf(q, L.indexOf(q)) + '</small><b>' + esc(q.title) + '</b></a>' : '<span class="' + cls + '"><small>' + k + '</small><b>' + (cls === 'nx' ? '마지막 화예요' : '첫 화예요') + '</b></span>';
  if (where === 'top') return '<div class="sr-box"><div class="sr-top"><span class="sr-k">SERIES</span><a class="sr-name" href="' + link + '">' + esc(p.series) + '</a><span class="sr-pos">' + epOf(p, i) + ' / ' + L.length + '화</span></div>' +
    '<div class="sr-bar"><i style="width:' + ((i + 1) / L.length * 100).toFixed(1) + '%"></i></div></div>';
  return '<div class="sr-box end"><div class="sr-top"><span class="sr-k">SERIES</span><a class="sr-name" href="' + link + '">' + esc(p.series) + '</a><span class="sr-pos">' + epOf(p, i) + ' / ' + L.length + '화</span></div>' +
    '<div class="sr-nav">' + cell(prev, '◀ 이전 화', 'pv') + cell(next, '다음 화 ▶', 'nx') + '</div>' +
    '<button type="button" class="sr-all" data-sr-all>▾ 전체 회차 보기</button>' + listHtml(L, p.id, true) + '</div>';
}
function listHtml(L, cur, hidden){
  return '<ol class="sr-list"' + (hidden ? ' hidden' : '') + '>' + L.map((q, i) => '<li><a href="#/p/' + esc(q.id) + '"' + (q.id === cur ? ' class="on"' : '') + '><em>' + epOf(q, i) + '</em><span>' + (q.locked ? '🔒 ' : q.priv ? '🔏 ' : '') + esc(q.title) + '</span><i>' + esc(q.date) + '</i></a></li>').join('') + '</ol>';
}
export function bindNav(root){
  root.querySelectorAll('[data-sr-all]').forEach(b => b.onclick = () => { const l = b.nextElementSibling; l.hidden = !l.hidden; b.textContent = l.hidden ? '▾ 전체 회차 보기' : '▴ 접기'; });
}

// #/s/연재이름 — 연재 목록 페이지
export function page(D, name, isOwner){
  css();
  const L = list(D, name, isOwner);
  if (!L.length) return '<div class="sr-page"><h2>' + esc(name) + '</h2><p class="empty">이 연재에 글이 없어요.</p></div>';
  return '<div class="sr-page"><span class="sr-k">SERIES</span><h2>' + esc(name) + '</h2><p class="sr-meta">전체 ' + L.length + '화 · ' + esc(L[0].date) + ' ~ ' + esc(L[L.length - 1].date) + '</p>' +
    '<a class="sr-first" href="#/p/' + esc(L[0].id) + '">1화부터 읽기 →</a>' + listHtml(L, '', false) + '</div>';
}

// 글 목록의 제목 앞에 「연재 3화」 표시
export function chips(D, root, isOwner){
  css();
  root.querySelectorAll('a[href^="#/p/"]').forEach(a => {
    if (a.querySelector('.sr-chip')) return;
    const p = D.posts.find(x => x.id === decodeURIComponent(a.getAttribute('href').slice(4)));
    if (!p || !p.series) return;
    const L = list(D, p.series, isOwner), i = L.findIndex(x => x.id === p.id);
    const t = a.querySelector('b,h3,h4,.gt,.noimg,.pc-title') || a;
    t.insertAdjacentHTML('afterbegin', '<span class="sr-chip">' + esc(p.series.length > 12 ? p.series.slice(0, 12) + '…' : p.series) + ' ' + epOf(p, i) + '</span>');
  });
}

// 위젯: 연재 목록
export function widget(D, w, isOwner){
  css();
  const ns = names(D, isOwner).slice(0, +w.n || 6);
  return (w.label ? '<p class="label">' + esc(w.label) + '</p>' : '') + (ns.length ? '<ul class="ww-sr">' + ns.map(n => {
    const L = list(D, n, isOwner);
    return '<li><a href="#/s/' + encodeURIComponent(n) + '">' + esc(n) + '</a><i>' + L.length + '화</i></li>';
  }).join('') + '</ul>' : '<p class="mut" style="font-size:12px">글쓰기에서 「연재」 이름을 적으면 여기 모여요.</p>');
}
