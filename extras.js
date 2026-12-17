// Love Lap 꾸미기 더하기 — 헤더 · 입장 화면 · 파비콘 · 스티커 · 픽셀펫
// app.js 가 불러 써요. 데이터는 모드(A/B)마다 M 안에, 입장 화면 공통 설정은 홈(D)에 있어요.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const $ = (s, r = document) => r.querySelector(s);

/* ───────── 화면에 쓰는 CSS (한 번만 넣어요) ───────── */
const CSS = `
.luv-pet{position:fixed;bottom:calc(6px + env(safe-area-inset-bottom));left:0;z-index:70;width:calc(56px*var(--psz,1));height:calc(56px*var(--psz,1));display:grid;place-items:end center;cursor:pointer;user-select:none;-webkit-user-select:none;transition:left var(--pdur,3s) linear;font-size:calc(38px*var(--psz,1));line-height:1}
.luv-pet img{width:100%;height:100%;object-fit:contain;object-position:bottom;image-rendering:pixelated;pointer-events:none;-webkit-user-drag:none}
.luv-pet.walk>*{animation:petWalk .42s steps(2) infinite}
.luv-pet.hop>*{animation:petHop .5s ease-out}
.luv-pet .pet-say{position:absolute;bottom:100%;left:50%;translate:-50% -4px;white-space:nowrap;font:600 11px/1.3 'Pretendard Variable',sans-serif;background:#fff;color:#222;border:1px solid #ddd;border-radius:10px;padding:4px 8px;animation:petSay 1.6s ease forwards;pointer-events:none}
@keyframes petWalk{50%{translate:0 -3px}}
@keyframes petHop{30%{translate:0 -26px}60%{translate:0 0}75%{translate:0 -8px}100%{translate:0 0}}
@keyframes petSay{0%{opacity:0;translate:-50% 4px}15%,80%{opacity:1;translate:-50% -4px}100%{opacity:0}}
body.ll-editing .luv-pet,body[data-view=import] .luv-pet{display:none}
#ll-stickers{position:absolute;left:0;top:0;width:100%;height:0;z-index:65;pointer-events:none}
.luv-stk{position:absolute;pointer-events:none;transform-origin:center;user-select:none}
.luv-stk img{display:block;width:100%;height:auto;-webkit-user-drag:none}
body.stk-mobile-off .luv-stk{display:none}
@media(max-width:640px){body.stk-hide-m .luv-stk{display:none}}
body.stk-editing .luv-stk{pointer-events:auto;cursor:move;outline:1.5px dashed rgba(255,80,140,.9);outline-offset:2px}
body.stk-editing .luv-stk .stk-h{position:absolute;width:22px;height:22px;border-radius:50%;background:#ff508c;color:#fff;font:700 12px/22px sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.luv-stk .stk-h{display:none}
body.stk-editing .luv-stk .stk-h{display:block}
.stk-h.del{right:-11px;top:-11px}.stk-h.rs{right:-11px;bottom:-11px;cursor:nwse-resize}.stk-h.rot{left:-11px;bottom:-11px;cursor:grab}
#stk-done{position:fixed;left:50%;bottom:22px;translate:-50% 0;z-index:300;padding:12px 26px;border:0;border-radius:999px;background:#111;color:#fff;font:700 14px 'Pretendard Variable',sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer}
#stk-tip{position:fixed;left:50%;top:14px;translate:-50% 0;z-index:300;padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.78);color:#fff;font:500 12px/1.5 'Pretendard Variable',sans-serif;text-align:center;max-width:92vw}
/* 헤더 글씨 자리 · 덮개 · 꽉 찬 폭 */
.head.ht-cc{align-items:center}.head.ht-cc .in{text-align:center}
.head.ht-cb .in{text-align:center}
.head.ht-lt,.head.ht-ct{align-items:flex-start}.head.ht-ct .in{text-align:center}
.head.ht-rb .in{text-align:right}
.head.no-text .in{display:none}
.head.no-shade .shade{display:none}
.head.hd-full{width:100vw;max-width:none;margin-left:calc(50% - 50vw);border-left:0;border-right:0}
.head.hd-contain .bgimg{background-size:contain;background-repeat:no-repeat}
.head.hd-round{border-radius:18px}
.head .in .over,.head .in h1,.head .in .sub{color:var(--hdTc,inherit)}
.head h1{font-size:var(--hdFs,clamp(21px,4vw,29px))}
/* 꾸미기 창 안 */
.dc-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.dc-tabs::-webkit-scrollbar{display:none}.dc-tabs button{flex:none;white-space:nowrap}
.dx-row{display:flex;gap:10px;flex-wrap:wrap}.dx-row>.ll-f{flex:1 1 140px}
.dx-imgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin:0 0 12px}
.dx-img{position:relative;border:1px solid #e1ddd6;border-radius:10px;overflow:hidden;background:#f3f1ec}
.dx-img .pv{aspect-ratio:16/9;background-size:cover;background-position:center}
.dx-img .ctl{display:grid;grid-template-columns:auto 1fr;gap:2px 6px;padding:6px 8px;font-size:11px;color:#777;align-items:center}
.dx-img .ctl input[type=range]{width:100%}
.dx-img .dx-del{position:absolute;right:4px;top:4px;width:24px;height:24px;border:0;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;cursor:pointer}
.dx-sec{margin:18px 0 8px;padding-top:14px;border-top:1px solid #ebe7e0;font:700 13px 'Pretendard Variable',sans-serif;color:#222}
.dx-sec:first-child{margin-top:0;padding-top:0;border-top:0}
.dx-chk{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:13px;color:#444;cursor:pointer}
.dx-chk input{width:18px;height:18px}
.dx-pets{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.dx-pet{position:relative;width:64px;height:64px;border:1px solid #e1ddd6;border-radius:12px;display:grid;place-items:center;background:#f6f4ef;font-size:34px}
.dx-pet img{width:52px;height:52px;object-fit:contain;image-rendering:pixelated}
.dx-pet button{position:absolute;right:-6px;top:-6px;width:20px;height:20px;border:0;border-radius:50%;background:#333;color:#fff;font-size:11px;cursor:pointer}
.dx-seg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.dx-seg button{padding:8px 12px;border:1px solid #d8d4cf;border-radius:999px;background:#fff;font:600 12px 'Pretendard Variable',sans-serif;color:#555;cursor:pointer}
.dx-seg button.on{background:#111;color:#fff;border-color:#111}
.dx-fav{display:flex;align-items:center;gap:10px;margin:0 0 12px}.dx-fav img{width:32px;height:32px;border-radius:6px;border:1px solid #ddd;object-fit:cover}
`;
function ensureCss(){
  if ($('#ll-extras-css')) return;
  const s = document.createElement('style'); s.id = 'll-extras-css'; s.textContent = CSS;
  document.head.prepend(s);   // 맨 앞에 넣어서, 주인이 쓴 CSS가 이기게 해요
}

/* ───────── 헤더 꾸밈 (renderHead 다음에 불러요) ───────── */
export function applyHead(M){
  ensureCss();
  const hd = $('#ll-head'); if (!hd) return;
  const H = M.head || {};
  ['ht-lb', 'ht-cb', 'ht-cc', 'ht-lt', 'ht-ct', 'ht-rb', 'no-text', 'no-shade', 'hd-full', 'hd-contain', 'hd-round'].forEach(c => hd.classList.remove(c));
  hd.classList.add('ht-' + (H.pos || 'lb'));
  if (H.hideText) hd.classList.add('no-text');
  if (H.shade === false) hd.classList.add('no-shade');
  if (H.full) hd.classList.add('hd-full');
  if (H.fit === 'contain') hd.classList.add('hd-contain');
  if (H.round) hd.classList.add('hd-round');
  if (H.tc) hd.style.setProperty('--hdTc', H.tc); else hd.style.removeProperty('--hdTc');
  if (H.fs) hd.style.setProperty('--hdFs', H.fs + 'px'); else hd.style.removeProperty('--hdFs');
}

/* ───────── 파비콘 ───────── */
export function applyFavicon(D){
  let l = $('link[rel~="icon"]');
  if (!D.fav){ if (l && l.dataset.ll) l.remove(); return; }
  if (!l){ l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
  l.dataset.ll = '1'; l.href = D.fav;
}

/* ───────── 스티커 ───────── */
let stkCtx = null;
export function renderStickers(M, opt = {}){
  ensureCss();
  let box = $('#ll-stickers');
  if (!box){ box = document.createElement('div'); box.id = 'll-stickers'; document.body.appendChild(box); }
  document.body.classList.toggle('stk-hide-m', !!M.stkHideM);
  const list = M.stkOff ? [] : (M.stickers || []);
  box.innerHTML = list.map((s, i) =>
    '<div class="luv-stk" data-si="' + i + '" style="left:' + (+s.x || 0) + '%;top:' + (+s.y || 0) + 'px;width:' + (+s.w || 120) + 'px;transform:rotate(' + (+s.r || 0) + 'deg)">' +
    '<img src="' + esc(s.img) + '" alt="" draggable="false"><b class="stk-h del" title="지우기">✕</b><b class="stk-h rs" title="크기">⤡</b><b class="stk-h rot" title="돌리기">↻</b></div>').join('');
  if (opt.home !== undefined) box.hidden = !!(M.stkHome && !opt.home);   // 홈 화면에서만 보이기
}

// 화면 위에서 스티커를 끌어 옮기고 · 크기 · 돌리기 · 지우기
export function editStickers(M, onDone){
  ensureCss();
  const list = JSON.parse(JSON.stringify(M.stickers || []));
  const tmp = { ...M, stickers: list, stkOff: false, stkHideM: false };
  renderStickers(tmp);
  $('#ll-stickers').hidden = false;
  document.body.classList.add('stk-editing');
  const tip = document.createElement('div'); tip.id = 'stk-tip'; tip.innerHTML = '스티커를 끌어서 옮겨요 · <b>⤡</b> 크기 · <b>↻</b> 돌리기 · <b>✕</b> 지우기';
  const done = document.createElement('button'); done.type = 'button'; done.id = 'stk-done'; done.textContent = '스티커 위치 저장';
  document.body.append(tip, done);
  const box = $('#ll-stickers');
  let drag = null;
  const onDown = e => {
    const el = e.target.closest('.luv-stk'); if (!el) return;
    e.preventDefault();
    const i = +el.dataset.si, s = list[i];
    if (e.target.classList.contains('del')){ list.splice(i, 1); renderStickers(tmp); return; }
    const r = el.getBoundingClientRect();
    const kind = e.target.classList.contains('rs') ? 'rs' : e.target.classList.contains('rot') ? 'rot' : 'mv';
    drag = { el, s, kind, sx: e.clientX, sy: e.clientY, x0: +s.x || 0, y0: +s.y || 0, w0: +s.w || 120, r0: +s.r || 0, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    el.setPointerCapture?.(e.pointerId);
  };
  const onMove = e => {
    if (!drag) return;
    const { el, s, kind } = drag, dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (kind === 'mv'){
      s.x = +clamp(drag.x0 + dx / innerWidth * 100, -10, 100).toFixed(2); s.y = Math.round(Math.max(0, drag.y0 + dy));
      el.style.left = s.x + '%'; el.style.top = s.y + 'px';
    } else if (kind === 'rs'){
      s.w = Math.round(clamp(drag.w0 + dx, 24, 900)); el.style.width = s.w + 'px';
    } else {
      const a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx), a0 = Math.atan2(drag.sy - drag.cy, drag.sx - drag.cx);
      s.r = Math.round(drag.r0 + (a - a0) * 180 / Math.PI); el.style.transform = 'rotate(' + s.r + 'deg)';
    }
  };
  const onUp = () => { drag = null; };
  box.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove); addEventListener('pointerup', onUp);
  done.onclick = async () => {
    box.removeEventListener('pointerdown', onDown); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp);
    document.body.classList.remove('stk-editing'); tip.remove(); done.remove();
    await onDone(list);
  };
}

/* ───────── 픽셀펫: 화면 아래를 걸어 다녀요 ───────── */
let petTimers = [];
const SAY = ['♡', '!', '…', '♪', 'zZ', '?!'];
export function initPets(M){
  ensureCss();
  document.querySelectorAll('.luv-pet').forEach(el => el.remove());
  petTimers.forEach(clearTimeout); petTimers = [];
  if (M.petOff) return;
  const pets = (M.pets || []).slice(0, 6); if (!pets.length) return;
  const sz = clamp(+M.petSz || 1, .5, 2.5), spd = clamp(+M.petSpd || 1, .3, 3);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  pets.forEach((o, n) => {
    const p = document.createElement('div'); p.className = 'luv-pet'; p.style.setProperty('--psz', sz);
    p.innerHTML = o.img ? '<img src="' + esc(o.img) + '" alt="">' : '<span>' + esc(o.emo || '🐾') + '</span>';
    let x = 8 + Math.random() * 80; p.style.left = x + 'vw';
    document.body.appendChild(p);
    const flip = !!o.flip;   // 그림이 왼쪽을 보고 있으면 켜요
    const wander = () => {
      if (reduce) return;
      const nx = clamp(x + (Math.random() * 46 - 23), 2, 92);
      const dur = Math.abs(nx - x) / (4.2 * spd);
      p.style.setProperty('--pdur', dur + 's');
      p.classList.add('walk');
      p.style.transform = 'scaleX(' + ((nx > x) !== flip ? -1 : 1) + ')';
      p.style.left = nx + 'vw'; x = nx;
      petTimers.push(setTimeout(() => { p.classList.remove('walk'); petTimers.push(setTimeout(wander, (1500 + Math.random() * 4500) / spd)); }, dur * 1000));
    };
    p.onclick = ev => {
      ev.stopPropagation();
      p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop');
      setTimeout(() => p.classList.remove('hop'), 500);
      const say = (M.petSay || '').split(',').map(s => s.trim()).filter(Boolean);
      const b = document.createElement('i'); b.className = 'pet-say'; b.textContent = (say.length ? say : SAY)[Math.floor(Math.random() * (say.length || SAY.length))];
      b.style.transform = p.style.transform; p.appendChild(b); setTimeout(() => b.remove(), 1600);
    };
    petTimers.push(setTimeout(wander, 600 + n * 700));
  });
}

/* ───────── 꾸미기 창: 헤더 · 입장 · 스티커·펫 ───────── */
export const TABS = [['head', '헤더'], ['gate', '입장 화면'], ['stk', '스티커·펫']];

// 꾸미기 창을 열 때 한 번 만들어요 — 저장 전까지는 여기만 고쳐요
export function makeDraft(D, M){
  const H = JSON.parse(JSON.stringify(M.head || {}));
  if (!H.mode) H.mode = 'none';
  return {
    head: H,
    enterImg: M.enterImg || '', enterText: M.enterText || '',
    stickers: JSON.parse(JSON.stringify(M.stickers || [])), stkOff: !!M.stkOff, stkHideM: !!M.stkHideM, stkHome: !!M.stkHome,
    pets: JSON.parse(JSON.stringify(M.pets || [])), petSz: +M.petSz || 1, petSpd: +M.petSpd || 1, petSay: M.petSay || '', petOff: !!M.petOff,
    gate: JSON.parse(JSON.stringify(D.gate || {})), gateBtn: D.gateBtn ?? 'ENTER', gateTag: D.gateTag ?? '', fav: D.fav || '',
    name: D.name || ''
  };
}

const chk = (k, on, label) => '<label class="dx-chk"><input type="checkbox" data-x="' + k + '"' + (on ? ' checked' : '') + '>' + label + '</label>';
const seg = (k, cur, list) => '<div class="dx-seg" data-xs="' + k + '">' + list.map(([v, n]) => '<button type="button" data-v="' + v + '"' + (String(cur) === String(v) ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
const txt = (k, v, label, ph = '') => '<label class="ll-f">' + label + '<input data-x="' + k + '" value="' + esc(v) + '" placeholder="' + esc(ph) + '"></label>';
const num = (k, v, label, min, max, step = 1) => '<label class="ll-f">' + label + ' <b data-xv="' + k + '">' + v + '</b><input type="range" data-x="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
const col = (k, v, label) => '<label class="ll-f">' + label + '<span style="display:flex;gap:8px;align-items:center"><input type="color" data-x="' + k + '" value="' + esc(v || '#ffffff') + '" style="width:48px;height:36px;padding:2px">' +
  '<button type="button" class="own-btn" data-xclear="' + k + '" style="min-height:34px">' + (v ? '기본으로' : '기본') + '</button></span></label>';

export function section(tab, X){
  const H = X.head;
  if (tab === 'head'){
    return '<p class="dc-tip">홈 맨 위의 큰 사진 칸이에요. 사진을 여러 장 넣으면 차례로 바뀌어요.</p>' +
      '<div class="dx-sec">보이기</div>' + seg('head.mode', H.mode === 'none' ? 'none' : 'photo', [['none', '헤더 없음'], ['photo', '사진 헤더']]) +
      (H.mode === 'none' ? '' :
        '<div class="dx-sec">사진</div><div class="dx-imgs">' + (H.imgs || []).map((x, i) =>
          '<div class="dx-img" data-hi="' + i + '"><div class="pv" style="background-image:url(&quot;' + esc(x.img) + '&quot;);background-position:' + (x.x ?? 50) + '% ' + (x.y ?? 50) + '%"></div>' +
          '<div class="ctl"><span>좌우</span><input type="range" data-hx min="0" max="100" value="' + (x.x ?? 50) + '"><span>위아래</span><input type="range" data-hy min="0" max="100" value="' + (x.y ?? 50) + '"></div>' +
          '<button type="button" class="dx-del" data-hdel aria-label="사진 빼기">✕</button></div>').join('') + '</div>' +
        '<label class="own-btn">＋ 헤더 사진 올리기<input type="file" accept="image/*" multiple hidden data-xup="head"></label>' +
        '<div class="dx-row" style="margin-top:14px">' + num('head.h', H.h || 380, '높이 (px)', 140, 900, 10) + num('head.sec', H.sec || 5, '바뀌는 간격 (초)', 2, 20) + '</div>' +
        '<div class="dx-sec">사진 맞춤</div>' + seg('head.fit', H.fit || 'cover', [['cover', '꽉 채우기'], ['contain', '잘리지 않게']]) +
        chk('head.full', H.full, '화면 양끝까지 넓게') + chk('head.round', H.round, '모서리 둥글게') + chk('head.shade', H.shade !== false, '사진 위 그라데이션 (글씨 잘 보이게)') +
        '<div class="dx-sec">헤더 글씨</div>' + chk('head.hideText', H.hideText, '글씨 숨기기 (사진만)') +
        txt('head.over', H.over, '윗줄 작은 글씨', '예: CARNET DE VOYAGE') + txt('head.name', H.name, '큰 제목', X.name) + txt('head.sub', H.sub, '아랫줄 글씨') +
        '<div class="ll-f" style="margin-bottom:6px">글씨 자리</div>' + seg('head.pos', H.pos || 'lb', [['lt', '왼쪽 위'], ['ct', '가운데 위'], ['cc', '한가운데'], ['lb', '왼쪽 아래'], ['cb', '가운데 아래'], ['rb', '오른쪽 아래']]) +
        '<div class="dx-row">' + num('head.fs', H.fs || 28, '제목 크기 (px)', 14, 96) + col('head.tc', H.tc, '글씨 색') + '</div>');
  }
  if (tab === 'gate'){
    const G = X.gate;
    return '<p class="dc-tip">홈에 처음 들어올 때 나오는 대문이에요. 버튼을 누르면 홈이 열리고 음악이 시작돼요.</p>' +
      chk('gate.off', !G.off, '입장 화면 쓰기') +
      '<div class="dx-sec">사진</div>' + (X.enterImg ? '<div class="dx-imgs"><div class="dx-img"><div class="pv" style="background-image:url(&quot;' + esc(X.enterImg) + '&quot;)"></div><button type="button" class="dx-del" data-xclear="enterImg" aria-label="사진 빼기">✕</button></div></div>' : '') +
      '<label class="own-btn">＋ 입장 사진 올리기<input type="file" accept="image/*" hidden data-xup="enterImg"></label>' +
      '<div class="dx-sec">글씨</div>' + txt('gateTag', X.gateTag, '윗줄 작은 글씨', '비우면 @주소') + txt('enterText', X.enterText, '가운데 큰 글씨 (지금 테마만)', '예: Jusqu\'au dernier tour.') + txt('gateBtn', X.gateBtn, '버튼 글씨', 'ENTER') +
      '<div class="dx-row">' + col('gate.color', G.color, '글씨 색') + col('gate.btnC', G.btnC, '버튼 색') + '</div>' +
      chk('gate.grad', G.grad !== false, '사진 없을 때 테마색 그라데이션') + chk('gate.skipPost', G.skipPost, '글 주소로 바로 들어오면 대문 건너뛰기') +
      '<div class="dx-sec">파비콘 (브라우저 탭 아이콘)</div><div class="dx-fav">' + (X.fav ? '<img src="' + esc(X.fav) + '" alt="">' : '') +
      '<label class="own-btn">＋ 파비콘 올리기<input type="file" accept="image/*" hidden data-xup="fav"></label>' + (X.fav ? '<button type="button" class="own-btn" data-xclear="fav">빼기</button>' : '') + '</div>';
  }
  if (tab === 'stk'){
    return '<p class="dc-tip">스티커는 홈 위 아무 데나 붙이는 그림이에요 (투명 PNG · 움짤 GIF 가능). 픽셀펫은 화면 아래를 걸어 다니고, 누르면 폴짝 뛰어요.</p>' +
      '<div class="dx-sec">스티커 <span style="font-weight:500;color:#999">' + X.stickers.length + '개</span></div>' +
      '<div class="dx-adds" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><label class="own-btn">＋ 스티커 추가<input type="file" accept="image/*" multiple hidden data-xup="stk"></label>' +
      '<button type="button" class="own-btn" data-xact="stkplace">✥ 화면에서 위치 잡기</button>' + (X.stickers.length ? '<button type="button" class="own-btn" data-xact="stkclear">전부 지우기</button>' : '') + '</div>' +
      chk('stkOff', !X.stkOff, '스티커 보이기') + chk('stkHideM', X.stkHideM, '휴대폰에서는 스티커 숨기기') + chk('stkHome', X.stkHome, '홈 화면에서만 보이기 (글 화면에선 숨김)') +
      '<div class="dx-sec">픽셀펫 <span style="font-weight:500;color:#999">최대 6마리</span></div>' +
      '<div class="dx-pets">' + X.pets.map((p, i) => '<div class="dx-pet" data-pi="' + i + '">' + (p.img ? '<img src="' + esc(p.img) + '" alt="">' : esc(p.emo)) + '<button type="button" data-pdel aria-label="빼기">✕</button></div>').join('') + '</div>' +
      (X.pets.length < 6 ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><label class="own-btn">＋ 펫 그림 올리기<input type="file" accept="image/*" multiple hidden data-xup="pet"></label>' +
        '<input data-xemo placeholder="또는 이모지 🐈" style="width:130px;font:16px sans-serif;padding:8px 10px;border:1px solid #d8d4cf;border-radius:8px"><button type="button" class="own-btn" data-xact="petemo">이모지 넣기</button></div>' : '') +
      chk('petOff', !X.petOff, '펫 산책 시키기') +
      '<div class="dx-row">' + num('petSz', X.petSz, '크기', .5, 2.5, .1) + num('petSpd', X.petSpd, '걷는 속도', .3, 3, .1) + '</div>' +
      txt('petSay', X.petSay, '눌렀을 때 하는 말 (쉼표로 여러 개)', '예: 야옹, ♡, 배고파') +
      '<p class="dc-tip" style="margin-top:4px">작은 픽셀 그림(PNG·GIF)은 깨지지 않게 원본 그대로 올라가요. 그림이 왼쪽을 보고 있으면 걸을 때 방향이 반대로 보일 수 있어요 — 그림을 한 번 누르면 뒤집어요.</p>';
  }
  return '';
}

// 입력값을 초안에 담아요
const setPath = (o, path, v) => { const ks = path.split('.'); let t = o; ks.slice(0, -1).forEach(k => { t = t[k] = t[k] || {}; }); t[ks.at(-1)] = v; };
const getPath = (o, path) => path.split('.').reduce((t, k) => t?.[k], o);
const INVERT = new Set(['gate.off', 'stkOff', 'petOff']);   // 화면에는 '쓰기'로 보여 주지만 저장은 '끄기'
export function sync(body, X){
  body.querySelectorAll('[data-x]').forEach(i => {
    const k = i.dataset.x;
    let v = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value;
    if (INVERT.has(k)) v = !v;
    if ((i.type === 'color' || i.type === 'range') && !i.dataset.touched && !getPath(X, k)) return;   // 안 건드린 색·크기는 '기본' 그대로
    setPath(X, k, v);
  });
  body.querySelectorAll('[data-hi]').forEach(r => {
    const x = X.head.imgs[+r.dataset.hi]; if (!x) return;
    x.x = +$('[data-hx]', r).value; x.y = +$('[data-hy]', r).value;
  });
}

// 버튼 · 올리기 처리. redraw(): 다시 그리기, deps: { upload(file, kind), toast, placeStickers() }
export function bind(body, X, redraw, deps){
  body.addEventListener('input', e => {
    const t = e.target;
    if (t.type === 'color' || t.type === 'range') t.dataset.touched = '1';
    if (t.dataset.x && t.type === 'range'){ const b = body.querySelector('[data-xv="' + t.dataset.x + '"]'); if (b) b.textContent = t.value; }
    if (t.matches('[data-hx],[data-hy]')){
      const r = t.closest('[data-hi]'), pv = $('.pv', r);
      pv.style.backgroundPosition = $('[data-hx]', r).value + '% ' + $('[data-hy]', r).value + '%';
    }
  });
  body.addEventListener('click', e => {
    const t = e.target;
    const sb = t.closest('[data-xs] button');
    if (sb){ sync(body, X); setPath(X, sb.parentElement.dataset.xs, sb.dataset.v); redraw(); return; }
    if (t.closest('[data-hdel]')){ sync(body, X); X.head.imgs.splice(+t.closest('[data-hi]').dataset.hi, 1); redraw(); return; }
    const cl = t.closest('[data-xclear]');
    if (cl){ sync(body, X); setPath(X, cl.dataset.xclear, ''); redraw(); return; }
    if (t.closest('[data-pdel]')){ sync(body, X); X.pets.splice(+t.closest('[data-pi]').dataset.pi, 1); redraw(); return; }
    const pv = t.closest('.dx-pet');
    if (pv && !t.closest('button')){ const p = X.pets[+pv.dataset.pi]; p.flip = !p.flip; pv.style.transform = p.flip ? 'scaleX(-1)' : ''; deps.toast(p.flip ? '걷는 방향을 뒤집었어요' : '원래 방향으로'); return; }
    const a = t.closest('[data-xact]'); if (!a) return;
    sync(body, X);
    if (a.dataset.xact === 'petemo'){ const v = $('[data-xemo]', body).value.trim(); if (!v) return deps.toast('이모지를 적어 주세요'); X.pets.push({ emo: [...v].slice(0, 2).join('') }); redraw(); }
    if (a.dataset.xact === 'stkclear'){ X.stickers = []; redraw(); }
    if (a.dataset.xact === 'stkplace') deps.placeStickers();
  });
  body.addEventListener('change', async e => {
    const t = e.target, kind = t.dataset.xup; if (!kind) return;
    const files = [...t.files]; if (!files.length) return;
    sync(body, X); deps.toast('올리는 중… (' + files.length + ')');
    try{
      for (const f of files){
        if (kind === 'head'){ (X.head.imgs = X.head.imgs || []).push({ img: await deps.upload(f, 'photo'), x: 50, y: 50 }); if (X.head.mode === 'none') X.head.mode = 'photo'; }
        if (kind === 'enterImg') X.enterImg = await deps.upload(f, 'photo');
        if (kind === 'fav') X.fav = await deps.upload(f, 'small');
        if (kind === 'stk') X.stickers.push({ img: await deps.upload(f, 'small'), x: 40 + Math.random() * 20, y: Math.round(scrollY + innerHeight * (.3 + Math.random() * .3)), w: 140, r: 0 });
        if (kind === 'pet' && X.pets.length < 6) X.pets.push({ img: await deps.upload(f, 'small') });
      }
      deps.toast('올렸어요 — [저장]을 눌러야 홈에 나와요');
    }catch(err){ console.error(err); deps.toast('못 올렸어요'); }
    redraw();
  });
}

// 저장할 때: 모드(M)에 넣을 값과 홈(D)에 넣을 값으로 나눠요
export function commit(X, D, M){
  M.head = X.head; M.enterImg = X.enterImg; M.enterText = X.enterText;
  M.stickers = X.stickers; M.stkOff = X.stkOff; M.stkHideM = X.stkHideM; M.stkHome = X.stkHome;
  M.pets = X.pets; M.petSz = X.petSz; M.petSpd = X.petSpd; M.petSay = X.petSay; M.petOff = X.petOff;
  D.gate = X.gate; D.gateBtn = X.gateBtn || 'ENTER'; D.gateTag = X.gateTag ? X.gateTag : null; D.fav = X.fav || '';
  return { gate: D.gate, gateBtn: D.gateBtn, gateTag: D.gateTag, fav: D.fav };
}
