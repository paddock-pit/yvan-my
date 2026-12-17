// Love Lap 테마 · 레이아웃 — 러브로그 「테마 · 레이아웃」 칸의 설정을 홈에 입혀요
// 값은 모드(A/B)마다 M.look 안에 있어요. (색 · 기본 글꼴 일부는 extras.js 의 applyLook 이 맡아요)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const P = 'body.ll-th ';

/* ───────── 프리셋 (홈 전체 분위기) ───────── */
const PRESETS = {
  win98: `
body.ll-th:not(#ll){--bg:#008080;--card:#c0c0c0;--line:#808080;--tx:#000;--body:#111;--muted:#404040;--pri:#000080;--ink:#000}
${P}.side,${P}.post-card,${P}#view-post .side,${P}.head{border:2px solid;border-color:#fff #404040 #404040 #fff!important;border-radius:0!important;box-shadow:1px 1px 0 #000}
${P}.side>.label,${P}.ww>.label{margin:-16px -18px 12px!important;padding:4px 8px!important;background:linear-gradient(90deg,#000080,#1084d0);color:#fff!important;font:700 12px 'Pretendard Variable',sans-serif!important;letter-spacing:0!important}
${P}#catbar a{background:#c0c0c0!important;color:#000!important;border:2px solid!important;border-color:#fff #404040 #404040 #fff!important;border-radius:0!important;font:12px 'Pretendard Variable',sans-serif!important;letter-spacing:0!important;padding:5px 14px!important}
${P}#catbar a.on{border-color:#404040 #fff #fff #404040!important}
${P}*{font-family:'Pretendard Variable','MS Sans Serif',sans-serif}`,
  vhs: `
body.ll-th:not(#ll){--bg:#0a0a12;--card:#11111c;--line:rgba(255,60,120,.4);--tx:#f2f0ff;--body:#d9d6f0;--muted:#8b86b0;--pri:#ff3c78;--ink:#fff}
${P}{font-family:'VT323','IBM Plex Mono',monospace}
${P}.head h1,${P}.pv-title,${P}.label{text-shadow:2px 0 #ff3c78,-2px 0 #2fd4ff}
body.ll-th::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:9999;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px);animation:thVhs 6s steps(60) infinite}
@keyframes thVhs{50%{transform:translateY(1px)}}
body.ll-th .head::before{content:"▶ PLAY   SP 0:00:00";position:absolute;left:18px;top:14px;z-index:3;font:20px 'VT323',monospace;color:#fff;letter-spacing:.1em}`,
  y2k: `
body.ll-th:not(#ll){--bg:#f7e9ff;--card:#ffffff;--line:#c9a6ff;--tx:#5a3d7a;--body:#6d5390;--muted:#a58cc4;--pri:#ff7ac8;--ink:#5a3d7a}
${P}.side,${P}.post-card,${P}#view-post .side{border:2px solid #c9a6ff!important;border-radius:14px!important;box-shadow:4px 4px 0 #e6d1ff}
${P}.side>.label,${P}.ww>.label{margin:-16px -18px 12px!important;padding:6px 12px!important;border-radius:12px 12px 0 0;background:linear-gradient(90deg,#ffb3e1,#c9a6ff,#a6d8ff);color:#fff!important}
${P}.side>.label::after,${P}.ww>.label::after{content:"– □ ×";float:right;letter-spacing:.3em}
${P}#catbar a{border-radius:999px!important;background:#fff!important;border:2px solid #c9a6ff!important;color:#7a5aa0!important;padding:6px 14px!important}
${P}#catbar a.on{background:linear-gradient(90deg,#ffb3e1,#c9a6ff)!important;color:#fff!important}`,
  neon: `
body.ll-th:not(#ll){--bg:#07040f;--card:#0e0820;--line:rgba(255,64,200,.5);--tx:#f7e9ff;--body:#e4d4f5;--muted:#9a86b8;--pri:#ff40c8;--ink:#fff}
${P}.side,${P}.post-card,${P}#view-post .side,${P}.head{box-shadow:0 0 0 1px var(--pri),0 0 18px color-mix(in srgb,var(--pri) 40%,transparent),inset 0 0 18px color-mix(in srgb,var(--pri) 12%,transparent)}
${P}.head h1,${P}.label,${P}.pv-title{color:#fff!important;text-shadow:0 0 6px var(--pri),0 0 18px var(--pri),0 0 32px #40c8ff}
${P}#catbar a.on{box-shadow:0 0 12px var(--pri)}`,
  news: `
body.ll-th:not(#ll){--bg:#f2ede1;--card:#f7f3e8;--line:#1a1a1a;--tx:#1a1a1a;--body:#2a2a2a;--muted:#6b6458;--pri:#1a1a1a;--ink:#000}
${P}{font-family:'Noto Serif KR',Georgia,serif}
${P}.head{border:0!important;border-top:4px double #1a1a1a!important;border-bottom:4px double #1a1a1a!important;background:none!important;min-height:auto!important}
${P}.head .bgimg,${P}.head .shade{display:none}
body.hm-vert.ll-th #ll-head{padding-top:0!important}
${P}.head .in{text-align:center;padding:22px 0}
${P}.head h1{font:900 clamp(34px,7vw,72px)/1 'Playfair Display','Noto Serif KR',serif!important;letter-spacing:-.01em!important;color:#000!important}
${P}.head .over{font:12px 'Noto Serif KR',serif!important;letter-spacing:.3em;border-bottom:1px solid #1a1a1a;padding-bottom:8px;margin-bottom:10px}
${P}.side,${P}.post-card,${P}#view-post .side{border:0!important;border-top:2px solid #1a1a1a!important;background:transparent!important;border-radius:0!important}
${P}.label{font-family:'Noto Serif KR',serif!important;color:#000!important;letter-spacing:.18em}
${P}#catbar a{border:0!important;border-radius:0!important;background:none!important;color:#1a1a1a!important;border-right:1px solid #1a1a1a!important;padding:4px 16px!important;font-family:'Noto Serif KR',serif!important}
${P}#catbar a.on{text-decoration:underline;text-underline-offset:5px}`,
  news_photo: `${P}.head .bgimg{display:block!important;position:relative;height:220px;margin-top:10px}${P}.head{display:block!important}`,
  hud: `
body.ll-th:not(#ll){--bg:#030a0d;--card:rgba(6,22,28,.85);--line:rgba(79,227,255,.35);--tx:#d9f7ff;--body:#b4e6f2;--muted:#5f8fa0;--pri:#4fe3ff;--ink:#eaffff}
${P}{font-family:'Share Tech Mono','IBM Plex Mono',monospace}
${P}.side,${P}.post-card,${P}#view-post .side,${P}.head{border-radius:0!important;clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px))}
${P}.side>.label::before,${P}.ww>.label::before{content:"▸ "}
body.ll-th::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(rgba(79,227,255,.05) 1px,transparent 1px) 0 0/100% 4px,radial-gradient(circle at 50% 0,rgba(79,227,255,.12),transparent 60%)}`
};
export const PRESET_LIST = [['', 'LUVLOG 기본'], ['win98', '레트로 창 — Windows 98풍'], ['vhs', '비디오 테이프 — VHS 레코딩'], ['y2k', '레트로 OS 창 — Y2K 파스텔'], ['neon', '네온 사인'], ['news', '옛 신문'], ['hud', '사이버펑크 HUD']];

/* ───────── 각 설정 → CSS ───────── */
const CATSH = {
  square: `${P}#catbar a{border-radius:0!important}`,
  folder: `${P}#catbar{gap:2px!important;border-bottom:1px solid var(--line)}${P}#catbar a{border-radius:8px 8px 0 0!important;border-bottom:0!important;background:color-mix(in srgb,var(--card) 70%,transparent)!important}${P}#catbar a.on{background:var(--card)!important;color:var(--pri)!important;border-color:var(--line)!important}`,
  bracket: `${P}#catbar a{border:0!important;background:none!important}${P}#catbar a.on::before{content:"[ "}${P}#catbar a.on::after{content:" ]"}${P}#catbar a.on{color:var(--pri)!important}`,
  dot: `${P}#catbar{gap:0!important}${P}#catbar a{border:0!important;background:none!important;padding:6px 10px!important}${P}#catbar a+a::before{content:"·";margin-right:14px;opacity:.5}${P}#catbar a.on{color:var(--pri)!important}`,
  vtoc: `${P}#catbar{flex-direction:column!important;align-items:flex-start!important;gap:2px!important}${P}#catbar a{border:0!important;background:none!important;padding:4px 0!important}${P}#catbar a.on{color:var(--pri)!important}${P}#catbar a.on::before{content:"— "}`
};
const SCROLL = {
  dot: `html.ll-th-sb ::-webkit-scrollbar{width:10px}html.ll-th-sb ::-webkit-scrollbar-thumb{background:radial-gradient(circle,var(--pri) 3px,transparent 3.5px) center/10px 14px repeat-y;border-radius:0}`,
  line: `html.ll-th-sb ::-webkit-scrollbar{width:3px}html.ll-th-sb ::-webkit-scrollbar-thumb{background:var(--pri)}`,
  rail: `html.ll-th-sb ::-webkit-scrollbar{width:10px}html.ll-th-sb ::-webkit-scrollbar-track{background:linear-gradient(90deg,transparent 4px,var(--line) 4px 6px,transparent 6px)}html.ll-th-sb ::-webkit-scrollbar-thumb{background:var(--pri);border-radius:6px;border:2px solid var(--bg)}`,
  grad: `html.ll-th-sb ::-webkit-scrollbar{width:8px}html.ll-th-sb ::-webkit-scrollbar-thumb{background:linear-gradient(var(--pri),color-mix(in srgb,var(--pri) 30%,#fff));border-radius:8px}`,
  hide: `html.ll-th-sb ::-webkit-scrollbar{display:none}html.ll-th-sb{scrollbar-width:none}`,
  '': `html.ll-th-sb ::-webkit-scrollbar{width:8px}html.ll-th-sb ::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--pri) 55%,transparent);border-radius:8px}`
};
const ROWS = {
  num: `${P}.post-list{counter-reset:pr;grid-template-columns:1fr!important;gap:0!important}${P}.post-list .post-card{counter-increment:pr;flex-direction:row!important;align-items:baseline;min-height:0!important;border-width:0 0 1px!important;background:none!important;padding:14px 4px!important}${P}.post-list .post-card::before{content:counter(pr,decimal-leading-zero);font:700 13px 'IBM Plex Mono',monospace;color:var(--pri);margin-right:6px}${P}.post-list .pc-ex{display:none}`,
  dots: `${P}.post-list{grid-template-columns:1fr!important;gap:0!important}${P}.post-list .post-card{display:grid!important;grid-template-columns:auto 1fr auto;align-items:baseline;min-height:0!important;border:0!important;background:none!important;padding:10px 2px!important}${P}.post-list .post-card .pc-top{order:3}${P}.post-list .pc-title{order:1}${P}.post-list .post-card::after{content:"";order:2;border-bottom:2px dotted var(--line);margin:0 8px;height:0;align-self:center}${P}.post-list .pc-ex,${P}.post-list .pc-cat,${P}.post-list .pc-lock{display:none}`,
  card: `${P}.post-list .post-card{border-radius:14px!important;box-shadow:0 6px 20px rgba(0,0,0,.18)}`,
  minimal: `${P}.post-list{grid-template-columns:1fr!important;gap:0!important}${P}.post-list .post-card{border:0!important;background:none!important;min-height:0!important;padding:10px 0!important}${P}.post-list .pc-ex{display:none}`,
  leftline: `${P}.post-list{grid-template-columns:1fr!important}${P}.post-list .post-card{border:0!important;border-left:3px solid var(--pri)!important;background:none!important;min-height:0!important;padding:8px 16px!important}`
};
const DIV = { soft: 'color-mix(in srgb,var(--line) 45%,transparent)', dotted: 'dotted', dashed: 'dashed', pri: 'var(--pri)', none: 'transparent' };
const FRAMES = {
  polaroid: `${P}.pv-body img{background:#fff;padding:10px 10px 34px;box-shadow:0 8px 24px rgba(0,0,0,.25);transform:rotate(-1deg)}`,
  film: `${P}.pv-body img{border:14px solid #111;border-image:repeating-linear-gradient(90deg,#111 0 8px,#eee 8px 14px,#111 14px 22px) 14}`,
  round: `${P}.pv-body img{border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25)}`,
  thin: `${P}.pv-body img{border:1px solid var(--line);padding:6px}`
};
const QUOTES = {
  quote: `${P}.pv-body blockquote:not([class]){position:relative;border:0;padding:6px 0 6px 46px;font-size:1.06em}${P}.pv-body blockquote:not([class])::before{content:"“";position:absolute;left:0;top:-14px;font:700 60px/1 Georgia,serif;color:var(--pri)}`,
  letter: `${P}.pv-body blockquote:not([class]){border:0;padding:20px 24px;background:#fbf7ee repeating-linear-gradient(transparent 0 29px,#e7dcc8 29px 30px);color:#4a4033;border-radius:4px;line-height:30px}`
};
const LINKS = {
  draw: `${P}.pv-body a{text-decoration:none;background:linear-gradient(var(--pri),var(--pri)) 0 100%/0 1px no-repeat;transition:background-size .3s}${P}.pv-body a:hover{background-size:100% 1px}`,
  mark: `${P}.pv-body a{text-decoration:none;background:linear-gradient(transparent 60%,color-mix(in srgb,var(--pri) 35%,transparent) 60%)}`,
  pri: `${P}.pv-body a{color:var(--pri);text-decoration:none;font-weight:600}`
};
const WT = {
  underline: `${P}.side>.label,${P}.ww>.label{display:inline-block;padding-bottom:6px;border-bottom:2px solid var(--pri)}`,
  pill: `${P}.side>.label,${P}.ww>.label{display:inline-block;padding:5px 12px;border-radius:999px;background:var(--pri);color:var(--card)!important}`,
  sides: `${P}.side>.label,${P}.ww>.label{text-align:center}${P}.side>.label::after,${P}.ww>.label::after{content:" " attr(data-sym)}`,
  vertical: `${P}.side>.label,${P}.ww>.label{position:absolute;left:4px;top:16px;writing-mode:vertical-rl;margin:0!important}${P}.side:has(>.label),${P}.ww:has(>.label){padding-left:30px!important}`
};
const HDDECO = {
  none: `${P}.head::before,${P}.head::after{display:none!important}`,
  band: `${P}.head::before{content:attr(data-band);position:absolute;left:0;right:0;top:0;z-index:3;padding:6px 14px;background:var(--pri);color:var(--card);font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.24em}`,
  double: `${P}.head{outline:1px solid var(--line);outline-offset:4px}`,
  film: `${P}.head::before,${P}.head::after{content:"";position:absolute;left:0;right:0;height:14px;z-index:3;background:repeating-linear-gradient(90deg,#111 0 10px,transparent 10px 16px,#111 16px 26px) ,#111;-webkit-mask:repeating-linear-gradient(90deg,#000 0 10px,transparent 10px 16px);}${P}.head::before{top:0}${P}.head::after{bottom:0}`,
  stamp: `${P}.head{outline:2px dashed var(--pri);outline-offset:-10px}`,
  scan: `${P}.head .hly{display:block!important;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px)}${P}.head::before{content:attr(data-band);position:absolute;right:16px;top:12px;z-index:3;font:600 11px 'IBM Plex Mono',monospace;color:#ff4a4a;letter-spacing:.2em}`
};
const HDNAME = {
  type: `${P}.head h1{overflow:hidden;white-space:nowrap;border-right:2px solid currentColor;width:0;animation:thType 2.2s steps(24) .3s forwards,thCaret .8s steps(1) infinite;display:inline-block}@keyframes thType{to{width:100%}}@keyframes thCaret{50%{border-color:transparent}}`,
  wave: `${P}.head h1{animation:thWave 3s ease-in-out infinite}@keyframes thWave{50%{transform:translateY(-4px) skewX(-2deg)}}`,
  neon: `${P}.head h1{animation:thNeon 3s infinite;text-shadow:0 0 6px var(--pri),0 0 16px var(--pri)}@keyframes thNeon{0%,18%,22%,62%,64%,100%{opacity:1}20%,63%{opacity:.35}}`,
  holo: `${P}.head h1{background:linear-gradient(100deg,#ff9ad5,#9ad5ff,#d5ff9a,#ffd59a,#ff9ad5);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:thHolo 6s linear infinite}@keyframes thHolo{to{background-position:300% 0}}`,
  glitch: `${P}.head h1{animation:thGlitch 2.8s infinite}@keyframes thGlitch{0%,92%,100%{text-shadow:none;transform:none}93%{text-shadow:3px 0 #ff2f6d,-3px 0 #2fd4ff;transform:translateX(2px)}95%{text-shadow:-3px 0 #ff2f6d,3px 0 #2fd4ff;transform:translateX(-2px)}97%{transform:skewX(8deg)}}`,
  shimmer: `${P}.head h1{animation:thShim 4s ease-in-out infinite}@keyframes thShim{50%{opacity:.55;filter:blur(.6px)}}`
};

let fx = { off: [] };
const once = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); fx.off.push(() => t.removeEventListener(ev, fn, o)); };

/* ───────── 소리 (직접 만든 짧은 효과음) ───────── */
let ac = null;
function beep(kind, vol){
  try{
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    const v = Math.max(0, Math.min(1, (vol ?? 60) / 100)) * (kind === 'click' || kind === 'key' ? .9 : .4);
    const osc = (type, f1, f2, dur, start = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f1, t + start); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + start + dur); o.connect(g); o.start(t + start); o.stop(t + start + dur); };
    const noise = (dur, hp = 1000) => { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); s.start(t); };
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .25);
    ({ click: () => { noise(.018, 1800); osc('square', 1800, 0, .008); setTimeout(() => { if (!ac) return; const t2 = ac.currentTime, g2 = ac.createGain(); g2.connect(ac.destination); g2.gain.setValueAtTime(v * .7, t2); g2.gain.exponentialRampToValueAtTime(.0001, t2 + .06); const b = ac.createBuffer(1, ac.sampleRate * .014, ac.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * (1 - i / dd.length); const sb = ac.createBufferSource(); sb.buffer = b; const hf = ac.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 2600; sb.connect(hf); hf.connect(g2); sb.start(); }, 75); }, key: () => { noise(.04, 1200); osc('square', 180, 0, .02); }, tap: () => osc('sine', 520, 380, .08), beep: () => osc('square', 1200, 0, .07),
      pop: () => osc('sine', 300, 900, .07), reload: () => { noise(.05, 600); setTimeout(() => noise(.04, 1800), 90); }, shutter: () => { noise(.03, 3000); setTimeout(() => noise(.05, 1500), 60); },
      '8bit': () => { osc('square', 660, 0, .05); osc('square', 990, 0, .06, .05); }, gb: () => osc('square', 1320, 0, .04), glass: () => { osc('sine', 2093, 0, .25); osc('sine', 3136, 0, .18); },
      drop: () => osc('sine', 1400, 400, .12) })[kind]?.();
  }catch(e){}
}

/* ───────── 홈에 입히기 ───────── */
export function apply(M, ctx = {}){
  const L = M.look || {}, b = document.body, r = [];
  fx.off.forEach(f => f()); fx.off = [];
  document.querySelectorAll('.ll-th-fx').forEach(e => e.remove());
  // 01 프리셋 · 헤더
  if (L.preset && PRESETS[L.preset]){ r.push(PRESETS[L.preset]); if (L.preset === 'news' && L.newsPhoto) r.push(PRESETS.news_photo); }
  const hd = $('#ll-head');
  const HC = ['hl-center', 'hl-card', 'hl-split', 'hl-minimal', 'hl-mag', 'hb-none', 'hm-vert', 'hm-colL', 'hm-colR', 'ht-fade', 'ht-none', 'ht-slide', 'ht-kb', 'ht-blur', 'ht-black', 'ht-wipe', 'hy-fog', 'hy-glow'];
  if (hd){
    HC.forEach(c => hd.classList.remove(c));
    if (L.hdLay) hd.classList.add('hl-' + L.hdLay);
    if (L.hdBorder === 'none') hd.classList.add('hb-none');
    if (L.hdTrans) hd.classList.add('ht-' + L.hdTrans);
    if (L.hdLayer) hd.classList.add('hy-' + L.hdLayer);
    hd.dataset.band = L.hdBand || '● REC  CH.01';
    if (L.hdMode === 'none') hd.hidden = true;
    const ov = $('#pg-over', hd), nm = $('#pg-name', hd), sb = $('#pg-sub', hd);
    if (ov) ov.style.display = L.hdShowOver === false ? 'none' : '';
    if (nm) nm.style.display = L.hdShowName === false ? 'none' : '';
    if (sb) sb.style.display = L.hdShowSub === false ? 'none' : '';
    if (L.hdPos){ [...hd.classList].filter(c => /^ht-(lb|cb|cc|lt|ct|rb|rt|lc|rc)$/.test(c)).forEach(c => hd.classList.remove(c)); hd.classList.add('ht-' + L.hdPos); }
  }
  ['hm-vert', 'hm-colL', 'hm-colR'].forEach(c => b.classList.remove(c));
  if (['vert', 'colL', 'colR'].includes(L.hdMode)) b.classList.add('hm-' + L.hdMode);
  if (L.hdFsName) r.push(P + '.head h1{font-size:' + L.hdFsName + 'px!important}');
  if (L.hdFsOver) r.push(P + '.head .over{font-size:' + L.hdFsOver + 'px!important}');
  if (L.hdFsSub) r.push(P + '.head .sub{font-size:' + L.hdFsSub + 'px!important}');
  if (L.hdCOver) r.push(P + '.head .over{color:' + L.hdCOver + '!important}');
  if (L.hdCSub) r.push(P + '.head .sub{color:' + L.hdCSub + '!important}');
  if (L.hdCDday) r.push(P + '.head .dday{color:' + L.hdCDday + '!important}');
  if (L.hdDeco && HDDECO[L.hdDeco]) r.push(HDDECO[L.hdDeco]);
  if (L.hdName && HDNAME[L.hdName]) r.push(HDNAME[L.hdName]);
  // 표시줄 (오른쪽 위 LOVE LAP · @핸들)
  const tb = $('.topbar');
  if (tb){ ['tb-pill', 'tb-glass', 'tb-label', 'tb-lt', 'tb-lb', 'tb-rb', 'tb-fold'].forEach(c => tb.classList.remove(c)); if (L.topbar) tb.classList.add('tb-' + L.topbar); if (L.topPos) tb.classList.add('tb-' + L.topPos); if (L.topFold) tb.classList.add('tb-fold'); }
  // 홈 구조
  ['st-mag', 'st-classic', 'st-letter', 'st-feed', 'st-one', 'st-track', 'st-label', 'st-mini', 'st-frame', 'sd-l', 'sd-3', 'sd-stick'].forEach(c => b.classList.remove(c)); [...b.classList].filter(c => /^fr-/.test(c)).forEach(c => b.classList.remove(c));
  if (L.struct === 'frame') b.classList.add('fr-' + (L.frameSt || 'wood'));
  if (L.struct) b.classList.add('st-' + L.struct);
  if (L.side === 'l') b.classList.add('sd-l'); if (L.side === '3') b.classList.add('sd-3');
  if (L.sideStick) b.classList.add('sd-stick');
  if (L.belowCols) r.push('body.st-letter #home-grid,body.st-feed #home-grid,body.st-one #home-grid,body.st-frame #home-grid{grid-template-columns:repeat(' + (+L.belowCols) + ',minmax(0,1fr))!important}');
  // 02 글씨 (위젯 제목 · 내 글꼴)
  if (L.myFont && L.myFont.url) r.push("@font-face{font-family:'LLMyFont';src:url('" + L.myFont.url + "');font-display:swap}");
  if (L.wfont) r.push(P + '.side>.label,' + P + '.ww>.label,' + P + '.sec-head h2{font-family:' + L.wfont + '!important}');
  if (L.wfs) r.push(P + '.side>.label,' + P + '.ww>.label{font-size:' + L.wfs + 'px!important}');
  if (L.mfs) r.push(P + '#catbar a{font-size:' + L.mfs + 'px!important}');
  // 03 색
  const C = L.tc || {};
  if (C.name) r.push(P + '.head h1{color:' + C.name + '!important}');
  if (C.wt) r.push(P + '.side>.label,' + P + '.ww>.label{color:' + C.wt + '!important}');
  if (C.tab) r.push(P + '#catbar a:not(.on){color:' + C.tab + '!important}');
  if (C.lt) r.push(P + '.pc-title,' + P + '.post-rows b,' + P + '.wl-it b{color:' + C.lt + '!important}');
  if (C.pt) r.push(P + '.pv-title{color:' + C.pt + '!important}');
  if (C.body) r.push(P + '.pv-body,' + P + '.pc-ex,' + P + '.ww p,' + P + '.nt-b{color:' + C.body + '!important}');
  if (C.btn) r.push(P + '.own-btn,' + P + '.pv-back,' + P + '.sec-head .en,' + P + '.lt-btn{color:' + C.btn + '!important;border-color:' + C.btn + '!important}');
  const CARD = {
    glass: `${P}.side,${P}.post-card,${P}#view-post .side{background:color-mix(in srgb,var(--card) 45%,transparent)!important;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}`,
    paper: `${P}.side,${P}.post-card,${P}#view-post .side{box-shadow:0 10px 24px rgba(0,0,0,.18),0 1px 0 rgba(0,0,0,.05)}${P}#home-grid .side:nth-child(odd){transform:rotate(-.6deg)}${P}#home-grid .side:nth-child(even){transform:rotate(.5deg)}`,
    line: `${P}.side,${P}.post-card,${P}#view-post .side{background:transparent!important}`,
    nolabel: `${P}.side>.label,${P}.ww>.label{display:none!important}`
  };
  if (L.cardSkin && CARD[L.cardSkin]) r.push(CARD[L.cardSkin]);
  if (L.contrast) r.push(P + '{--tx:color-mix(in srgb,var(--tx) ' + (100 - L.contrast) + '%,' + (L.tone === 'light' ? '#000' : '#fff') + ');--body:color-mix(in srgb,var(--body) ' + (100 - L.contrast) + '%,' + (L.tone === 'light' ? '#000' : '#fff') + ')}' + P + '.side,' + P + '.post-card{text-shadow:0 1px ' + (L.contrast / 20) + 'px ' + (L.tone === 'light' ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.6)') + '}');
  if (L.motion){ r.push('@keyframes thIn{from{opacity:0;transform:translateY(6px)}}' + P + '#view-page>*{animation:thIn .45s ease both}' + P + '.pv-body a{transition:color .2s}'); readBar(); }
  // 04 글 · 목록
  const cs = L.catShape2; if (cs && CATSH[cs]) r.push(CATSH[cs]);
  if (L.catSel === 'soft') r.push(P + '#catbar a.on{background:none!important;border-color:var(--line)!important;color:var(--pri)!important}');
  if (L.catSel === 'none') r.push(P + '#catbar a.on{background:none!important;border-color:var(--line)!important;color:inherit!important}');
  if (L.catPos === 'side') r.push(P + '#catbar{display:none!important}');
  if (L.quote && QUOTES[L.quote]) r.push(QUOTES[L.quote]);
  if (L.para) r.push(P + '.pv-body p{margin:0 0 ' + L.para + '}');
  if (L.link && LINKS[L.link]) r.push(LINKS[L.link]);
  if (L.bodyW) r.push(P + '.pv-body{max-width:' + L.bodyW + 'px;margin-inline:auto}');
  if (L.talk) r.push(P + '.pv-body .tk{color:var(--pri);font-weight:700}');
  if (L.galCols) r.push(P + '#gal{grid-template-columns:repeat(' + L.galCols + ',minmax(0,1fr))!important}' + P + '.gal-grid{grid-template-columns:repeat(' + L.galCols + ',minmax(0,1fr))!important}');
  const RAT = { wide: '16/9', square: '1', tall: '3/4', '43': '4/3' };
  if (L.galRatio === 'orig' || L.galRatio === 'masonry') r.push(P + '#gal a,' + P + '.gal-grid a{aspect-ratio:auto!important}' + P + '#gal img,' + P + '.gal-grid img{height:auto!important}' + (L.galRatio === 'masonry' ? P + '.gal-grid{display:block!important;columns:' + (L.galCols || 3) + ';column-gap:8px}' + P + '.gal-grid a{margin-bottom:8px;break-inside:avoid}' : ''));
  else if (RAT[L.galRatio]) r.push(P + '#gal a,' + P + '.gal-grid a{aspect-ratio:' + RAT[L.galRatio] + '!important}');
  // 05 모양 · 화면
  const rad = L.corner === 'sharp' ? 0 : L.corner === 'soft' ? 6 : null;
  if (rad != null) r.push(P + '.side,' + P + '.post-card,' + P + '#view-post .side,' + P + '.head,' + P + '.own-btn,' + P + '#catbar a{border-radius:' + rad + 'px!important}');
  if (L.btn === 'square') r.push(P + '.own-btn,' + P + '.pv-back,' + P + '.sec-head .en{border-radius:0!important}');
  if (L.btn === 'pill') r.push(P + '.own-btn{border-radius:999px!important}');
  if (L.btn === 'text') r.push(P + '.own-btn{border:0!important;background:none!important;text-decoration:underline;text-underline-offset:4px}');
  if (L.row && ROWS[L.row]) r.push(ROWS[L.row]);
  if (L.divider){ const d = DIV[L.divider]; r.push(L.divider === 'dotted' || L.divider === 'dashed' ? P + '.wl-it,' + P + '.post-rows a{border-bottom-style:' + d + '!important}' : P + '.wl-it,' + P + '.post-rows a,' + P + '.ww-todo li,' + P + '.ww-ln a{border-bottom-color:' + d + '!important}'); }
  if (L.cDate) r.push(P + '.pc-top>span:last-child,' + P + '.wl-d,' + P + '.post-rows .rd{color:' + L.cDate + '!important}');
  if (L.cCat) r.push(P + '.pc-cat{background:' + L.cCat + '!important}');
  if (L.hideCat) r.push(P + '.post-card .pc-cat{display:none}');
  if (L.hideThumb) r.push(P + '.post-grid img{display:none}');
  if (L.postHead === 'cover') r.push(P + '#view-post .pv-title{font-size:clamp(28px,5vw,48px);text-align:center;padding:40px 0;border-bottom:1px solid var(--line)}');
  if (L.postHead === 'news') r.push(P + '#view-post .pv-title{font:900 clamp(30px,5vw,52px)/1.05 \'Noto Serif KR\',serif;border-top:4px double var(--tx);border-bottom:1px solid var(--tx);padding:14px 0}');
  if (L.postHead === 'ticket') r.push(P + '#view-post .pv-title{display:inline-block;padding:12px 26px;border:1px dashed var(--pri);border-radius:6px;background:color-mix(in srgb,var(--pri) 10%,transparent)}');
  if (L.postBorder === false) r.push(P + '#view-post .side{border-color:transparent!important;background:transparent!important}');
  if (L.frame && FRAMES[L.frame]) r.push(FRAMES[L.frame]);
  document.documentElement.classList.add('ll-th-sb'); r.push(SCROLL[L.scroll || ''] || '');
  // 06 효과 · 커서
  if (L.wtStyle && WT[L.wtStyle]) r.push(WT[L.wtStyle]);
  if (L.wtSym != null && L.wtSym !== ''){ r.push(P + '.side>.label::before,' + P + '.ww>.label::before{content:"' + String(L.wtSym).replace(/["\\]/g, '') + ' "}'); document.querySelectorAll('.side>.label,.ww>.label').forEach(x => x.dataset.sym = L.wtSym); }
  if (L.dots) r.push('body.ll-th::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(color-mix(in srgb,var(--tx) 18%,transparent) 1px,transparent 1.4px) 0 0/16px 16px}');
  if (L.curImg) r.push('@media (hover:hover){html,body,body *{cursor:url("' + L.curImg + '") 4 4,auto!important}a,button,a *,button *{cursor:url("' + L.curImg + '") 4 4,pointer!important}}');
  let st = $('#ll-theme-css');
  if (!st){ st = document.createElement('style'); st.id = 'll-theme-css'; const u = $('#user-css'); u ? u.before(st) : document.head.appendChild(st); }
  st.textContent = BASE + r.join('\n');
  b.classList.add('ll-th');
  // 움직이는 것들
  if (L.cursorFx) cursorFx(L.cursorFx, L.cursorFxC);
  if (L.clickFx) clickChars(L.clickFx);
  if (L.snd){
    const play = () => { if (L.snd === 'custom' && L.sndUrl){ const a = new Audio(L.sndUrl); a.volume = Math.min(1, (L.sndV ?? 60) / 100); a.play().catch(() => {}); } else beep(L.snd, L.sndV ?? 60); };
    once(document, 'pointerdown', e => { if (e.target.closest && e.target.closest('.ll-modal,#own-bar,#edit-bar')) return; play(); });
    // HTML 위젯(작은 창) 안을 눌러도 소리 나게
    const hook = f => { try { const d = f.contentDocument; if (!d || d.__llSnd) return; d.__llSnd = 1; d.addEventListener('pointerdown', play); fx.off.push(() => { d.removeEventListener('pointerdown', play); d.__llSnd = 0; }); } catch (e) {} };
    document.querySelectorAll('iframe').forEach(hook);
    once(document, 'load', e => { if (e.target.tagName === 'IFRAME') hook(e.target); }, true);
  }
  if (L.toTop) toTop(L.toTop);
  if (L.protect !== false) once(document, 'contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });
}
export const sound = beep;

// 읽기 진행 바 (움직임)
function readBar(){
  const bar = document.createElement('i'); bar.className = 'll-th-fx'; bar.style.cssText = 'position:fixed;left:0;top:0;height:2px;width:0;background:var(--pri);z-index:300;pointer-events:none;transition:width .1s';
  document.body.appendChild(bar);
  const f = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%'; };
  once(window, 'scroll', f, { passive: true }); f();
}
function cursorFx(kind, col){
  if (!matchMedia('(hover:hover)').matches) return;
  const ch = { sparkle: '✦', heart: '♥', bubble: '○' }[kind] || '✦';
  let last = 0;
  once(document, 'pointermove', e => {
    const n = performance.now(); if (n - last < 45) return; last = n;
    const p = document.createElement('i'); p.className = 'll-th-fx';
    p.textContent = ch; p.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;z-index:2147480000;pointer-events:none;font-style:normal;font-size:' + (10 + Math.random() * 8) + 'px;color:' + (col || 'var(--pri)') + ';translate:-50% -50%;transition:transform .9s ease-out,opacity .9s;opacity:1';
    document.body.appendChild(p);
    requestAnimationFrame(() => { p.style.transform = 'translate(' + (Math.random() * 30 - 15) + 'px,' + (kind === 'bubble' ? -40 : 24) + 'px) scale(.4)'; p.style.opacity = 0; });
    setTimeout(() => p.remove(), 950);
  });
}
function clickChars(str){
  const list = String(str).split(/\s+/).filter(Boolean); if (!list.length) return;
  once(document, 'pointerdown', e => {
    if (e.target.closest('.ll-modal,#own-bar,#edit-bar,input,textarea,select')) return;
    const p = document.createElement('i'); p.className = 'll-th-fx'; p.textContent = list[Math.floor(Math.random() * list.length)];
    p.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;z-index:2147480000;pointer-events:none;font-style:normal;font-size:20px;translate:-50% -50%;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .7s';
    document.body.appendChild(p); requestAnimationFrame(() => { p.style.transform = 'translateY(-34px) scale(1.3)'; p.style.opacity = 0; }); setTimeout(() => p.remove(), 750);
  });
}
function toTop(kind){
  const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'll-th-fx ll-totop tt-' + kind; bt.setAttribute('aria-label', '맨 위로');
  bt.innerHTML = kind === 'text' ? '↑ TOP' : kind === 'vertical' ? 'TOP' : kind === 'retro' ? '▲' : kind === 'ring' ? '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><circle class="rg" cx="18" cy="18" r="16" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="100.5" stroke-dashoffset="100.5" transform="rotate(-90 18 18)"/></svg><b>↑</b>' : '↑';
  bt.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
  document.body.appendChild(bt);
  const f = () => { bt.classList.toggle('show', scrollY > 300); const rg = bt.querySelector('.rg'); if (rg){ const h = document.documentElement.scrollHeight - innerHeight; rg.style.strokeDashoffset = 100.5 * (1 - (h > 0 ? scrollY / h : 0)); } };
  once(window, 'scroll', f, { passive: true }); f();
}

/* ───────── 홈 구조: 첫 화면에 글 목록을 같이 보여요 ───────── */
const thumbOf = p => { const m = String(p.body || '').match(/<img[^>]+src="([^"]+)"/i); return p.thumb || (m ? m[1].replace(/&amp;/g, '&') : ''); };
export function homePosts(M, D, isOwner){
  const L = M.look || {}; if (!L.struct) return '';
  let list = D.posts.filter(p => isOwner || !p.priv);
  if (L.homeSrc === 'feat') list = list.filter(p => p.feat);
  if (L.homeSrc === 'cat' && L.homeCat) list = list.filter(p => p.cat === L.homeCat);
  list = list.slice().sort((a, b) => String(b.date).localeCompare(a.date) || (b.at || 0) - (a.at || 0)).slice(0, +L.homeN || 6);
  if (!list.length) return '<p class="empty" style="opacity:.6">아직 글이 없어요.</p>';
  const ex = p => p.locked ? '🔒 비밀글' : p.priv ? '🔏 비공개 글' : esc(String(p.excerpt || '').slice(0, 110));
  if (L.struct === 'mag'){
    const [c, ...rest] = list, im = !c.locked && !c.priv ? thumbOf(c) : '';
    const n = L.magCards === 'none' ? 0 : L.magCards === '4' ? 4 : 2;
    return '<a class="mg-cover" href="#/p/' + esc(c.id) + '">' + (im ? '<img src="' + esc(im) + '" alt="">' : '') + '<div><span class="mg-k">' + esc(c.cat) + ' · ' + esc(c.date) + '</span><h2>' + esc(c.title) + '</h2>' + (L.magEx === false ? '' : '<p>' + ex(c) + '</p>') + '</div></a>' +
      (n ? '<div class="mg-cards">' + rest.slice(0, n).map(p => { const t = !p.locked && !p.priv ? thumbOf(p) : ''; return '<a href="#/p/' + esc(p.id) + '">' + (t ? '<img src="' + esc(t) + '" alt="">' : '') + '<span class="mg-k">' + esc(p.cat) + '</span><b>' + esc(p.title) + '</b></a>'; }).join('') + '</div>' : '');
  }
  const th = p => !p.locked && !p.priv ? thumbOf(p) : '';
  const href = p => '#/p/' + esc(p.id);
  if (L.struct === 'one'){
    const [c, ...rest] = list, im = th(c);
    const full = L.oneFull && !c.locked && !c.priv && c.htmlDoc == null;
    return '<section class="on-page' + (im ? ' has-im' : '') + '">' + (im ? '<img class="on-bg" src="' + esc(im) + '" alt="">' : '') +
      '<div class="on-in"><span class="mg-k">' + esc(c.cat) + ' · ' + esc(c.date) + '</span><h2>' + esc(c.title) + '</h2>' +
      (full ? '<div class="on-body">' + String(c.body || '') + '</div>' : '<p>' + ex(c) + '</p><a class="on-go" href="' + href(c) + '">글 읽기 →</a>') + '</div></section>' +
      (L.oneMore === false || !rest.length ? '' : '<nav class="on-more">' + rest.slice(0, 5).map(p => '<a href="' + href(p) + '"><i>' + esc(p.date) + '</i>' + esc(p.title) + '</a>').join('') + '</nav>');
  }
  if (L.struct === 'track'){
    const cov = list.map(th).find(Boolean) || '';
    const yr = String(list[0].date || '').slice(0, 4);
    return '<div class="tk-album">' + (L.trkCover === false ? '' : '<div class="tk-head">' + (cov ? '<img src="' + esc(cov) + '" alt="">' : '<div class="tk-noimg">♪</div>') +
      '<div><span class="mg-k">' + esc(L.trkKind || 'ALBUM') + '</span><h2>' + esc(L.trkTitle || D.name || '') + '</h2><p>' + esc(D.name || '') + (yr ? ' · ' + esc(yr) : '') + ' · ' + list.length + '곡</p></div></div>') +
      '<ol class="tk-list">' + list.map((p, i) => '<li><a href="' + href(p) + '"><span class="tk-n">' + String(i + 1).padStart(2, '0') + '</span><span class="tk-pl">▶</span><span class="tk-t"><b>' + esc(p.title) + '</b><i>' + esc(p.cat) + '</i></span><span class="tk-d">' + esc(String(p.date || '').slice(5)) + '</span></a></li>').join('') + '</ol></div>';
  }
  if (L.struct === 'label'){
    const g = {}; list.forEach(p => (g[p.cat] = g[p.cat] || []).push(p));
    return '<div class="lb-wrap">' + Object.keys(g).map((k, i) => '<section class="lb-sec" style="--li:' + i + '"><a class="lb-tag" href="#/c/' + encodeURIComponent(k) + '">' + esc(k) + '<em>' + g[k].length + '</em></a><div class="lb-box">' +
      g[k].map(p => '<a href="' + href(p) + '"><b>' + esc(p.title) + '</b><span>' + esc(p.date) + '</span></a>').join('') + '</div></section>').join('') + '</div>';
  }
  if (L.struct === 'mini'){
    const pics = list.map(p => [p, th(p)]).filter(x => x[1]).slice(0, 4);
    const cats = (D.cats || []).slice(0, 8);
    return '<div class="mn-book"><div class="mn-top"><b>' + esc(L.miniTitle || D.name || '') + '</b><span>' + esc(L.miniUrl || location.host + location.pathname) + '</span></div>' +
      '<div class="mn-sec"><h4>최근 게시물</h4><ul>' + list.map(p => '<li><a href="' + href(p) + '"><span class="mn-c">[' + esc(p.cat) + ']</span> ' + esc(p.title) + '</a><i>' + esc(String(p.date || '').slice(5)) + '</i></li>').join('') + '</ul></div>' +
      (pics.length ? '<div class="mn-sec"><h4>사진첩</h4><div class="mn-pics">' + pics.map(([p, t]) => '<a href="' + href(p) + '"><img src="' + esc(t) + '" alt="" loading="lazy"></a>').join('') + '</div></div>' : '') +
      (L.miniTabs === false ? '' : '<nav class="mn-tabs"><a href="#/">홈</a>' + cats.map(c => '<a href="#/c/' + encodeURIComponent(c) + '">' + esc(c) + '</a>').join('') + '</nav>') + '</div>';
  }
  if (L.struct === 'frame') return '<div class="fm-wall">' + list.map(p => { const t = th(p); return '<a href="' + href(p) + '"><span class="fm-pic">' + (t ? '<img src="' + esc(t) + '" alt="" loading="lazy">' : '<span class="fm-tx">' + esc(p.title) + '</span>') + '</span><span class="fm-plq"><b>' + esc(p.title) + '</b><i>' + esc(p.cat) + ' · ' + esc(p.date) + '</i></span></a>'; }).join('') + '</div>';
  if (L.struct === 'feed') return '<div class="fd-grid">' + list.map(p => { const t = !p.locked && !p.priv ? thumbOf(p) : ''; return '<a href="#/p/' + esc(p.id) + '">' + (t ? '<img src="' + esc(t) + '" alt="" loading="lazy">' : '<span class="fd-t">' + esc(p.title) + '</span>') + '<span class="fd-cap"><b>' + esc(p.title) + '</b><i>' + esc(p.date) + '</i></span></a>'; }).join('') + '</div>';
  if (L.struct === 'letter') return list.map(p => '<a class="lt-letter" href="#/p/' + esc(p.id) + '"><span class="mg-k">' + esc(p.date) + ' · ' + esc(p.cat) + '</span><h3>' + esc(p.title) + '</h3><p>' + ex(p) + '</p><span class="lt-more">이어서 읽기 →</span></a>').join('');
  return '<div class="cl-list">' + list.map(p => '<a href="#/p/' + esc(p.id) + '"><span class="mg-k">' + esc(p.cat) + ' · ' + esc(p.date) + '</span><h3>' + esc(p.title) + '</h3><p>' + ex(p) + '</p></a>').join('') + '</div>';
}

/* ───────── 기본 모양 (구조 · 헤더 · 표시줄 · 맨 위로) ───────── */
const BASE = `
/* 헤더 배치 */
.head.hl-center .in{text-align:center}.head.hl-center{align-items:center}
.head.hl-card{overflow:visible;margin-bottom:60px}.head.hl-card .in{position:absolute;left:50%;bottom:-48px;translate:-50% 0;width:min(440px,86%);padding:18px 22px;background:var(--card);border:1px solid var(--line);border-radius:14px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.head.hl-split{display:grid;grid-template-columns:1fr 1fr;align-items:stretch}.head.hl-split .bgimg{left:50%}.head.hl-split .shade{display:none}.head.hl-split .in{grid-column:1;display:flex;flex-direction:column;justify-content:center;background:var(--card)}
.head.hl-minimal .bgimg,.head.hl-minimal .shade{display:none}.head.hl-minimal{min-height:auto!important;background:none}
.head.hl-mag h1{font-size:clamp(40px,9vw,110px)!important;line-height:.95;letter-spacing:-.03em!important;text-transform:uppercase}
.head.hb-none{border-color:transparent!important}
.head.ht-rt{align-items:flex-start}.head.ht-rt .in{text-align:right}
.head.ht-lc,.head.ht-rc{align-items:center}.head.ht-rc .in{text-align:right}
/* 헤더 사진 전환 */
.head.ht-none .bgimg{transition:none!important}
.head.ht-blur .bgimg{transition:opacity 1.2s,filter 1.2s}.head.ht-blur .bgimg[style*="opacity: 0"]{filter:blur(16px)}
.head.ht-kb .bgimg{animation:thKb 14s ease-in-out infinite alternate}@keyframes thKb{to{transform:scale(1.12)}}
.head.ht-slide .bgimg{transition:opacity .9s,transform .9s}.head.ht-slide .bgimg[style*="opacity: 0"]{transform:translateX(6%)}
.head.ht-black .bgimg{transition:opacity .6s}.head.ht-black{background:#000!important}
.head.ht-wipe .bgimg{transition:clip-path 1.1s ease,opacity 0s .1s}.head.ht-wipe #pg-hero2[style*="opacity: 0"]{clip-path:inset(0 100% 0 0)}.head.ht-wipe #pg-hero2{clip-path:inset(0 0 0 0)}
.head.hy-fog .hly{display:block;background:radial-gradient(ellipse at 30% 70%,rgba(255,255,255,.18),transparent 60%),radial-gradient(ellipse at 70% 40%,rgba(255,255,255,.12),transparent 55%);background-size:200% 100%;animation:thFog 18s linear infinite}@keyframes thFog{to{background-position:200% 0}}
.head.hy-glow .hly{display:block;background:radial-gradient(ellipse at 50% 120%,color-mix(in srgb,var(--pri) 55%,transparent),transparent 60%);animation:thGlow 4s ease-in-out infinite}@keyframes thGlow{50%{opacity:.45}}
/* 세로 헤더 */
@media(min-width:861px){
body.hm-vert #view-page{display:grid;grid-template-columns:260px minmax(0,1fr);column-gap:24px;align-items:start}
body.hm-vert #view-page>*{grid-column:2}
body.hm-vert #ll-head{grid-column:1!important;grid-row:1/span 30;position:sticky;top:16px;flex-direction:column;min-height:0!important;padding-top:var(--headH,380px);max-height:calc(100vh - 32px)}
body.hm-vert #ll-head .bgimg{bottom:auto;height:min(var(--headH,380px),62vh)}body.hm-vert #ll-head{padding-top:min(var(--headH,380px),62vh)}body.hm-vert #ll-head .shade{display:none}
body.hm-colL #view-page,body.hm-colR #view-page{display:grid;grid-template-columns:38vw minmax(0,1fr);column-gap:28px;align-items:start;max-width:none}
body.hm-colR #view-page{grid-template-columns:minmax(0,1fr) 38vw}
body.hm-colL #view-page>*{grid-column:2}body.hm-colR #view-page>*{grid-column:1}
body.hm-colL #ll-head{grid-column:1!important}body.hm-colR #ll-head{grid-column:2!important}
body.hm-colL #ll-head,body.hm-colR #ll-head{grid-row:1/span 30;position:sticky;top:0;height:100vh;min-height:0!important;margin:0}
}
/* 홈 구조 */
#ll-hp{display:none}
body[data-view=home][class*=st-] #ll-hp{display:block}
@media(min-width:861px){
body.st-mag #ll-hw,body.st-classic #ll-hw{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;align-items:start}
body.st-mag.sd-l #ll-hw,body.st-classic.sd-l #ll-hw{grid-template-columns:300px minmax(0,1fr)}body.sd-l #ll-hw #ll-hp{order:2}
body.st-mag.sd-3 #ll-hw,body.st-classic.sd-3 #ll-hw{grid-template-columns:240px minmax(0,1fr) 240px}
body.st-mag.sd-3 #ll-hw #ll-hp,body.st-classic.sd-3 #ll-hw #ll-hp{grid-column:2;grid-row:1}
body.sd-stick #ll-hw>#home-grid{position:sticky;top:16px}
}
body.st-mag #home-grid,body.st-classic #home-grid{grid-template-columns:minmax(0,1fr)!important;grid-template-areas:none!important}
body.st-mag #home-grid .hcol,body.st-classic #home-grid .hcol{display:contents}
body.st-letter .wrap{max-width:680px}
body.st-letter #home-grid,body.st-feed #home-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:none!important}
body.st-letter #home-grid .hcol,body.st-feed #home-grid .hcol{display:contents}
.mg-cover{position:relative;display:grid;grid-template-columns:1.3fr 1fr;gap:0;min-height:320px;background:var(--card);border:1px solid var(--line);text-decoration:none;color:var(--tx);margin-bottom:16px;overflow:hidden}
.mg-cover img{width:100%;height:100%;object-fit:cover}.mg-cover>div{padding:28px;display:flex;flex-direction:column;justify-content:flex-end}
.mg-cover h2{margin:8px 0;font-size:clamp(24px,3.4vw,38px);line-height:1.15;color:var(--ink)}.mg-cover p{margin:0;color:var(--body);font-size:14px;line-height:1.7}
.mg-k{font:600 10.5px 'IBM Plex Mono',monospace;letter-spacing:.16em;color:var(--pri);text-transform:uppercase}
.mg-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:18px;align-items:start}
.mg-cards a{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:var(--tx);background:var(--card);border:1px solid var(--line);padding:0 0 14px;overflow:hidden}
.mg-cards img{width:100%;aspect-ratio:16/10;object-fit:cover}.mg-cards .mg-k,.mg-cards b{padding:0 14px}.mg-cards a:not(:has(img)){padding-top:14px}
@media(max-width:640px){.mg-cover{grid-template-columns:1fr}.mg-cover img{max-height:240px}}
.cl-list a,.lt-letter{display:block;padding:20px 22px;margin-bottom:12px;background:var(--card);border:1px solid var(--line);text-decoration:none;color:var(--tx)}
.cl-list h3,.lt-letter h3{margin:6px 0;font-size:19px;color:var(--ink)}.cl-list p,.lt-letter p{margin:0;font-size:13.5px;line-height:1.8;color:var(--body)}
.lt-letter{padding:30px 34px;font-family:'Noto Serif KR',serif}.lt-more{display:inline-block;margin-top:12px;font-size:12px;color:var(--pri)}
.fd-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:18px}
.fd-grid a{position:relative;aspect-ratio:1;overflow:hidden;background:var(--card);display:block;text-decoration:none;color:var(--tx)}
.fd-grid img{width:100%;height:100%;object-fit:cover}.fd-t{display:grid;place-items:center;height:100%;padding:10px;text-align:center;font-size:13px}
.fd-cap{position:absolute;inset:auto 0 0;padding:20px 10px 8px;background:linear-gradient(transparent,rgba(0,0,0,.7));color:#fff;opacity:0;transition:opacity .2s;font-size:12px}.fd-cap i{display:block;font-style:normal;opacity:.7;font-size:10px}
.fd-grid a:hover .fd-cap{opacity:1}

/* 사이드바 있는 구조 (트랙리스트 · 라벨 · 미니홈피) */
@media(min-width:861px){
body.st-track #ll-hw,body.st-label #ll-hw{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;align-items:start}
body.st-track.sd-l #ll-hw,body.st-label.sd-l #ll-hw{grid-template-columns:300px minmax(0,1fr)}
body.st-track.sd-3 #ll-hw,body.st-label.sd-3 #ll-hw{grid-template-columns:240px minmax(0,1fr) 240px}
body.st-track.sd-3 #ll-hw #ll-hp,body.st-label.sd-3 #ll-hw #ll-hp{grid-column:2;grid-row:1}
body.st-mini #ll-hw{display:grid;grid-template-columns:250px minmax(0,1fr);gap:0;align-items:stretch}
body.st-mini #ll-hw #ll-hp{order:2}
}
body.st-track #home-grid,body.st-label #home-grid,body.st-mini #home-grid{grid-template-columns:minmax(0,1fr)!important;grid-template-areas:none!important}
body.st-track #home-grid .hcol,body.st-label #home-grid .hcol,body.st-mini #home-grid .hcol{display:contents}
body.st-one #home-grid,body.st-frame #home-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:none!important}
body.st-one #home-grid .hcol,body.st-frame #home-grid .hcol{display:contents}
/* 한 장형 */
.on-page{position:relative;min-height:min(78vh,720px);display:flex;align-items:flex-end;background:var(--card);border:1px solid var(--line);overflow:hidden;margin-bottom:14px}
.on-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.on-page.has-im::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 30%,rgba(0,0,0,.78))}
.on-in{position:relative;z-index:1;padding:clamp(24px,5vw,56px);max-width:760px}
.on-page.has-im .on-in,.on-page.has-im .on-in h2,.on-page.has-im .on-in p{color:#fff}
.on-in h2{margin:10px 0 14px;font-size:clamp(30px,6vw,64px);line-height:1.05;color:var(--ink)}
.on-in p{margin:0;font-size:15px;line-height:1.85;color:var(--body)}
.on-body{font-size:15px;line-height:1.9;color:inherit}.on-body img{max-width:100%}
.on-page:has(.on-body){align-items:flex-start;min-height:0}.on-page:has(.on-body) .on-bg{position:static;height:auto;max-height:60vh}.on-page:has(.on-body){flex-direction:column}.on-page:has(.on-body)::after{display:none}.on-page:has(.on-body) .on-in,.on-page:has(.on-body) h2,.on-page:has(.on-body) p{color:var(--tx)}
.on-go{display:inline-block;margin-top:18px;padding:10px 20px;border:1px solid currentColor;color:inherit;text-decoration:none;font-size:13px;letter-spacing:.1em}
.on-more{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.on-more a{flex:1 1 180px;padding:12px 14px;background:var(--card);border:1px solid var(--line);color:var(--tx);text-decoration:none;font-size:13px}
.on-more i{display:block;font-style:normal;font:500 10px 'IBM Plex Mono',monospace;color:var(--pri);margin-bottom:4px}
/* 트랙리스트형 */
.tk-album{background:var(--card);border:1px solid var(--line);padding:22px;margin-bottom:18px}
.tk-head{display:flex;gap:20px;align-items:flex-end;margin-bottom:20px}
.tk-head img,.tk-noimg{width:min(180px,36vw);aspect-ratio:1;object-fit:cover;flex:none;box-shadow:0 10px 30px rgba(0,0,0,.35)}
.tk-noimg{display:grid;place-items:center;font-size:54px;background:color-mix(in srgb,var(--pri) 30%,var(--card));color:var(--pri)}
.tk-head h2{margin:6px 0;font-size:clamp(24px,4vw,40px);line-height:1.1;color:var(--ink)}.tk-head p{margin:0;font-size:13px;color:var(--body);opacity:.8}
.tk-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.tk-list a{display:flex;align-items:center;gap:14px;padding:11px 8px;color:var(--tx);text-decoration:none;border-bottom:1px solid var(--line)}
.tk-n,.tk-pl{flex:none;width:26px;text-align:right;font:500 12px 'IBM Plex Mono',monospace;opacity:.6}.tk-pl{display:none;color:var(--pri);opacity:1;font-size:11px}
.tk-list a:hover{background:color-mix(in srgb,var(--pri) 10%,transparent)}.tk-list a:hover .tk-n{display:none}.tk-list a:hover .tk-pl{display:block}
.tk-t{flex:1;min-width:0;display:block}.tk-t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:var(--ink)}.tk-t i{display:block;font-style:normal;font-size:11.5px;opacity:.65}
.tk-d{flex:none;font:500 11.5px 'IBM Plex Mono',monospace;opacity:.6}
/* 라벨형 */
.lb-wrap{display:grid;gap:22px;margin-bottom:18px}
.lb-tag{display:inline-flex;gap:8px;align-items:center;padding:7px 16px 6px;border-radius:10px 10px 0 0;background:hsl(calc(var(--li)*47 + 320) 60% 70%);color:#1a1a1a;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:.04em}
.lb-tag em{font-style:normal;font:500 10px 'IBM Plex Mono',monospace;padding:1px 6px;border-radius:99px;background:rgba(0,0,0,.15)}
.lb-box{border:2px solid hsl(calc(var(--li)*47 + 320) 60% 70%);border-radius:0 10px 10px 10px;background:var(--card);padding:6px 14px}
.lb-box a{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed var(--line);color:var(--tx);text-decoration:none;font-size:14px}
.lb-box a:last-child{border-bottom:0}.lb-box b{font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lb-box span{flex:none;font:500 11px 'IBM Plex Mono',monospace;opacity:.6}
/* 미니홈피형 */
body.st-mini[data-view=home] #ll-hw{border:8px solid color-mix(in srgb,var(--pri) 55%,#fff);border-radius:14px;background:color-mix(in srgb,var(--pri) 18%,var(--bg));padding:14px 50px 14px 14px;position:relative;margin-bottom:24px}
body.st-mini[data-view=home] #ll-hw::before{content:"";position:absolute;left:263px;top:22px;bottom:22px;width:14px;background:repeating-linear-gradient(transparent 0 10px,color-mix(in srgb,var(--pri) 45%,#888) 10px 18px);border-radius:6px;z-index:2}
body.st-mini #home-grid{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px;margin-right:10px}
body.st-mini #ll-hp{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:16px 18px 16px 26px;position:relative}
.mn-book{position:relative;min-height:100%}
.mn-top{display:flex;justify-content:space-between;gap:10px;align-items:baseline;padding-bottom:10px;border-bottom:1px solid var(--line);margin-bottom:12px}
.mn-top b{color:var(--pri);font-size:15px}.mn-top span{font:500 10.5px 'IBM Plex Mono',monospace;opacity:.55;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mn-sec{margin-bottom:16px}.mn-sec h4{margin:0 0 8px;font-size:12px;color:var(--pri);border-bottom:1px dotted var(--line);padding-bottom:5px}
.mn-sec ul{list-style:none;margin:0;padding:0}.mn-sec li{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:4px 0}
.mn-sec li a{color:var(--tx);text-decoration:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mn-sec li a:hover{text-decoration:underline}.mn-c{color:var(--pri)}
.mn-sec li i{font-style:normal;font:500 10.5px 'IBM Plex Mono',monospace;opacity:.55;flex:none}
.mn-pics{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.mn-pics img{width:100%;aspect-ratio:1;object-fit:cover;border:1px solid var(--line);display:block}
.mn-tabs{position:absolute;right:-56px;top:0;z-index:3;display:flex;flex-direction:column;gap:3px}
.mn-tabs a{display:block;width:30px;padding:8px 0;writing-mode:vertical-rl;text-align:center;font-size:11px;letter-spacing:.1em;background:color-mix(in srgb,var(--pri) 70%,#fff);color:#fff;text-decoration:none;border-radius:0 6px 6px 0;max-height:90px;overflow:hidden}
.mn-tabs a:first-child{background:var(--pri)}
@media(max-width:860px){body.st-mini[data-view=home] #ll-hw{padding:10px;display:flex;flex-direction:column;gap:12px}body.st-mini[data-view=home] #ll-hw::before{display:none}body.st-mini #home-grid{margin:0}.mn-tabs{position:static;flex-direction:row;flex-wrap:wrap;margin-top:8px}.mn-tabs a{writing-mode:horizontal-tb;width:auto;padding:5px 10px;border-radius:6px}}
/* 프레임형 */
body.st-frame .wrap{border:var(--frw,22px) solid var(--frc,#6b4a2b);padding:clamp(14px,3vw,30px)!important;margin-top:16px;margin-bottom:16px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25),0 14px 40px rgba(0,0,0,.35)}
body.fr-wood{--frc:#6b4a2b}body.fr-wood .wrap{border-image:repeating-linear-gradient(45deg,#5a3b20 0 6px,#7a5530 6px 14px,#6b4a2b 14px 20px) 22}
body.fr-gold{--frc:#b8913a}body.fr-gold .wrap{border-image:linear-gradient(135deg,#8a6a20,#f3d77a 30%,#a57d2a 55%,#f0d27a 80%,#7c5d1b) 22}
body.fr-white{--frc:#f4f1ea;--frw:28px}body.fr-black{--frc:#111;--frw:18px}
body.fr-thin{--frc:var(--pri);--frw:4px}
.fm-wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(190px,40%),1fr));gap:26px 20px;margin-bottom:24px;align-items:start}
.fm-wall a{display:flex;flex-direction:column;align-items:center;gap:10px;color:var(--tx);text-decoration:none}
.fm-pic{display:block;width:100%;padding:12px;background:#f7f3ea;border:10px solid var(--frc,#6b4a2b);box-shadow:0 8px 18px rgba(0,0,0,.35)}
.fm-pic img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}
.fm-tx{display:grid;place-items:center;aspect-ratio:4/5;padding:10px;text-align:center;color:#333;font-family:'Noto Serif KR',serif;font-size:14px}
.fm-wall a:hover .fm-pic{transform:rotate(-1deg) scale(1.02);transition:transform .2s}
.fm-plq{text-align:center;padding:5px 12px;background:linear-gradient(#d9c48c,#b39a5a);color:#2a2112;font-size:12px;border-radius:2px;max-width:100%}
.fm-plq b{display:block;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fm-plq i{font-style:normal;font-size:10px;opacity:.75}
/* 표시줄 */
.topbar.tb-pill a,.topbar.tb-pill span{padding:6px 12px;border-radius:999px;background:color-mix(in srgb,var(--card) 80%,transparent);border:1px solid var(--line)}
.topbar.tb-pill a::before{content:"● ";color:var(--pri)}
.topbar.tb-glass{padding:8px 14px!important;border-radius:999px;margin-left:auto;width:max-content;background:color-mix(in srgb,var(--card) 40%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.topbar.tb-label{gap:0!important}.topbar.tb-label>*{padding:6px 12px;border:1px solid var(--line);margin-left:-1px}.topbar.tb-label>*:first-child{background:var(--pri);color:var(--card)}
.topbar.tb-lt{justify-content:flex-start!important}.topbar.tb-lb,.topbar.tb-rb{position:fixed!important;bottom:10px;z-index:80}.topbar.tb-lb{left:12px}.topbar.tb-rb{right:12px}
.topbar.tb-fold>*:not(:last-child){display:none}.topbar.tb-fold:hover>*{display:inline-block}
.ll-pager{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin:24px 0}
.ll-pager button{min-width:34px;height:34px;padding:0 8px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--tx);font:600 12px 'IBM Plex Mono',monospace;cursor:pointer}
.ll-pager button.on{background:var(--pri);border-color:var(--pri);color:var(--card)}
.ll-pager.pg-pill button{border-radius:999px}.ll-pager.pg-square button{border-radius:0}
.ll-pager.pg-num button{border:0;background:none;min-width:24px}.ll-pager.pg-num button.on{background:none;color:var(--pri);text-decoration:underline;text-underline-offset:5px}
.ll-pager.pg-dot button{min-width:10px;width:10px;height:10px;padding:0;border-radius:50%}
/* 맨 위로 */
.ll-totop{position:fixed;right:18px;bottom:90px;z-index:85;opacity:0;pointer-events:none;transition:opacity .3s;border:1px solid var(--line);background:var(--card);color:var(--tx);cursor:pointer;font:700 13px 'IBM Plex Mono',monospace}
.ll-totop.show{opacity:1;pointer-events:auto}
.ll-totop.tt-circle,.ll-totop.tt-ring{width:42px;height:42px;border-radius:50%;display:grid;place-items:center}
.ll-totop.tt-ring{position:fixed;border:0;background:none}.ll-totop.tt-ring svg{position:absolute;inset:0;width:100%;height:100%}.ll-totop.tt-ring b{color:var(--pri)}
.ll-totop.tt-text{padding:8px 12px;border-radius:999px}
.ll-totop.tt-vertical{writing-mode:vertical-rl;padding:12px 6px;letter-spacing:.3em;border:0;background:none}
.ll-totop.tt-retro{width:40px;height:34px;background:#c0c0c0;color:#000;border:2px solid;border-color:#fff #404040 #404040 #fff;border-radius:0}
`;

/* ───────── 커스텀 CSS 프리셋 (넣어보기) ───────── */
const fall = (name, ch, color, n, dur, size) => `/* ═ 프리셋: ${name} ═ */
body::before{content:"";position:fixed;inset:-10vh 0 0;z-index:1;pointer-events:none;
  background-image:${Array.from({ length: n }, (_, i) => `radial-gradient(${size[i % size.length]}px ${size[i % size.length]}px at ${(i * 37) % 100}% ${(i * 53) % 100}%,${color} 50%,transparent 51%)`).join(',')};
  background-size:100% 100vh;animation:llFall ${dur}s linear infinite;opacity:.85}
@keyframes llFall{from{transform:translateY(-100vh)}to{transform:translateY(0)}}`;
export const CSS_PRESETS = [
  ['snow', '❄ 눈 내리는 밤 — 잔눈과 함박눈이 소복소복', fall('눈 내리는 밤', '', 'rgba(255,255,255,.9)', 26, 14, [2, 3, 4, 2, 5])],
  ['sakura', '🌸 벚꽃 흩날림 — 꽃잎이 빙글빙글', `/* ═ 프리셋: 벚꽃 흩날림 (색은 #ffc0d8 를 바꿔요) ═ */
body::before{content:"❀  ✿    ❀      ✿   ❀     ✿  ❀    ✿      ❀   ✿";position:fixed;left:0;right:0;top:-40px;z-index:1;pointer-events:none;white-space:pre;font-size:18px;color:#ffc0d8;letter-spacing:2.2em;animation:llSak 16s linear infinite;text-shadow:0 0 4px rgba(255,192,216,.6)}
body::after{content:"✿    ❀   ✿      ❀  ✿     ❀   ✿   ❀";position:fixed;left:8vw;right:0;top:-40px;z-index:1;pointer-events:none;white-space:pre;font-size:13px;color:#ffd6e6;letter-spacing:3em;animation:llSak 22s linear -8s infinite}
@keyframes llSak{to{transform:translate(-8vw,110vh) rotate(25deg)}}`],
  ['firefly', '✨ 반딧불이 — 불빛이 제각각 깜빡이며 떠다닙니다', `/* ═ 프리셋: 반딧불이 (색은 #fff3a0 를 바꿔요) ═ */
body::before,body::after{content:"";position:fixed;inset:0;z-index:1;pointer-events:none;
  background:radial-gradient(3px 3px at 12% 70%,#fff3a0,transparent),radial-gradient(2px 2px at 30% 40%,#fff3a0,transparent),radial-gradient(3px 3px at 55% 80%,#fff3a0,transparent),radial-gradient(2px 2px at 72% 30%,#fff3a0,transparent),radial-gradient(3px 3px at 88% 65%,#fff3a0,transparent),radial-gradient(2px 2px at 45% 15%,#fff3a0,transparent);
  filter:drop-shadow(0 0 6px #fff3a0);animation:llFly 9s ease-in-out infinite alternate,llBlink 2.6s ease-in-out infinite}
body::after{animation-delay:-4s,-1.3s;transform:scale(-1,1)}
@keyframes llFly{to{translate:3vw -6vh}}@keyframes llBlink{50%{opacity:.2}}`],
  ['deepsea', '🌊 심해 부유물 — 물속처럼 아주 느리게', `/* ═ 프리셋: 심해 부유물 ═ */
body::before{content:"";position:fixed;inset:0;z-index:1;pointer-events:none;background:radial-gradient(1.5px 1.5px at 20% 30%,rgba(180,230,255,.7),transparent),radial-gradient(1px 1px at 60% 70%,rgba(180,230,255,.6),transparent),radial-gradient(2px 2px at 80% 20%,rgba(180,230,255,.5),transparent),radial-gradient(1px 1px at 40% 85%,rgba(180,230,255,.6),transparent);background-size:300px 300px;animation:llSea 60s linear infinite}
body::after{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(0,30,60,.35))}
@keyframes llSea{to{background-position:60px -300px}}`],
  ['bubbles', '🫧 올라오는 거품 — 몽글몽글 수면으로', `/* ═ 프리셋: 올라오는 거품 ═ */
body::before{content:"";position:fixed;inset:0;z-index:1;pointer-events:none;background:radial-gradient(circle at 10% 100%,transparent 6px,rgba(255,255,255,.5) 7px,transparent 8px),radial-gradient(circle at 35% 100%,transparent 4px,rgba(255,255,255,.45) 5px,transparent 6px),radial-gradient(circle at 62% 100%,transparent 8px,rgba(255,255,255,.4) 9px,transparent 10px),radial-gradient(circle at 85% 100%,transparent 5px,rgba(255,255,255,.5) 6px,transparent 7px);background-size:100% 60vh;animation:llBub 12s linear infinite}
@keyframes llBub{to{background-position:0 -120vh}}`],
  ['particles', '💫 떠다니는 빛 입자 — 테마색 알갱이', fall('떠다니는 빛 입자', '', 'color-mix(in srgb,var(--pri) 80%,#fff)', 18, 30, [2, 3])],
  ['gold', '✦ 금빛 별가루 — 별과 가루가 흩날립니다', fall('금빛 별가루', '', 'rgba(255,214,120,.9)', 22, 20, [1, 2, 3])],
  ['vhs', '📼 VHS 테이프 — 지직거리는 옛날 화면', `/* ═ 프리셋: VHS 테이프 ═ */
body::after{content:"";position:fixed;inset:0;z-index:9998;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 1px,transparent 1px 3px);animation:llVhs .15s steps(2) infinite;mix-blend-mode:screen}
body::before{content:"";position:fixed;left:0;right:0;height:18vh;z-index:9998;pointer-events:none;background:linear-gradient(transparent,rgba(255,255,255,.06),transparent);animation:llRoll 7s linear infinite}
@keyframes llVhs{50%{transform:translateY(1px)}}@keyframes llRoll{from{top:-20vh}to{top:110vh}}`],
  ['film', '🎞 필름 카메라 — 비네트 + 미세 그레인', `/* ═ 프리셋: 필름 카메라 ═ */
body::after{content:"";position:fixed;inset:0;z-index:9998;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.45)),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.12'/%3E%3C/svg%3E");animation:llGrain .4s steps(3) infinite}
@keyframes llGrain{33%{background-position:0 0,20px 10px}66%{background-position:0 0,-15px 25px}}`],
  ['crt', '📺 브라운관 — 둥근 화면 · 주사선', `/* ═ 프리셋: 브라운관 ═ */
body::after{content:"";position:fixed;inset:0;z-index:9998;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.55));box-shadow:inset 0 0 120px rgba(0,0,0,.6);border-radius:24px}`]
];
