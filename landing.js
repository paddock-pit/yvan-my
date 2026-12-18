// blog.luvlap.me 첫 화면 — 러브랩 첫 화면처럼: 로그인, 내 홈 목록, 새 홈 만들기(초대코드), 주인만 보는 초대코드 관리
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => { const r = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => CODE_CH[x % CODE_CH.length]).join(''); return 'LAP-' + r(4) + '-' + r(4); };
export const cleanCode = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');

const CSS = `
body.ll-landing{margin:0;min-height:100dvh;background:#efe8fb;color:#2a2140;font:16px/1.6 'Pretendard Variable',Pretendard,system-ui,sans-serif}
body.ll-landing > *:not(#ll-land):not(#toast):not(.ll-modal){display:none!important}
#ll-land{min-height:100dvh;display:grid;place-items:center;padding:40px 20px;text-align:center;background:radial-gradient(70% 50% at 100% 0,rgba(155,123,224,.35),transparent 70%),radial-gradient(60% 40% at 0 100%,rgba(255,94,168,.22),transparent 70%),repeating-linear-gradient(115deg,rgba(127,88,214,.05) 0 2px,transparent 2px 14px),#efe8fb}
#ll-land .in{width:min(460px,100%)}
#ll-land .heart-track{width:110px;height:100px;margin:0 auto;display:block}
#ll-land .heart-track path{fill:none;stroke:#b598ee;stroke-width:2.4;stroke-dasharray:.9 .9}#ll-land .heart-track circle{fill:#7f58d6}
#ll-land h1{font:900 clamp(52px,16vw,92px)/.9 "Arial Black",Pretendard,sans-serif;letter-spacing:-.04em;margin:8px 0 6px;color:#3a2a5e;font-style:italic}
#ll-land h1 b{display:block;color:transparent;-webkit-text-stroke:2px #7f58d6}
#ll-land .tag{display:inline-block;margin:0 0 14px;padding:3px 12px;border-radius:99px;background:#3a2a5e;color:#fff;font:800 12px 'IBM Plex Mono',monospace;letter-spacing:.3em}
#ll-land p.lead{color:#6a5b8e;margin:0 0 22px}
#ll-land .btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
#ll-land .sbtn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:0 22px;border-radius:99px;border:1px solid #cdbdf0;background:#fff;color:#3a2a5e;font:700 15px 'Pretendard Variable',Pretendard,sans-serif;cursor:pointer;text-decoration:none}
#ll-land .sbtn.pri{background:#7f58d6;border-color:#7f58d6;color:#fff;box-shadow:0 10px 26px -10px #7f58d6}
#ll-land .sbtn.sm{min-height:34px;padding:0 14px;font-size:13px}
#ll-land .sbtn:disabled{opacity:.5;cursor:default}
#ll-land .homes{display:grid;gap:10px;margin:0 0 18px}
#ll-land .hm{display:flex;align-items:center;gap:10px;padding:12px 14px;background:rgba(255,255,255,.75);border:1px solid #ddd0f5;border-radius:18px;text-align:start}
#ll-land .hm b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#ll-land .hm small{display:block;font-weight:400;color:#8a7bb0;font-size:12px}
#ll-land .scard{margin-top:22px;background:rgba(255,255,255,.75);border:1px solid #ddd0f5;border-radius:20px;padding:20px;text-align:start}
#ll-land .scard > b{display:block;font-size:17px;margin-bottom:4px}
#ll-land .scard p{margin:0 0 12px;font-size:14px;color:#5b4d80}
#ll-land .srow{display:flex;align-items:center;gap:6px;background:#fff;border:1px solid #ddd0f5;border-radius:14px;padding:4px 4px 4px 12px;margin-bottom:10px}
#ll-land .srow span{color:#8a7bb0;font-size:14px;white-space:nowrap}
#ll-land .srow input{flex:1;min-width:0;border:0;outline:0;font:16px 'Pretendard Variable',Pretendard,sans-serif;padding:10px 4px;background:none;color:inherit}
#ll-land .srow .sbtn{min-height:40px}
#ll-land .err{color:#d0303f;font-size:14px;margin:4px 0 0;min-height:1.2em}
#ll-land .inv{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:6px;max-height:300px;overflow:auto}
#ll-land .inv li{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#fff;border:1px solid #ebe2fa;border-radius:12px;font-size:13px}
#ll-land .inv code{font:700 13px 'IBM Plex Mono',monospace;letter-spacing:.04em}
#ll-land .inv .st{flex:1;color:#8a7bb0;font-size:12px}
#ll-land .inv .used code{text-decoration:line-through;opacity:.5}
#ll-land .x{border:0;background:none;color:#b0a3cf;cursor:pointer;font-size:15px}
#ll-land .foot{margin-top:26px;font:500 11px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:#9c8dc4}
`;

// ctx: { db, F (firestore 함수들), user, login(), logout(), toast, domains: {handle: 'yvan.love'} }
export async function render(ctx){
  const { db, F, user } = ctx;
  document.title = 'LOVE LAP LOG';
  if (!document.getElementById('ll-land-css')){ const s = document.createElement('style'); s.id = 'll-land-css'; s.textContent = CSS; document.head.appendChild(s); }
  document.body.className = 'll-landing';
  let box = document.getElementById('ll-land'); if (!box){ box = document.createElement('main'); box.id = 'll-land'; document.body.appendChild(box); }
  let mine = [], admin = false;
  if (user){
    try{ mine = (await F.getDocs(F.query(F.collection(db, 'homes'), F.where('owner', '==', user.uid)))).docs.map(d => ({ h: d.id, name: d.data().name || d.id })); }catch(e){ console.warn(e); }
    try{ await F.getDocs(F.query(F.collection(db, 'invites'), F.limit(1))); admin = true; }catch(e){}
  }
  const url = h => '/' + encodeURIComponent(h);
  let code = ''; try{ code = sessionStorage.getItem('ll-invite') || ''; }catch(e){}
  const pass = admin || mine.length > 0 || !!code;   // 초대코드가 있거나, 이미 홈이 있거나, 주인이면 들어와요
  const head = '<svg class="heart-track" viewBox="-20 -18 40 36" aria-hidden="true"><path d="M0 14C-11 6-16 0-16-6a8 8 0 0 1 16-2 8 8 0 0 1 16 2C16 0 11 6 0 14Z"/><circle r="1.6"><animateMotion dur="5s" repeatCount="indefinite" path="M0 14C-11 6-16 0-16-6a8 8 0 0 1 16-2 8 8 0 0 1 16 2C16 0 11 6 0 14Z"/></circle></svg>' +
    '<h1>LOVE<b>LAP</b></h1><span class="tag">LOG</span>';
  if (!pass){
    box.innerHTML = '<div class="in">' + head + '<p class="lead">초대받은 사람만 들어올 수 있어요.</p>' +
      '<div class="scard"><b>초대코드</b><div class="srow"><input id="ld-code0" placeholder="LAP-XXXX-XXXX" maxlength="20" autocomplete="off" style="text-transform:uppercase;letter-spacing:.06em"><button type="button" class="sbtn pri sm" id="ld-c0">들어가기</button></div><p class="err" id="ld-err0"></p></div>' +
      (user ? '<div class="btns" style="margin-top:16px"><button type="button" class="sbtn sm" id="ld-out">로그아웃</button></div>' : '<p style="margin:18px 0 0;font-size:13px"><a href="#" id="ld-in" style="color:#7f58d6">이미 홈이 있어요 · 로그인</a></p>') +
      '<p class="foot">LOVE LAP · LOG</p></div>';
    const $ = s => box.querySelector(s);
    const tryCode = async () => {
      const c = cleanCode($('#ld-code0').value), er = $('#ld-err0');
      if (!c){ er.textContent = '초대코드를 넣어 주세요'; return; }
      try{ const d = await F.getDoc(F.doc(db, 'invites', c)); if (!d.exists()){ er.textContent = '없는 초대코드예요'; return; } if (d.data().used){ er.textContent = '이미 쓰인 초대코드예요'; return; } }
      catch(e){ er.textContent = '초대코드를 확인하지 못했어요'; return; }
      try{ sessionStorage.setItem('ll-invite', c); }catch(e){}
      render(ctx);
    };
    $('#ld-c0').onclick = tryCode; $('#ld-code0').onkeydown = e => { if (e.key === 'Enter') tryCode(); };
    $('#ld-in') && ($('#ld-in').onclick = e => { e.preventDefault(); ctx.login(); });
    $('#ld-out') && ($('#ld-out').onclick = () => ctx.logout());
    return;
  }
  box.innerHTML = '<div class="in">' + head +
    '<p class="lead">러브로그처럼 꾸미는 나만의 홈. 글 · 사진 · 위젯 · 듀얼 테마까지.</p>' +
    (mine.length ? '<div class="homes">' + mine.map(x => '<div class="hm"><b>' + esc(x.name) + '<small>blog.luvlap.me/' + esc(x.h) + (ctx.domains[x.h] ? ' · ' + esc(ctx.domains[x.h]) : '') + '</small></b><a class="sbtn sm" href="' + url(x.h) + '">들어가기</a></div>').join('') + '</div>' : '') +
    '<div class="btns">' + (user ? '<button type="button" class="sbtn pri" id="ld-mk">' + (mine.length ? '홈 하나 더 만들기' : '내 홈 만들기') + '</button><button type="button" class="sbtn" id="ld-out">로그아웃</button>'
      : '<button type="button" class="sbtn pri" id="ld-in">Google로 시작하기</button>') + '</div>' +
    (!user && code ? '<p style="margin:12px 0 0;font-size:13px;color:#6a5b8e">초대코드 확인됐어요. 구글로 로그인하면 홈을 만들 수 있어요.</p>' : '') +
    '<div id="ld-extra"></div>' +
    (admin ? '<div class="scard" id="ld-admin"><b>초대코드 · 나만 보여요</b><p>코드 하나로 홈 하나를 만들 수 있어요. 쓰인 코드는 다시 못 써요.</p><div class="btns" style="justify-content:flex-start"><button type="button" class="sbtn pri sm" id="ld-newc">＋ 코드 만들기</button></div><ul class="inv" id="ld-inv"><li>불러오는 중…</li></ul></div>' : '') +
    '<p class="foot">LOVE LAP · LOG</p></div>';
  const $ = s => box.querySelector(s);
  $('#ld-in') && ($('#ld-in').onclick = () => ctx.login());
  $('#ld-out') && ($('#ld-out').onclick = () => ctx.logout());
  $('#ld-mk') && ($('#ld-mk').onclick = () => makeForm(ctx, admin));
  if (user && code && !mine.length) makeForm(ctx, admin);
  if (admin) loadInvites(ctx);
}

function makeForm(ctx, admin){
  const { db, F } = ctx, ex = document.getElementById('ld-extra');
  let code = ''; try{ code = sessionStorage.getItem('ll-invite') || ''; }catch(e){}
  ex.innerHTML = '<div class="scard"><b>새 홈 만들기</b><p>' + (admin ? '홈 이름을 정해 주세요. (주인 계정이라 초대코드는 필요 없어요)' : '받은 초대코드와 쓸 홈 이름을 적어 주세요. 이 계정(' + esc(ctx.user.email || '') + ')이 홈 주인이 돼요.') + '</p>' +
    (admin ? '' : '<div class="srow"><input id="ld-code" placeholder="LAP-XXXX-XXXX" maxlength="20" autocomplete="off" style="text-transform:uppercase;letter-spacing:.06em" value="' + esc(code) + '"></div>') +
    '<div class="srow"><span>blog.luvlap.me/</span><input id="ld-h" placeholder="영어 소문자 · 숫자 · -" maxlength="31" autocomplete="off" autocapitalize="off"><button type="button" class="sbtn pri sm" id="ld-ok">다음</button></div><p class="err" id="ld-err"></p></div>';
  const err = t => { document.getElementById('ld-err').textContent = t; };
  document.getElementById('ld-ok').onclick = async () => {
    const h = document.getElementById('ld-h').value.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(h)){ err('영어 소문자, 숫자, - 로 2글자 이상 적어 주세요'); return; }
    try{ if ((await F.getDoc(F.doc(db, 'homes', h))).exists()){ err('이미 있는 홈 이름이에요'); return; } }catch(e){ err('이미 있는 홈 이름이에요'); return; }
    if (!admin){
      const c = cleanCode(document.getElementById('ld-code').value);
      if (!c){ err('초대코드를 넣어 주세요'); return; }
      try{ const d = await F.getDoc(F.doc(db, 'invites', c)); if (!d.exists()){ err('없는 초대코드예요'); return; } if (d.data().used){ err('이미 쓰인 초대코드예요'); return; } }
      catch(e){ err('초대코드를 확인하지 못했어요'); return; }
      try{ sessionStorage.setItem('ll-invite', c); }catch(e){}
    }
    location.href = '/' + encodeURIComponent(h);
  };
}

async function loadInvites(ctx){
  const { db, F } = ctx, ul = document.getElementById('ld-inv');
  let list = [];
  try{ list = (await F.getDocs(F.collection(db, 'invites'))).docs.map(d => ({ c: d.id, ...d.data() })); }catch(e){ ul.innerHTML = '<li>목록을 못 불러왔어요</li>'; return; }
  list.sort((a, b) => (+!!a.used - +!!b.used) || ((b.ts?.seconds || 0) - (a.ts?.seconds || 0)));
  ul.innerHTML = list.length ? list.map(x => '<li class="' + (x.used ? 'used' : '') + '"><code>' + esc(x.c) + '</code><span class="st">' + (x.used ? '→ /' + esc(x.usedFor || '') : '아직 안 씀') + '</span>' +
    (x.used ? '' : '<button type="button" class="sbtn sm" data-cp="' + esc(x.c) + '">복사</button>') + '<button type="button" class="x" data-del="' + esc(x.c) + '" aria-label="지우기">✕</button></li>').join('') : '<li>아직 만든 코드가 없어요</li>';
  ul.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.cp).then(() => ctx.toast('복사했어요'), () => ctx.toast(b.dataset.cp)); });
  ul.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { try{ await F.deleteDoc(F.doc(db, 'invites', b.dataset.del)); loadInvites(ctx); }catch(e){ ctx.toast('못 지웠어요'); } });
  const nb = document.getElementById('ld-newc');
  if (nb) nb.onclick = async () => {
    nb.disabled = true;
    try{ const c = newCode(); await F.setDoc(F.doc(db, 'invites', c), { used: false, ts: F.serverTimestamp() }); await loadInvites(ctx); navigator.clipboard?.writeText(c).catch(() => {}); ctx.toast(c + ' 만들고 복사했어요'); }
    catch(e){ ctx.toast('코드를 못 만들었어요'); }
    nb.disabled = false;
  };
}
