// ✦ TEMPLATE — HTML 템플릿 둘러보기 · 미리보기 · 가져오기 · 올리기 (Love Lap 홈 주인들끼리 나눠 써요)
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
export const TAGS = ['어두움', '밝음', '카드형', '전체화면', '미니멀', '귀여움', '레트로', '페어', '캐릭터', '세계관'];
const PER = 12, MAX = 300000;

const CSS = `
.lt-wrap{padding:3vh 3vw!important;align-items:center!important;justify-content:center!important;background:rgba(10,10,12,.6)!important}
.lt-wrap>.ll-sheet{width:min(1100px,100%);height:min(880px,94vh);max-height:none;padding:0!important;border-radius:18px;overflow:hidden;background:#1b1b1e;color:#e9e7e3;display:flex;flex-direction:column}
.lt-hd{display:flex;align-items:center;gap:12px;padding:18px 22px;border-bottom:1px solid #2c2c31}
.lt-hd h2{margin:0;font:700 18px 'IBM Plex Mono',monospace;letter-spacing:.14em;color:#fff}.lt-hd .n{font:11px 'IBM Plex Mono',monospace;color:#8d8a85;letter-spacing:.14em}
.lt-hd .sp{flex:1}
.lt-btn{padding:9px 14px;border:1px solid #3a3a40;border-radius:999px;background:#232327;color:#e9e7e3;font:600 12.5px 'Pretendard Variable',sans-serif;cursor:pointer}
.lt-btn.pri{background:#b9a6ff;color:#111;border-color:#b9a6ff}.lt-btn.on{background:#e9e7e3;color:#111}
.lt-x{width:34px;height:34px;border:0;background:none;color:#aaa;font-size:18px;cursor:pointer}
.lt-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:14px 22px}
.lt-bar input{flex:1 1 200px;padding:9px 12px;border:1px solid #34343a;border-radius:10px;background:#202024;color:#e9e7e3;font:14px 'Pretendard Variable',sans-serif}
.lt-tags{display:flex;flex-wrap:wrap;gap:6px;padding:0 22px 12px}
.lt-tag{padding:6px 12px;border:1px solid #34343a;border-radius:999px;background:none;color:#bdbab4;font:12px 'Pretendard Variable',sans-serif;cursor:pointer}.lt-tag.on{background:#b9a6ff;color:#111;border-color:#b9a6ff}
.lt-body{flex:1;overflow-y:auto;padding:6px 22px 22px}
.lt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px}
.lt-card{cursor:pointer;border:1px solid #2c2c31;border-radius:12px;overflow:hidden;background:#202024;transition:transform .15s,border-color .15s}
.lt-card:hover{transform:translateY(-2px);border-color:#b9a6ff}
.lt-thumb{position:relative;aspect-ratio:4/3;background:#111;overflow:hidden}
.lt-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.lt-thumb iframe{position:absolute;left:0;top:0;width:400%;height:400%;transform:scale(.25);transform-origin:0 0;border:0;pointer-events:none;background:#fff}
.lt-meta{padding:10px 12px}.lt-meta b{display:block;font-size:14px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lt-meta span{font-size:11px;color:#8d8a85}.lt-meta i{font-style:normal;font-size:10.5px;color:#b9a6ff;margin-right:6px}
.lt-empty{padding:80px 20px;text-align:center;color:#8d8a85;line-height:1.8}
.lt-pg{display:flex;justify-content:center;gap:6px;margin-top:18px}.lt-pg button{min-width:32px;height:32px;border:1px solid #34343a;border-radius:8px;background:none;color:#ccc;cursor:pointer}.lt-pg button.on{background:#e9e7e3;color:#111}
.lt-det{display:grid;grid-template-columns:1fr 300px;gap:20px;height:100%}
.lt-pv{display:flex;flex-direction:column;min-height:0}
.lt-pvbar{display:flex;gap:6px;margin-bottom:10px}
.lt-frame{flex:1;min-height:420px;display:flex;justify-content:center;background:#111;border-radius:12px;overflow:hidden;padding:10px}
.lt-frame iframe{width:100%;height:100%;min-height:400px;border:0;border-radius:8px;background:#fff;transition:width .3s}
.lt-frame.m iframe{width:390px;max-width:100%}
.lt-info h3{margin:0 0 6px;font-size:20px;color:#fff}.lt-info .by{font-size:12px;color:#8d8a85;margin-bottom:10px}
.lt-info p{font-size:13px;line-height:1.7;color:#cfccc6;white-space:pre-wrap}
.lt-info .acts{display:flex;flex-direction:column;gap:8px;margin-top:16px}
.lt-form label{display:flex;flex-direction:column;gap:6px;margin:0 0 14px;font-size:13px;color:#bdbab4}
.lt-form input,.lt-form textarea{padding:10px 12px;border:1px solid #34343a;border-radius:10px;background:#202024;color:#e9e7e3;font:14px 'Pretendard Variable',sans-serif}
.lt-form textarea.code{min-height:260px;font:12.5px/1.55 'IBM Plex Mono',monospace}
.lt-form .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.lt-form .thumb{width:120px;aspect-ratio:4/3;object-fit:cover;border-radius:8px;border:1px solid #333}
@media(max-width:760px){.lt-wrap{padding:0!important}.lt-wrap>.ll-sheet{height:100%;border-radius:0}.lt-det{grid-template-columns:1fr}.lt-frame{min-height:360px}}
`;
const css = () => { if ($('#ll-tpl-css')) return; const s = document.createElement('style'); s.id = 'll-tpl-css'; s.textContent = CSS; document.head.appendChild(s); };
const shot = html => '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank">' + html;

// ctx: { user, handle, toast, modal, confirm, upload(file), onImport(html, t) }
export async function open(ctx){
  css();
  const db = getFirestore();
  const m = ctx.modal('<div class="lt-hd"><h2>✦ TEMPLATE</h2><span class="n" id="lt-n"></span><span class="sp"></span>' +
    '<button type="button" class="lt-btn" id="lt-mine">내가 올린 것</button><button type="button" class="lt-btn pri" id="lt-up">＋ 템플릿 올리기</button><button type="button" class="lt-x" aria-label="닫기">✕</button></div>' +
    '<div id="lt-main"></div>');
  m.classList.add('lt-wrap');
  $('.lt-x', m).onclick = () => m.remove();
  let list = [], tag = '', q = '', mine = false, page = 0;
  const main = $('#lt-main', m); main.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0';
  const load = async () => {
    main.innerHTML = '<div class="lt-empty">불러오는 중…</div>';
    try{ list = (await getDocs(collection(db, 'templates'))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.ts || 0) - (a.ts || 0)); }
    catch(e){ console.error(e); main.innerHTML = '<div class="lt-empty">템플릿을 못 불러왔어요.<br>로그인했는지 확인해 주세요.</div>'; return; }
    browse();
  };
  const browse = () => {
    const me = ctx.user && ctx.user.uid;
    const shown = list.filter(t => (t.vis !== 'me' || t.byUid === me) && (!mine || t.byUid === me) && (!tag || (t.tags || []).includes(tag)) &&
      (!q || ((t.name || '') + ' ' + (t.desc || '') + ' ' + (t.byHandle || '') + ' ' + (t.tags || []).join(' ')).toLowerCase().includes(q.toLowerCase())));
    $('#lt-n', m).textContent = shown.length ? shown.length + ' TEMPLATE' + (shown.length > 1 ? 'S' : '') : '';
    $('#lt-mine', m).classList.toggle('on', mine);
    const pages = Math.max(1, Math.ceil(shown.length / PER)); if (page >= pages) page = pages - 1;
    const slice = shown.slice(page * PER, (page + 1) * PER);
    main.innerHTML = '<div class="lt-bar"><input id="lt-q" placeholder="⌕ 이름 · 태그 · 만든 사람으로 찾기" value="' + esc(q) + '"></div>' +
      '<div class="lt-tags">' + ['', ...TAGS].map(t => '<button type="button" class="lt-tag' + (t === tag ? ' on' : '') + '" data-tag="' + esc(t) + '">' + (t ? '#' + esc(t) : '전체') + '</button>').join('') + '</div>' +
      '<div class="lt-body">' + (slice.length ? '<div class="lt-grid">' + slice.map(t => '<div class="lt-card" data-id="' + esc(t.id) + '"><div class="lt-thumb">' +
        (t.img ? '<img src="' + esc(t.img) + '" alt="" loading="lazy">' : '<iframe sandbox="" loading="lazy" tabindex="-1" srcdoc="' + esc(shot(t.html || '')) + '"></iframe>') + '</div>' +
        '<div class="lt-meta"><b>' + esc(t.name) + '</b><div>' + (t.tags || []).slice(0, 3).map(x => '<i>#' + esc(x) + '</i>').join('') + '</div><span>@' + esc(t.byHandle || '?') + (t.vis === 'me' ? ' · 🔏 나만' : '') + '</span></div></div>').join('') + '</div>'
        : '<div class="lt-empty">' + (q || tag ? '맞는 템플릿이 없어요' : mine ? '올린 템플릿이 없어요.<br>위의 「템플릿 올리기」로 올릴 수 있어요' : '아직 올라온 템플릿이 없어요.<br>위의 「템플릿 올리기」로 첫 템플릿을 올려 주세요') + '</div>') +
      (pages > 1 ? '<div class="lt-pg">' + Array.from({ length: pages }, (_, i) => '<button type="button" data-pg="' + i + '"' + (i === page ? ' class="on"' : '') + '>' + (i + 1) + '</button>').join('') + '</div>' : '') + '</div>';
    const qi = $('#lt-q', m); qi.oninput = () => { q = qi.value; page = 0; const p = qi.selectionStart; browse(); const n = $('#lt-q', m); n.focus(); n.setSelectionRange(p, p); };
    main.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { tag = b.dataset.tag; page = 0; browse(); });
    main.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { page = +b.dataset.pg; browse(); });
    main.querySelectorAll('[data-id]').forEach(c => c.onclick = () => detail(list.find(t => t.id === c.dataset.id)));
  };
  const detail = t => {
    const mineT = ctx.user && t.byUid === ctx.user.uid;
    main.innerHTML = '<div class="lt-body"><button type="button" class="lt-btn" id="lt-back" style="margin:8px 0 14px">‹ 목록으로</button><div class="lt-det"><div class="lt-pv"><div class="lt-pvbar"><button type="button" class="lt-btn on" data-pv="pc">PC</button><button type="button" class="lt-btn" data-pv="m">MOBILE</button></div>' +
      '<div class="lt-frame"><iframe sandbox="allow-scripts allow-popups" srcdoc="' + esc(shot(t.html || '')) + '"></iframe></div></div>' +
      '<div class="lt-info"><h3>' + esc(t.name) + '</h3><div class="by">template by @' + esc(t.byHandle || '?') + ' · ' + new Date(t.ts || Date.now()).toLocaleDateString('ko-KR') + '</div>' +
      '<div>' + (t.tags || []).map(x => '<span class="lt-tag on" style="cursor:default;margin:0 4px 4px 0;display:inline-block">#' + esc(x) + '</span>').join('') + '</div>' + (t.desc ? '<p>' + esc(t.desc) + '</p>' : '') +
      '<div class="acts">' + (ctx.onImport ? '<button type="button" class="lt-btn pri" id="lt-imp">가져오기 — 내 글로 쓰기</button>' : '') + '<button type="button" class="lt-btn" id="lt-dl">받기 (.html 파일)</button>' +
      (mineT ? '<button type="button" class="lt-btn" id="lt-edit">수정</button><button type="button" class="lt-btn" id="lt-del">내리기</button>' : '') + '</div></div></div></div>';
    $('#lt-back', m).onclick = browse;
    main.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => { main.querySelectorAll('[data-pv]').forEach(x => x.classList.toggle('on', x === b)); $('.lt-frame', m).classList.toggle('m', b.dataset.pv === 'm'); });
    const imp = $('#lt-imp', m); if (imp) imp.onclick = () => { m.remove(); ctx.onImport(t.html || '', t); };
    $('#lt-dl', m).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t.html || ''], { type: 'text/html' })); a.download = (t.name || 'template').replace(/[^\p{L}\p{N} _-]/gu, '') + '.html'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    if (mineT){
      $('#lt-edit', m).onclick = () => form(t);
      $('#lt-del', m).onclick = async () => { if (!(await ctx.confirm('「' + t.name + '」 템플릿을 내릴까요?'))) return; await deleteDoc(doc(db, 'templates', t.id)); list = list.filter(x => x.id !== t.id); ctx.toast('내렸어요'); browse(); };
    }
  };
  const form = (t = {}) => {
    if (!ctx.user){ ctx.toast('로그인해야 올릴 수 있어요'); return; }
    let tags = [...(t.tags || [])], img = t.img || '';
    const draw = () => {
      main.innerHTML = '<div class="lt-body"><button type="button" class="lt-btn" id="lt-back" style="margin:8px 0 14px">‹ 목록으로</button><div class="lt-form">' +
        '<label>이름<input id="lf-name" maxlength="40" value="' + esc(t.name || '') + '" placeholder="예: 라벤더 편지지"></label>' +
        '<div style="margin:0 0 14px;font-size:13px;color:#bdbab4">태그<div class="lt-tags" style="padding:6px 0 0">' + TAGS.map(x => '<button type="button" class="lt-tag' + (tags.includes(x) ? ' on' : '') + '" data-ft="' + esc(x) + '">#' + esc(x) + '</button>').join('') + '</div></div>' +
        '<label>설명 (선택)<textarea id="lf-desc" maxlength="500" style="min-height:70px">' + esc(t.desc || '') + '</textarea></label>' +
        '<label>HTML 코드 <span class="row"><label class="lt-btn" style="margin:0">.html 파일 불러오기<input type="file" accept=".html,.htm,text/html" hidden id="lf-file"></label><span style="font-size:11px;color:#8d8a85">300KB까지 · 스타일 · 스크립트 그대로</span></span>' +
        '<textarea id="lf-html" class="code" spellcheck="false">' + esc(t.html || '') + '</textarea></label>' +
        '<div style="margin:0 0 14px;font-size:13px;color:#bdbab4">썸네일 (선택 · 없으면 미리보기가 썸네일이 돼요)<div class="row" style="margin-top:6px">' + (img ? '<img class="thumb" src="' + esc(img) + '" alt="">' : '') +
        '<label class="lt-btn" style="margin:0">사진 고르기<input type="file" accept="image/*" hidden id="lf-img"></label>' + (img ? '<button type="button" class="lt-btn" id="lf-imgx">빼기</button>' : '') + '</div></div>' +
        '<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="lf-me"' + (t.vis === 'me' ? ' checked' : '') + '> 나만 보기 (다른 홈 주인에겐 안 보여요)</label>' +
        '<button type="button" class="lt-btn pri" id="lf-go" style="padding:12px 22px">' + (t.id ? '고친 내용 저장' : '올리기') + '</button></div></div>';
      $('#lt-back', m).onclick = browse;
      main.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { keep(); const x = b.dataset.ft; tags = tags.includes(x) ? tags.filter(y => y !== x) : [...tags, x]; draw(); });
      $('#lf-file', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; $('#lf-html', m).value = await f.text(); if (!$('#lf-name', m).value) $('#lf-name', m).value = f.name.replace(/\.html?$/i, ''); };
      $('#lf-img', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; keep(); ctx.toast('사진 올리는 중…'); try{ img = await ctx.upload(f); draw(); }catch(err){ ctx.toast('못 올렸어요'); } };
      const ix = $('#lf-imgx', m); if (ix) ix.onclick = () => { keep(); img = ''; draw(); };
      $('#lf-go', m).onclick = async () => {
        keep();
        if (!t.name){ ctx.toast('이름을 적어 주세요'); return; }
        if (!t.html.trim()){ ctx.toast('HTML 코드를 넣어 주세요'); return; }
        if (t.html.length > MAX){ ctx.toast('300KB가 넘어요 — 사진은 주소로 넣어 주세요'); return; }
        const id = t.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
        const data = { name: t.name, desc: t.desc || '', html: t.html, tags, img, vis: t.vis || 'all', byUid: ctx.user.uid, byHandle: ctx.handle, ts: t.ts || Date.now(), up: Date.now() };
        try{ await setDoc(doc(db, 'templates', id), data); }catch(e){ console.error(e); ctx.toast('못 올렸어요'); return; }
        const i = list.findIndex(x => x.id === id); if (i >= 0) list[i] = { id, ...data }; else list.unshift({ id, ...data });
        ctx.toast(t.id ? '고쳤어요' : '올렸어요!'); detail({ id, ...data });
      };
    };
    const keep = () => { const g = id => $(id, m); if (!g('#lf-name')) return; t = { ...t, name: g('#lf-name').value.trim(), desc: g('#lf-desc').value.trim(), html: g('#lf-html').value, vis: g('#lf-me').checked ? 'me' : 'all' }; };
    draw();
  };
  $('#lt-mine', m).onclick = () => { mine = !mine; page = 0; browse(); };
  $('#lt-up', m).onclick = () => form();
  if (!ctx.user){ main.innerHTML = '<div class="lt-empty">템플릿은 로그인한 홈 주인만 볼 수 있어요.</div>'; return; }
  load();
}
