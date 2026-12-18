import { PRESET_LIST } from './theme.js?v=1218f';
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
/* ── 글 꾸밈 (글 화면 · 쓰기 화면 같이) ── */
.pv-body .ll-drop::first-letter,.wr-body .ll-drop::first-letter{float:left;font-size:3.4em;line-height:.86;margin:.06em .1em 0 0;font-weight:700;color:var(--pri,var(--ac))}
.pv-body blockquote.q-line,.wr-body blockquote.q-line{border-left:3px solid var(--pri,var(--ac));padding:4px 0 4px 18px;margin:1.4em 0;font-style:italic;opacity:.92}
.pv-body blockquote.q-book,.wr-body blockquote.q-book{margin:1.6em auto;max-width:34em;padding:22px 26px;background:color-mix(in srgb,var(--card,#222) 80%,#f3ead8);color:inherit;border:1px solid var(--line,#555);box-shadow:4px 4px 0 color-mix(in srgb,var(--line,#555) 60%,transparent);font-family:'Noto Serif KR',serif;line-height:2}
.pv-body blockquote.q-mark,.wr-body blockquote.q-mark{margin:1.4em 0;padding:0;border:0}
.pv-body blockquote.q-mark span,.wr-body blockquote.q-mark span{background:linear-gradient(transparent 55%,color-mix(in srgb,var(--pri,var(--ac)) 38%,transparent) 55%);padding:0 2px}
.pv-body blockquote.q-margin,.wr-body blockquote.q-margin{margin:2.2em 12%;padding:0;border:0;text-align:center;font-size:1.08em;opacity:.85;letter-spacing:.02em}
.pv-body .ll-bigq,.wr-body .ll-bigq{position:relative;margin:2em 0;padding:10px 10px 10px 54px;font-size:1.15em;border:0}
.pv-body .ll-bigq::before,.wr-body .ll-bigq::before{content:"“";position:absolute;left:0;top:-14px;font:700 72px/1 Georgia,serif;color:var(--pri,var(--ac));opacity:.7}
.pv-body .ll-letter,.wr-body .ll-letter{margin:1.8em auto;max-width:32em;padding:28px 30px;background:#fbf7ee repeating-linear-gradient(transparent 0 31px,#e7dcc8 31px 32px);color:#4a4033;border-radius:4px;box-shadow:0 6px 20px rgba(0,0,0,.18);font-family:'Gowun Batang','Noto Serif KR',serif;line-height:32px;border:0}
.pv-body hr.hr-thin,.wr-body hr.hr-thin{border:0;border-top:1px solid var(--line,#666);margin:2.4em 0}
.pv-body hr.hr-thick,.wr-body hr.hr-thick{border:0;border-top:3px solid var(--pri,var(--ac));margin:2.4em auto;width:60px}
.pv-body hr.hr-dot,.wr-body hr.hr-dot{border:0;border-top:2px dotted var(--line,#666);margin:2.4em 0}
.pv-body hr.hr-zig,.wr-body hr.hr-zig{border:0;height:8px;margin:2.4em auto;width:120px;background:linear-gradient(135deg,transparent 33%,var(--pri,var(--ac)) 33% 50%,transparent 50% 83%,var(--pri,var(--ac)) 83%) 0 0/10px 8px}
.pv-body hr.hr-deco,.wr-body hr.hr-deco{border:0;margin:2.4em 0;text-align:center;height:auto;overflow:visible}
.pv-body hr.hr-deco::after,.wr-body hr.hr-deco::after{content:"◆  ◆  ◆";font-size:9px;letter-spacing:.6em;color:var(--pri,var(--ac))}
.pv-body table.ll-tbl,.wr-body table.ll-tbl{width:100%;border-collapse:collapse;margin:1.4em 0;font-size:.94em}
.pv-body table.ll-tbl td,.pv-body table.ll-tbl th,.wr-body table.ll-tbl td,.wr-body table.ll-tbl th{border:1px solid var(--line,#666);padding:8px 10px;vertical-align:top;min-width:40px}
.pv-body table.ll-tbl tr:first-child td,.wr-body table.ll-tbl tr:first-child td{font-weight:700;background:color-mix(in srgb,var(--pri,var(--ac)) 12%,transparent)}
.pv-body sup.fn a,.wr-body sup.fn a{color:var(--pri,var(--ac));text-decoration:none;font-weight:700;font-size:.75em;padding:0 1px}
.pv-body ol.ll-fn,.wr-body ol.ll-fn{margin:3em 0 0;padding:14px 0 0 1.4em;border-top:1px solid var(--line,#666);font-size:.86em;opacity:.85}
.pv-body details.ll-fold,.wr-body details.ll-fold{margin:1.2em 0;border:1px solid var(--line,#666);border-radius:8px;padding:10px 14px}
.pv-body details.ll-fold summary,.wr-body details.ll-fold summary{cursor:pointer;font-weight:700;color:var(--pri,var(--ac))}
.pv-body .ll-cap,.wr-body .ll-cap{display:block;text-align:center;font-size:.82em;opacity:.7;margin:-8px 0 18px}
.pv-body .ll-blur{filter:blur(6px);cursor:pointer;transition:filter .3s;border-radius:4px}
.pv-body .ll-blur.open{filter:none}
.wr-body .ll-blur{background:repeating-linear-gradient(45deg,transparent 0 6px,rgba(255,255,255,.12) 6px 8px);outline:1px dashed rgba(255,255,255,.4)}
.pv-body .ll-center,.wr-body .ll-center{text-align:center}
/* 쓰기 화면 둘째 줄 */
.wr-bar2{margin-top:-14px}
.wr-dd{position:relative}
.wr-menu{position:absolute;left:0;top:100%;z-index:30;min-width:200px;padding:6px;background:#1c1c1f;border:1px solid rgba(255,255,255,.18);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;flex-direction:column}
.wr-menu[hidden]{display:none}
.wr-menu button{justify-content:flex-start!important;width:100%;height:36px!important;font:500 13px 'Pretendard Variable',sans-serif!important;color:#eee;border-radius:6px;white-space:nowrap}
.wr-html{width:100%;min-height:46vh;background:#0e0e10;color:#cfe;border:1px solid rgba(255,255,255,.2);border-radius:6px;font:13px/1.6 'IBM Plex Mono',monospace;padding:14px}
.wr-bar button.on{background:rgba(255,255,255,.18)}
/* 자유 배치 */
body.ll-free #home-grid{display:block!important;position:relative;grid-template-areas:none!important}
body.ll-free #home-grid>.hcol{display:contents}
body.ll-free #home-grid [data-ix]{position:absolute!important;margin:0!important;grid-area:auto!important;box-sizing:border-box}
body.ll-free #home-grid .bn-stack{display:contents}
body.ll-free.ll-editing #home-grid{outline:2px dashed rgba(255,255,255,.22);outline-offset:6px;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:20px 20px}
body.ll-free .ed-col{outline:0!important;min-height:0!important;padding:0!important}
body.ll-free .ed-drop-hint{display:none!important}
body.ll-free .ed-tag .ed-grip{cursor:move}
.fx-rs{display:none}
body.ll-free.ll-editing .fx-rs{display:block;position:absolute;right:-9px;bottom:-9px;z-index:8;width:20px;height:20px;border-radius:50%;background:var(--pri,#f7b0cd);border:2px solid #111;cursor:nwse-resize;touch-action:none}
body.ll-free.ll-editing .ed-w.fx-moving{opacity:.85;z-index:50;box-shadow:0 12px 30px rgba(0,0,0,.5)}
#dual-sw[hidden]{display:none!important}
/* 화면별 위젯 */
@media(max-width:760px){.w-vis-pc{display:none!important}}
@media(min-width:761px){.w-vis-m{display:none!important}}
/* ── 꾸미기 창 (러브로그와 같은 짜임) ── */
.ll-modal.ld-wrap{padding:3vh 3vw;align-items:center;justify-content:center;background:rgba(10,10,12,.55);backdrop-filter:blur(3px)}
.ld-wrap>.ll-sheet{width:min(1080px,100%);height:min(860px,94vh);max-height:none;padding:0;border-radius:18px;overflow:hidden;background:#1b1b1e;color:#e9e7e3;box-shadow:0 30px 80px rgba(0,0,0,.55)}
.ld-wrap .ld{display:grid;grid-template-columns:200px 1fr;height:100%;font-family:'Pretendard Variable',sans-serif}
.ld-nav{display:flex;flex-direction:column;gap:2px;padding:26px 18px;border-right:1px solid #2c2c31;background:#18181b;overflow-y:auto}
.ld-logo{display:flex;align-items:baseline;gap:8px;margin:0 0 22px}.ld-logo b{font-size:17px;letter-spacing:-.01em}.ld-logo span{font-size:12px;color:#8d8a85}
.ld-modew{display:flex;flex-direction:column;gap:6px;margin:0 0 18px;font-size:11px;color:#8d8a85}
.ld-modew select{padding:10px 12px;border:1px solid #34343a;border-radius:10px;background:#222226;color:#e9e7e3;font:600 13px 'Pretendard Variable',sans-serif}
.ld-g{margin:16px 0 6px;font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.22em;color:#77746f}
.ld-nav [data-page]{position:relative;text-align:left;padding:8px 6px;border:0;background:none;color:#cfccc6;font:500 14px 'Pretendard Variable',sans-serif;cursor:pointer;border-radius:8px}
.ld-nav [data-page]:hover{background:#232327}
.ld-nav [data-page].on{color:#fff;font-weight:700}
.ld-nav [data-page].on::after{content:"";position:absolute;right:-19px;top:8px;bottom:8px;width:2px;background:#b9a6ff}
.ld-nav [data-page].dim{opacity:.3}
.ld-url{margin:auto 0 0;padding-top:16px;font-size:11px;color:#6f6c67;word-break:break-all}
.ld-main{display:flex;flex-direction:column;min-width:0;min-height:0}
.ld-top{display:flex;align-items:center;gap:10px;padding:14px 22px 0 34px;justify-content:flex-end}
.ld-top input{width:min(300px,40%);padding:8px 4px;border:0;border-bottom:1px solid #3a3a40;background:transparent;color:#e9e7e3;font:13px 'Pretendard Variable',sans-serif;outline:0}
.ld-onhome{padding:9px 14px;border:1px solid #3a3a40;border-radius:999px;background:#232327;color:#e9e7e3;font:600 12px 'Pretendard Variable',sans-serif;cursor:pointer}
.ld-x{width:34px;height:34px;border:0;background:none;color:#aaa;font-size:18px;cursor:pointer}
.ld-scroll{flex:1;overflow-y:auto;padding:10px 34px 30px}
.ld-wrap .ld #dc-body{padding:0;max-height:none;overflow:visible}
.ld-h{margin:6px 0 18px;font:700 26px/1.2 'Pretendard Variable',sans-serif;letter-spacing:-.02em;color:#fff}
.ld-sub,.ld-sub2{display:flex;gap:18px;border-bottom:1px solid #2c2c31;margin:0 0 20px}
.ld-sub[hidden]{display:none}
.ld-sub,.ld-sub2{overflow-x:auto;scrollbar-width:none}.ld-sub::-webkit-scrollbar{display:none}.ld-sub button,.ld-sub2 button{flex:none;white-space:nowrap}
.ld-sub button,.ld-sub2 button{padding:0 0 10px;border:0;border-bottom:2px solid transparent;background:none;color:#8d8a85;font:600 13px 'Pretendard Variable',sans-serif;cursor:pointer}
.ld-sub button.on,.ld-sub2 button.on{color:#fff;border-bottom-color:#b9a6ff}
.ld-foot{display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:12px 22px;border-top:1px solid #2c2c31;background:#18181b}
.ld-dirty{font-size:12px;color:#b9a6ff}
.ld-save{padding:10px 20px;border:1px solid #4a4a52;border-radius:999px;background:#232327;color:#fff;font:700 13px 'Pretendard Variable',sans-serif;cursor:pointer}
.ld-save:hover{background:#b9a6ff;color:#111}
.ld-sec{display:flex;align-items:center;gap:8px;margin:24px 0 10px;font:700 14px 'Pretendard Variable',sans-serif;color:#fff}
.ld-sec:first-child{margin-top:0}
.ld-sec::after{content:"";flex:1;height:1px;background:#2c2c31}
.ld-sec i{font-style:normal;font-size:11px;padding:2px 8px;border-radius:99px;background:#2a2a2f;color:#aaa}.ld-sec span{font-weight:400;font-size:11px;color:#77746f;order:3}
.ld-addw{width:100%;padding:14px;border:0;border-radius:12px;background:#26262b;color:#fff;font:700 14px 'Pretendard Variable',sans-serif;cursor:pointer}
.ld-addw.on{border-radius:12px 12px 0 0}
.ld-acc{border:1px solid #2c2c31;border-top:0;border-radius:0 0 12px 12px;padding:12px 16px 8px;background:#1f1f23}
.ld-wq{width:100%;box-sizing:border-box;padding:10px 12px;margin:0 0 8px;border:1px solid #34343a;border-radius:10px;background:#18181b;color:#e9e7e3;font:14px 'Pretendard Variable',sans-serif}
.ld-grp{border-bottom:1px solid #2a2a2f}.ld-grp:last-child{border-bottom:0}
.ld-grp summary{padding:12px 2px;cursor:pointer;font:700 13px 'Pretendard Variable',sans-serif;color:#cfc2ff;list-style:none;display:flex;align-items:center;gap:8px}
.ld-grp summary::-webkit-details-marker{display:none}.ld-grp summary::after{content:"▾";margin-left:auto;color:#77746f;font-size:11px}
.ld-grp summary i{font-style:normal;font-size:11px;padding:1px 8px;border-radius:99px;background:#2a2a2f;color:#aaa}
.ld-wit{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;padding:9px 12px;border:0;border-radius:8px;background:none;color:#e9e7e3;cursor:pointer;text-align:left}
.ld-wit:hover{background:#26262b}.ld-wit b{font-size:13.5px;font-weight:600}.ld-wit span{font-size:11.5px;color:#8d8a85;text-align:right}
.ld-wr{display:flex;align-items:center;gap:8px;padding:10px 0;border-bottom:1px solid #26262a}
.ld-wr>b{min-width:92px;font-size:13.5px}
.ld-wr .ld-memo{flex:1;min-width:60px;padding:6px 10px;border:1px solid #2f2f34;border-radius:99px;background:#202024;color:#bdbab4;font:12px 'Pretendard Variable',sans-serif}
.ld-wr select{padding:6px 8px;border:1px solid #34343a;border-radius:8px;background:#232327;color:#e9e7e3;font:12px 'Pretendard Variable',sans-serif}
.ld-wr button{padding:6px 10px;border:0;border-radius:8px;background:none;color:#e9e7e3;font:600 12.5px 'Pretendard Variable',sans-serif;cursor:pointer}
.ld-wr button:hover{background:#2a2a2f}.ld-wr button.ic{padding:6px 7px;color:#9c9993}.ld-wr button:disabled{opacity:.25}
.ld-wr .mut{flex:1;font-size:12px;color:#8d8a85}
.ld-setadd{display:flex;gap:8px;margin-top:10px}.ld-setadd input{flex:1;padding:10px 12px;border:1px solid #34343a;border-radius:10px;background:#202024;color:#e9e7e3;font:14px 'Pretendard Variable',sans-serif}
.ld-setadd button{padding:0 16px;border:1px solid #3a3a40;border-radius:10px;background:#26262b;color:#fff;font:600 13px 'Pretendard Variable',sans-serif;cursor:pointer}
.ld-back{margin:0 0 14px;padding:6px 12px;border:1px solid #3a3a40;border-radius:99px;background:none;color:#cfccc6;cursor:pointer;font:600 12px 'Pretendard Variable',sans-serif}
.ld-stat{display:flex;gap:30px;margin:6px 0 16px}.ld-stat span{display:block;font:10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:#8d8a85}.ld-stat b{font:700 34px 'IBM Plex Mono',monospace;color:#fff}
.ld-bars{display:flex;align-items:flex-end;gap:4px;height:90px;padding:6px;border:1px solid #2c2c31;border-radius:10px}.ld-bars i{flex:1;background:#b9a6ff;border-radius:3px 3px 0 0;min-height:3px}
/* 꾸미기 창 안의 입력칸 — 어두운 바탕에 맞게 */
.ld-wrap .ld .dc-tip{color:#8d8a85}
.ld-wrap .ld .ll-f{color:#bdbab4}
.ld-wrap .ld .ll-f input,.ld-wrap .ld .ll-f select,.ld-wrap .ld .ll-f textarea,.ld-wrap .ld .dc-code,.ld-wrap .ld textarea{background:#202024;border-color:#34343a;color:#e9e7e3}
.ld-wrap .ld .own-btn,.ld-wrap .ld .cm-ic,.ld-wrap .ld .dx-seg button,.ld-wrap .ld .dx-pal button,.ld-wrap .ld .dc-add{background:#232327;color:#e9e7e3;border-color:#3a3a40}
.ld-wrap .ld .dx-seg button.on,.ld-wrap .ld .cm-ic.on{background:#e9e7e3;color:#111;border-color:#e9e7e3}
.ld-wrap .ld .dx-sec{color:#fff;border-top-color:#2c2c31}.ld .dx-chk{color:#cfccc6}
.ld-wrap .ld .dx-img,.ld-wrap .ld .dx-pet,.ld-wrap .ld .dx-box,.ld-wrap .ld .cm-row,.ld-wrap .ld .dc-banner,.ld-wrap .ld .dc-item{background:#202024;border-color:#2f2f34;color:#e9e7e3}
.ld-wrap .ld .cm-row.fixed{background:#1d1d21}.ld .cm-row.sub{background:#1f1f23}
.ld-wrap .ld .cm-row input.cm-n,.ld-wrap .ld .cm-row select,.ld-wrap .ld .cm-more input[type=text],.ld-wrap .ld .dc-item input{background:#18181b;border-color:#34343a;color:#e9e7e3}
.ld-wrap .ld .cm-more,.ld-wrap .ld .cm-tag{color:#8d8a85}
.ld-wrap .ld .dx-img .ctl{color:#8d8a85}
@media(max-width:760px){
  .ll-modal.ld-wrap{padding:0}
  .ld-wrap>.ll-sheet{height:100%;border-radius:0}
  .ld-wrap .ld{grid-template-columns:1fr;grid-template-rows:auto 1fr}
  .ld-nav{flex-direction:row;align-items:center;gap:4px;padding:10px 12px;overflow-x:auto;border-right:0;border-bottom:1px solid #2c2c31}
  .ld-logo,.ld-g,.ld-url{display:none}
  .ld-modew{margin:0;flex:none}.ld-modew select{padding:7px 8px}
  .ld-modew{font-size:0}
  .ld-nav [data-page]{flex:none;white-space:nowrap;font-size:13px;padding:8px 10px}
  .ld-nav [data-page].on{background:#2a2a2f}.ld-nav [data-page].on::after{display:none}
  .ld-top{padding:10px 12px 0}.ld-top input{width:auto;flex:1}.ld-onhome{display:none}
  .ld-scroll{padding:8px 16px 24px}
  .ld-wr{flex-wrap:wrap}.ld-wr>b{min-width:0}
}
.ld-wrap ~ .ll-modal>.ll-sheet{background:#1f1f23;color:#e9e7e3;border:1px solid #2f2f34}
.ld-wrap ~ .ll-modal h2{color:#fff}
.ld-wrap ~ .ll-modal .ll-f{color:#bdbab4}
.ld-wrap ~ .ll-modal .ll-f input,.ld-wrap ~ .ll-modal .ll-f select,.ld-wrap ~ .ll-modal .ll-f textarea{background:#18181b;border-color:#34343a;color:#e9e7e3}
.ld-wrap ~ .ll-modal .own-btn,.ld-wrap ~ .ll-modal .dc-add,.ld-wrap ~ .ll-modal .ll-cancel{background:#232327;color:#e9e7e3;border-color:#3a3a40}
.ld-wrap ~ .ll-modal .wf-row{background:#202024;border-color:#2f2f34}.ld-wrap ~ .ll-modal .wf-row .wf-x,.ld-wrap ~ .ll-modal .wf-row .wf-up{background:#2a2a2f;color:#ddd}
.ld-wrap ~ .ll-modal .dx-sec{color:#fff;border-top-color:#2c2c31}.ld-wrap ~ .ll-modal .dx-chk,.ld-wrap ~ .ll-modal .ll-q{color:#cfccc6}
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
.head.hd-light .shade{background:linear-gradient(180deg,rgba(255,255,255,.05) 30%,rgba(255,255,255,.8))}
.head.hd-light .in .over,.head.hd-light .in h1,.head.hd-light .in .sub{color:var(--hdTc,#222)}
.head.hd-nobg{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.head.hd-ratio .bgimg{background-size:cover}
.head .sub{white-space:pre-line}
/* 입장 화면 모양 · 배치 */
#view-gate.gp-cc{align-items:center;justify-content:center}#view-gate.gp-bc{align-items:flex-end;justify-content:center;padding-bottom:12vh}#view-gate.gp-tc{align-items:flex-start;justify-content:center;padding-top:12vh}
#view-gate.gp-lt{align-items:flex-start;justify-content:flex-start;padding:9vh 8vw}#view-gate.gp-rt{align-items:flex-start;justify-content:flex-end;padding:9vh 8vw}
#view-gate.gp-lb{align-items:flex-end;justify-content:flex-start;padding:9vh 8vw}#view-gate.gp-rb{align-items:flex-end;justify-content:flex-end;padding:9vh 8vw}
#view-gate.gp-lt .enter-box,#view-gate.gp-lb .enter-box{align-items:flex-start;text-align:left}#view-gate.gp-rt .enter-box,#view-gate.gp-rb .enter-box{align-items:flex-end;text-align:right}
#view-gate.gs-keyhole #gate-go{border:0;border-bottom:1px solid var(--gb,#fff);border-radius:0;background:none;padding:10px 4px;min-width:200px;text-align:left}
#view-gate.gs-keyhole #gate-go::after{content:"  →";float:right}
#view-gate.gs-card .enter-box{padding:34px 40px;border:1px solid rgba(255,255,255,.25);border-radius:18px;background:rgba(20,20,24,.45);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
#view-gate.gs-term .enter-box,#view-gate.gs-termbare .enter-box{font-family:'IBM Plex Mono',monospace;align-items:flex-start;text-align:left}
#view-gate.gs-term .enter-box{min-width:min(460px,86vw);padding:44px 24px 22px;background:#0b0d0b;border:1px solid #2e3a2e;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#view-gate.gs-term .enter-box::before{content:"● ● ●";position:absolute;left:14px;top:12px;font-size:10px;letter-spacing:4px;color:#5a6a5a}
#view-gate.gs-term #enter-text,#view-gate.gs-termbare #enter-text{font:500 16px/1.6 'IBM Plex Mono',monospace}
#view-gate.gs-term #enter-text::before,#view-gate.gs-termbare #enter-text::before{content:"> ";color:var(--gb,#7f7)}
#view-gate.gs-term #gate-go,#view-gate.gs-termbare #gate-go{border-radius:0;background:none;border:0;padding:4px 0;font-family:'IBM Plex Mono',monospace;letter-spacing:.1em}
#view-gate.gs-term #gate-go::before,#view-gate.gs-termbare #gate-go::before{content:"[ "}#view-gate.gs-term #gate-go::after,#view-gate.gs-termbare #gate-go::after{content:" ]_";animation:gtBlink 1s steps(1) infinite}
@keyframes gtBlink{50%{opacity:.3}}
#view-gate.gs-ticket .enter-box{padding:30px 46px;background:#f6efe2;color:#2a2520!important;border-radius:6px;box-shadow:0 18px 50px rgba(0,0,0,.45);-webkit-mask:radial-gradient(circle 12px at 0 50%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 12px at 100% 50%,transparent 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 12px at 0 50%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 12px at 100% 50%,transparent 98%,#000) right/51% 100% no-repeat}
#view-gate.gs-ticket .enter-box *{color:#2a2520!important}
#view-gate.gs-ticket #gate-go{border:1px dashed #2a2520;background:none;border-radius:4px}
#view-gate.gs-ticket #gate-name::before{content:"ADMIT ONE · ";opacity:.6}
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
.dx-pal{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 6px}
.dx-pal button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 4px;border:1px solid #e1ddd6;border-radius:12px;background:#fff;cursor:pointer;font:600 11px 'Pretendard Variable',sans-serif;color:#555}
.dx-pal i{width:100%;height:34px;border-radius:8px;background:linear-gradient(135deg,var(--a) 0 45%,var(--b) 45% 72%,var(--c) 72%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.dx-cols{display:grid;grid-template-columns:repeat(2,1fr);gap:0 12px}
.dx-in{display:block;width:100%;box-sizing:border-box;padding:10px 12px;margin:0 0 12px;border:1px solid #d8d4cf;border-radius:8px;font:16px 'Pretendard Variable',sans-serif;background:#fff;color:#222}
.ld-wrap .ld .dx-in{background:#202024;border-color:#34343a;color:#e9e7e3}
.dx-fav{display:flex;align-items:center;gap:10px;margin:0 0 12px}.dx-fav img{width:32px;height:32px;border-radius:6px;border:1px solid #ddd;object-fit:cover}
`;
function ensureCss(){
  if ($('#ll-extras-css')) return;
  const s = document.createElement('style'); s.id = 'll-extras-css'; s.textContent = CSS;
  document.head.prepend(s);   // 맨 앞에 넣어서, 주인이 쓴 CSS가 이기게 해요
}

/* ───────── 헤더 꾸밈 (renderHead 다음에 불러요) ───────── */
export function applyHead(M, D, handle){
  ensureCss();
  const hd = $('#ll-head'); if (!hd) return;
  const H = M.head || {};
  ['ht-lb', 'ht-cb', 'ht-cc', 'ht-lt', 'ht-ct', 'ht-rb', 'no-text', 'no-shade', 'hd-full', 'hd-contain', 'hd-round', 'hd-light', 'hd-nobg', 'hd-ratio'].forEach(c => hd.classList.remove(c));
  // 이름 · 라벨 (새 꾸미기 창에서 정한 홈만)
  if ('overShape' in H){
    const ov = $('#pg-over'); if (ov) ov.textContent = ((H.overShape || '') + ' ' + (H.over || '@' + String(handle || '').toUpperCase())).trim();
  }
  const nm = $('#pg-name'); if (nm && !H.name && D && D.name && ('overShape' in H)) nm.textContent = D.name;
  if (H.grad === 'light') hd.classList.add('hd-light');
  if (H.grad === 'none') hd.classList.add('no-shade');
  if (H.noBg) hd.classList.add('hd-nobg');
  if (H.fit === 'ratio' && (H.imgs || [])[0]){
    hd.classList.add('hd-ratio');
    const im = new Image(); im.onload = () => { const h = Math.round(hd.clientWidth * im.naturalHeight / im.naturalWidth); hd.style.setProperty('--headH', h + 'px'); hd.style.minHeight = h + 'px'; }; im.src = H.imgs[0].img;
  } else hd.style.minHeight = '';
  hd.classList.add('ht-' + (H.pos || 'lb'));
  if (H.hideText) hd.classList.add('no-text');
  if (H.shade === false) hd.classList.add('no-shade');
  if (H.full) hd.classList.add('hd-full');
  if (H.fit === 'contain') hd.classList.add('hd-contain');
  if (H.round) hd.classList.add('hd-round');
  if (H.tc) hd.style.setProperty('--hdTc', H.tc); else hd.style.removeProperty('--hdTc');
  if (H.fs) hd.style.setProperty('--hdFs', H.fs + 'px'); else hd.style.removeProperty('--hdFs');
}

/* ───────── 듀얼 테마: 처음 보일 테마 · 버튼 자리 ───────── */
export function pickMode(D){
  if (!D.modes.b || D.dualOff) return D.modes[D.def] ? D.def : 'a';
  const T = D.timeMode;
  if (T && T.on){ const h = new Date().getHours(), day = h >= +T.day && h < +T.night; const dm = T.dayM === 'b' ? 'b' : 'a'; return day ? dm : (dm === 'a' ? 'b' : 'a'); }
  return null;   // 나머지는 원래 방식(저장된 선택 · 랜덤 · 기본)
}
export function placeSwitch(D){
  const sw = $('#dual-sw'); if (!sw) return;
  if (D.dualOff){ sw.hidden = true; return; }
  sw.style.left = D.swPos === 'l' ? '16px' : ''; sw.style.right = D.swPos === 'l' ? 'auto' : '';
  sw.style.bottom = D.swY != null ? D.swY + '%' : '';
}

/* ───────── 파비콘 ───────── */
export function applyFavicon(D, M){
  let ap = $('link[rel="apple-touch-icon"]');
  const apSrc = D.appIcon === 'img' ? D.appIconImg : D.appIcon === 'logo' ? '' : ((M && M.enterImg) || (M && M.head && (M.head.imgs || [])[0] && M.head.imgs[0].img) || '');
  if (apSrc){ if (!ap){ ap = document.createElement('link'); ap.rel = 'apple-touch-icon'; document.head.appendChild(ap); } ap.href = apSrc; } else if (ap) ap.remove();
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

/* ───────── 테마 · 글씨 · 색 · 배경 ───────── */
export const PALETTES = [
  ['dark', '밤', { bg: '#0b0b0e', card: '#15151a', line: 'rgba(255,255,255,.14)', tx: '#eeeef2', body: '#cfcfd6', muted: '#8d8d98', pri: '#b9a6ff', ink: '#ffffff' }],
  ['atlas', '초록 트랙', { bg: '#050806', card: '#09130f', line: 'rgba(47,174,120,.45)', tx: '#eef5f0', body: '#d8e2dc', muted: '#9fb5a9', pri: '#2fae78', ink: '#eef5f0' }],
  ['racing', '레드 레이싱', { bg: '#0a0606', card: '#160c0c', line: 'rgba(230,40,50,.45)', tx: '#f6eeee', body: '#e0d4d4', muted: '#a68f8f', pri: '#e5303c', ink: '#ffffff' }],
  ['cyber', '사이버', { bg: '#05070d', card: '#0b1220', line: 'rgba(90,220,255,.35)', tx: '#e6f7ff', body: '#bfe3f0', muted: '#6f9bb0', pri: '#4fe3ff', ink: '#f1fbff' }],
  ['lavender', '라벤더', { bg: '#ece7f3', card: '#f7f4fb', line: '#d6cce6', tx: '#463f55', body: '#5d566e', muted: '#9a91aa', pri: '#8a7aa8', ink: '#3c3549' }],
  ['paper', '크림 종이', { bg: '#f4efe6', card: '#fbf8f2', line: '#ded5c6', tx: '#3b352d', body: '#514a40', muted: '#9a907f', pri: '#b0794f', ink: '#2e2923' }],
  ['pink', '베이비 핑크', { bg: '#ffe9f2', card: '#fff6fa', line: '#f7bfd6', tx: '#6a3550', body: '#7b4a62', muted: '#c08aa5', pri: '#ff6fa8', ink: '#5a2843' }],
  ['mono', '흰 종이', { bg: '#ffffff', card: '#f6f6f6', line: '#e3e3e3', tx: '#1b1b1b', body: '#333333', muted: '#8a8a8a', pri: '#111111', ink: '#000000' }]
];
const CVARS = [['pri', '포인트'], ['bg', '바탕'], ['card', '카드 · 칸'], ['line', '선'], ['tx', '글자'], ['body', '본문 글자'], ['muted', '흐린 글자'], ['ink', '제목 글자']];
// [보일 이름, CSS 글꼴, 구글 폰트 이름(없으면 이미 있음)]
export const FONTS = [
  ['기본 (그대로)', '', ''],
  ['프리텐다드 · 고딕', "'Pretendard Variable',Pretendard,sans-serif", ''],
  ['본고딕', "'Noto Sans KR',sans-serif", ''],
  ['본명조', "'Noto Serif KR',serif", ''],
  ['나눔명조', "'Nanum Myeongjo',serif", 'Nanum+Myeongjo:wght@400;700'],
  ['고운바탕', "'Gowun Batang',serif", 'Gowun+Batang:wght@400;700'],
  ['고운돋움', "'Gowun Dodum',sans-serif", 'Gowun+Dodum'],
  ['함렛', "'Hahmlet',serif", 'Hahmlet:wght@300;500;700'],
  ['송명', "'Song Myung',serif", 'Song+Myung'],
  ['도현', "'Do Hyeon',sans-serif", 'Do+Hyeon'],
  ['주아', "'Jua',sans-serif", 'Jua'],
  ['검은고딕', "'Black Han Sans',sans-serif", 'Black+Han+Sans'],
  ['나눔손글씨 펜', "'Nanum Pen Script',cursive", 'Nanum+Pen+Script'],
  ['개구', "'Gaegu',cursive", 'Gaegu:wght@400;700'],
  ['동글', "'Dongle',sans-serif", 'Dongle:wght@400;700'],
  ['IBM 타자기', "'IBM Plex Mono',monospace", ''],
  ['테크 모노', "'Share Tech Mono',monospace", ''],
  ['VT323 (옛 모니터)', "'VT323',monospace", 'VT323'],
  ['갈무리 픽셀 (영문)', "'Press Start 2P',monospace", 'Press+Start+2P'],
  ['Cormorant (우아한 영문)', "'Cormorant Garamond',serif", 'Cormorant+Garamond:ital,wght@0,400;0,600;1,400'],
  ['Playfair (잡지 영문)', "'Playfair Display',serif", 'Playfair+Display:ital,wght@0,400;0,700;1,400'],
  ['Orbitron (레이싱 영문)', "'Orbitron',sans-serif", 'Orbitron:wght@500;700'],
  ['Space Grotesk (영문)', "'Space Grotesk',sans-serif", 'Space+Grotesk:wght@400;600'],
  ['Black Ops (스텐실 영문)', "'Black Ops One',sans-serif", 'Black+Ops+One']
];
function loadFont(css){
  const f = FONTS.find(x => x[1] === css); if (!f || !f[2]) return;
  const id = 'llf-' + f[2].split(':')[0];
  if (document.getElementById(id)) return;
  const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f[2] + '&display=swap';
  document.head.appendChild(l);
}
const PATS = {
  dots: 'radial-gradient(color-mix(in srgb,var(--line) 90%,transparent) 1px,transparent 1.6px) 0 0/18px 18px',
  grid: 'linear-gradient(var(--line) 1px,transparent 1px) 0 0/32px 32px,linear-gradient(90deg,var(--line) 1px,transparent 1px) 0 0/32px 32px',
  lines: 'repeating-linear-gradient(0deg,transparent 0 27px,var(--line) 27px 28px)',
  diag: 'repeating-linear-gradient(45deg,transparent 0 10px,color-mix(in srgb,var(--line) 60%,transparent) 10px 11px)',
  check: 'conic-gradient(color-mix(in srgb,var(--line) 50%,transparent) 25%,transparent 0 50%,color-mix(in srgb,var(--line) 50%,transparent) 0 75%,transparent 0) 0 0/28px 28px',
  noise: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence baseFrequency=%27.85%27 numOctaves=%272%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27 opacity=%27.09%27/%3E%3C/svg%3E")'
};
export function applyLook(M){
  ensureCss();
  const L = M.look || {}, C = L.c || {}, bs = document.body.style;
  CVARS.forEach(([k]) => { if (C[k]) bs.setProperty('--' + k, C[k]); else if (k !== 'pri' && k !== 'bg') bs.removeProperty('--' + k); });
  if (C.pri) bs.setProperty('--pri', C.pri);
  if (C.bg) bs.setProperty('--bg', C.bg);
  const r = [];
  const P = 'body.ll-look ';
  if (L.font){ loadFont(L.font); r.push('body.ll-look{font-family:' + L.font + '}', P + '.pv-body,' + P + '.pc-ex,' + P + '.post-card,' + P + '.side{font-family:' + L.font + '}'); }
  if (L.tfont){ loadFont(L.tfont); r.push(P + '.head h1,' + P + '.pv-title,' + P + '.pc-title,' + P + '#board .bd-head h2,' + P + '.sec-head h2,' + P + '#gate-name,' + P + '#enter-text{font-family:' + L.tfont + '}'); }
  if (L.mfont){ loadFont(L.mfont); r.push(P + '#catbar a{font-family:' + L.mfont + '}'); }
  if (L.fs) r.push(P + '.pv-body{font-size:' + L.fs + 'px}');
  if (L.lh) r.push(P + '.pv-body{line-height:' + L.lh + '}');
  if (L.w) r.push(P + '.wrap{max-width:' + L.w + 'px}');
  if (L.rad != null && L.rad !== '') r.push(P + '.post-card,' + P + '#view-post .side,' + P + '.head{border-radius:' + L.rad + 'px}');
  if (L.noLine) r.push(P + '.post-card,' + P + '#view-post .side,' + P + '.head{border-color:transparent}');
  if (L.mAlign) r.push(P + '#catbar{display:flex;flex-wrap:wrap;justify-content:' + L.mAlign + '}');
  if (L.mHide) r.push(P + '#catbar{display:none!important}');
  if (L.sel) r.push(P + '::selection{background:var(--pri);color:var(--bg)}');
  let st = document.getElementById('ll-look-css');
  if (!st){ st = document.createElement('style'); st.id = 'll-look-css'; const u = document.getElementById('user-css'); u ? u.before(st) : document.head.appendChild(st); }
  st.textContent = r.join('\n');
  document.body.classList.toggle('ll-look', r.length > 0);
  // 배경 무늬 · 덮개 색
  let pat = document.getElementById('ll-pat');
  if (!pat){ pat = document.createElement('div'); pat.id = 'll-pat'; pat.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none'; document.body.prepend(pat); }
  pat.style.background = PATS[M.bgPat] || ''; pat.style.opacity = M.bgPat ? (M.bgPatOp ?? 100) / 100 : 0;
  const bp = document.getElementById('bgphoto');
  if (bp){
    bp.style.backgroundAttachment = ''; bp.style.position = M.bgScroll ? 'absolute' : '';
    bp.style.backgroundSize = M.bgFit === 'contain' ? 'contain' : M.bgFit === 'tile' ? 'auto' : '';
    bp.style.backgroundRepeat = M.bgFit === 'tile' ? 'repeat' : M.bgFit === 'contain' ? 'no-repeat' : '';
    bp.style.backgroundPosition = M.bgPos ? M.bgPos : '';
    let dim = document.getElementById('ll-dim-css');
    if (!dim){ dim = document.createElement('style'); dim.id = 'll-dim-css'; document.head.appendChild(dim); }
    dim.textContent = M.dimC ? '#bgphoto::after{background:color-mix(in srgb,' + M.dimC + ' calc(var(--dim,.34)*100%),transparent)!important}' : '';
    if (M.bgScroll) document.body.style.position = 'relative';
  }
}

/* ───────── 꾸미기 창: 헤더 · 입장 · 스티커·펫 ───────── */
export const TABS = [['struct', '구조·헤더'], ['font', '글씨'], ['color', '색'], ['list', '글·목록'], ['shape', '모양·화면'], ['fx', '효과·커서'], ['reset', '초기화'], ['name', '이름'], ['icon', '아이콘'], ['lock', '공개'], ['head', '헤더'], ['gate', '입장 화면'], ['look', '테마·글씨'], ['bg', '배경'], ['dual', '듀얼 테마'], ['stk', '스티커·펫']];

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
    appIcon: D.appIcon || '', appIconImg: D.appIconImg || '', private: !!D.private,
    name: D.name || '', modeName: M.name || 'A', cats: (D.cats || []).slice(), curMode: Object.keys(D.modes).find(k => D.modes[k] === M) || 'a',
    dual: {
      on: !!D.modes.b && !D.dualOff, def: D.rndMode ? 'rnd' : D.timeMode?.on ? 'time' : (D.def || 'a'),
      tm: { day: 7, night: 19, dayM: 'a', ...(D.timeMode || {}) }, swPos: D.swPos || 'r', swY: D.swY ?? 24,
      meta: Object.fromEntries(['a', 'b'].map(k => [k, { name: D.modes[k]?.name || k.toUpperCase(), btn: D.modes[k]?.btn || '', col: D.modes[k]?.col || '' }])),
      copy: ''
    },
    look: JSON.parse(JSON.stringify(M.look || {})), bgImg: M.bgImg || '', bgDim: M.bgDim ?? 34, bgHtml: M.bgHtml || '', bgPat: M.bgPat || '', bgPatOp: M.bgPatOp ?? 100,
    dimC: M.dimC || '', bgFit: M.bgFit || 'cover', bgPos: M.bgPos || '', bgScroll: !!M.bgScroll, catShape: M.theme ? (M.catShape || 'pill') : '', theme: M.theme || ''
  };
}

const sel = (k, v, label, opts) => '<label class="ll-f">' + label + '<select data-x="' + k + '">' + opts.map(([a, n]) => '<option value="' + esc(a) + '"' + (String(v ?? '') === String(a) ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>';
const tip = t => '<p class="dc-tip" style="margin:-6px 0 12px">' + t + '</p>';
const chk = (k, on, label) => '<label class="dx-chk"><input type="checkbox" data-x="' + k + '"' + (on ? ' checked' : '') + '>' + label + '</label>';
const seg = (k, cur, list) => '<div class="dx-seg" data-xs="' + k + '">' + list.map(([v, n]) => '<button type="button" data-v="' + v + '"' + (String(cur) === String(v) ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div>';
const txt = (k, v, label, ph = '') => '<label class="ll-f">' + label + '<input data-x="' + k + '" value="' + esc(v) + '" placeholder="' + esc(ph) + '"></label>';
const num = (k, v, label, min, max, step = 1) => '<label class="ll-f">' + label + ' <b data-xv="' + k + '">' + v + '</b><input type="range" data-x="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
const col = (k, v, label) => '<label class="ll-f">' + label + '<span style="display:flex;gap:8px;align-items:center"><input type="color" data-x="' + k + '" value="' + esc(v || '#ffffff') + '" style="width:48px;height:36px;padding:2px">' +
  '<button type="button" class="own-btn" data-xclear="' + k + '" style="min-height:34px">' + (v ? '기본으로' : '기본') + '</button></span></label>';

export function section(tab, X){
  const H = X.head;
  const L = X.look || {};
  const fsel2 = (k, v, label, def) => '<label class="ll-f">' + label + '<select data-x="look.' + k + '">' + FONTS.map(([n, css]) => '<option value="' + esc(css) + '"' + ((v || '') === css ? ' selected' : '') + '>' + esc(css ? n : def) + '</option>').join('') +
    (L.myFont && L.myFont.url ? '<option value="\'LLMyFont\',sans-serif"' + (v === "'LLMyFont',sans-serif" ? ' selected' : '') + '>내 글꼴 — ' + esc(L.myFont.name || '올린 글꼴') + '</option>' : '') + '</select></label>';
  const POS9 = [['', '기본 (테마대로)'], ['lb', '왼쪽 아래'], ['lt', '왼쪽 위'], ['ct', '가운데 위'], ['rt', '오른쪽 위'], ['lc', '왼쪽 중앙'], ['cc', '정중앙'], ['rc', '오른쪽 중앙'], ['cb', '가운데 아래'], ['rb', '오른쪽 아래']];
  if (tab === 'struct'){
    return '<div class="dx-sec">프리셋</div>' + sel('look.preset', L.preset || '', '프리셋', PRESET_LIST) +
      (L.preset === 'news' ? chk('look.newsPhoto', L.newsPhoto, '마스트헤드 아래 헤더 사진 보이기 — 옛 신문은 기본으로 제호만 씁니다') : '') +
      '<div class="dx-sec">구조</div>' + sel('look.struct', L.struct || '', '홈 구조', [['', '갠홈형 (위젯 그리드 — 지금 구조)'], ['mag', '매거진형 (넓은 표지 칸 · 기본 2열)'], ['classic', '클래식 블로그형 (글 목록이 메인)'], ['letter', '레터형 (좁은 한 칼럼 · 글이 편지처럼 · 위젯은 아래로)'], ['feed', '피드형 (사진 격자 · 위젯은 아래로)'], ['one', '한 장형 (글 하나를 화면 가득 · 위젯은 아래로)'], ['track', '트랙리스트형 (앨범 곡 목록처럼)'], ['label', '라벨형 (카테고리별 색 라벨로 묶기)'], ['mini', '미니홈피형 (싸이월드 다이어리 느낌)'], ['frame', '프레임형 (액자 벽 · 페이지 전체 테두리)']]) +
      (L.struct ? '<div class="dx-row">' + num('look.homeN', L.homeN || 6, '홈에 보일 글', 1, 30) + sel('look.homeSrc', L.homeSrc || '', '어떤 글', [['', '최신 글'], ['feat', '대표글 ★'], ['cat', '한 카테고리의 최신 글']]) + '</div>' +
        (L.homeSrc === 'cat' ? sel('look.homeCat', L.homeCat || '', '카테고리', (X.cats || []).map(c => [c, c])) : '') : '') +
      (L.struct === 'mag' ? sel('look.magCards', L.magCards || '', '가로 카드', [['', '2편'], ['4', '4편'], ['none', '없음']]) + chk('look.magEx', L.magEx !== false, '본문 미리보기 보이기') : '') +
      (L.struct === 'one' ? chk('look.oneFull', L.oneFull, '글 전체를 홈에 펼치기') + chk('look.oneMore', L.oneMore !== false, '아래에 다른 글 제목 보이기') : '') +
      (L.struct === 'track' ? chk('look.trkCover', L.trkCover !== false, '앨범 표지 보이기') + '<div class="dx-row">' + txt('look.trkKind', L.trkKind || '', '표지 위 작은 글씨', 'ALBUM') + txt('look.trkTitle', L.trkTitle || '', '앨범 제목', '비우면 홈 이름') + '</div>' : '') +
      (L.struct === 'mini' ? '<div class="dx-row">' + txt('look.miniTitle', L.miniTitle || '', '다이어리 제목', '비우면 홈 이름') + txt('look.miniUrl', L.miniUrl || '', '주소줄 글씨', '비우면 내 주소') + '</div>' + chk('look.miniTabs', L.miniTabs !== false, '오른쪽 탭 메뉴 보이기') : '') +
      (L.struct === 'frame' ? sel('look.frameSt', L.frameSt || '', '액자 테두리', [['', '나무'], ['gold', '금박'], ['white', '흰 매트'], ['black', '검정'], ['thin', '포인트색 얇은 선']]) : '') +
      (['letter', 'feed', 'one', 'frame'].includes(L.struct) ? sel('look.belowCols', L.belowCols || '', '아래 위젯 한 줄에', [['', '1개'], ['2', '2개'], ['3', '3개'], ['4', '4개']]) : '') +
      (['mag', 'classic', 'track', 'label'].includes(L.struct) ? sel('look.side', L.side || '', '사이드바', [['', '2열 — 위젯 오른쪽'], ['l', '2열 — 위젯 왼쪽'], ['3', '3열 — 양쪽 위젯']]) + chk('look.sideStick', L.sideStick, '사이드 위젯 따라오기') : '') +
      '<div class="dx-sec">표시줄 (오른쪽 위 LOVE LAP · @핸들)</div>' + sel('look.topbar', L.topbar || '', '모양', [['', '글자만 (기본)'], ['pill', '알약 — 둥근 칸 · 테마색 점'], ['glass', '유리 — 반투명 블러'], ['label', '라벨지 — 칸칸이 · 첫 칸 테마색']]) +
      sel('look.topPos', L.topPos || '', '자리', [['', '오른쪽 위 (기본)'], ['lt', '왼쪽 위'], ['lb', '왼쪽 아래'], ['rb', '오른쪽 아래']]) + chk('look.topFold', L.topFold, '접어두기 (마우스를 올리면 펼쳐져요)') +
      '<div class="dx-sec">헤더</div>' + sel('look.hdMode', L.hdMode || '', '헤더', [['', '가로 (상단 와이드)'], ['vert', '세로 (사이드 프로필형)'], ['colL', '세로 칼럼 — 왼쪽 (사진이 옆에 세로로 · 스크롤 따라옴)'], ['colR', '세로 칼럼 — 오른쪽'], ['none', '헤더 없음']]) +
      sel('look.hdLay', L.hdLay || '', '헤더 배치', [['', '기본 (좌하단 제목)'], ['center', '센터'], ['card', '명함 (겹친 카드)'], ['split', '스플릿 (정보 | 사진)'], ['minimal', '미니멀 (사진 숨기고 글자만)'], ['mag', '매거진 (큰 제목)']]) +
      '<div class="dx-row">' + sel('look.hdBorder', L.hdBorder || '', '헤더 테두리', [['', '보임 (기본)'], ['none', '없음']]) + sel('look.hdDeco', L.hdDeco || '', '헤더 장식', [['', '기본'], ['none', '없음'], ['band', '상단 띠 + 라벨'], ['double', '이중선'], ['film', '필름'], ['stamp', '스탬프 (점선)'], ['scan', '스캔라인']]) + '</div>' +
      (L.hdDeco === 'band' || L.hdDeco === 'scan' ? txt('look.hdBand', L.hdBand, '띠 · 스캔 라벨', '예: ● REC  CH.900') : '') +
      '<div class="dx-sec">헤더 효과</div><div class="dx-row">' + sel('look.hdTrans', L.hdTrans || '', '여러 장 전환', [['', '크로스페이드 (기본)'], ['none', '없음 (바로)'], ['slide', '슬라이드'], ['kb', '켄 번즈 (천천히 확대)'], ['blur', '블러'], ['black', '암전'], ['wipe', '와이프']]) +
      sel('look.hdSec', L.hdSec || '', '간격', [['', '기본'], ['3', '3초'], ['5', '5초'], ['8', '8초'], ['12', '12초']]) + '</div>' +
      '<div class="dx-row">' + sel('look.hdLayer', L.hdLayer || '', '레이어', [['', '없음'], ['fog', '안개 (옆으로 흐름)'], ['glow', '아래 빛 (숨쉬듯)']]) +
      sel('look.hdName', L.hdName || '', '이름 글자', [['', '없음'], ['type', '타자기'], ['wave', '물결'], ['neon', '네온 깜빡'], ['holo', '홀로그램'], ['glitch', '글리치'], ['shimmer', '아른거림']]) + '</div>' +
      '<div class="dx-sec">헤더에 보일 것</div>' + chk('look.hdShowName', L.hdShowName !== false, '홈 이름') + chk('look.hdShowOver', L.hdShowOver !== false, '계정 줄 (라벨)') + chk('look.hdShowSub', L.hdShowSub !== false, '부제') +
      '<div class="dx-sec">헤더 글자 크기 (px · 비우면 기본)</div><div class="dx-row">' + num('look.hdFsName', L.hdFsName || 29, '이름', 14, 120) + num('look.hdFsOver', L.hdFsOver || 9, '계정 줄', 7, 30) + num('look.hdFsSub', L.hdFsSub || 12, '부제', 8, 40) + '</div>' +
      '<div class="dx-sec">헤더 글씨색</div><div class="dx-row">' + col('look.hdCOver', L.hdCOver, '계정 줄') + col('look.hdCSub', L.hdCSub, '부제') + col('look.hdCDday', L.hdCDday, '디데이') + '</div>' +
      '<div class="dx-sec">헤더 위치</div>' + sel('look.hdPos', L.hdPos || '', '이름 블록', POS9);
  }
  if (tab === 'font'){
    const PACKS = [["'Noto Serif KR',serif", "'Pretendard Variable',Pretendard,sans-serif", '단정한 소설명조 + 고딕'], ["'Nanum Myeongjo',serif", "'Nanum Myeongjo',serif", '고전 문학명조 + 명조'], ["'Black Han Sans',sans-serif", "'Pretendard Variable',Pretendard,sans-serif", '잡지고딕 + 고딕'], ["'IBM Plex Mono',monospace", "'Noto Serif KR',serif", '타자기모노 + 명조']];
    return '<div class="dx-sec">글꼴 묶음</div><div class="dx-seg">' + PACKS.map((p, i) => '<button type="button" data-xact="fpack:' + i + '">' + p[2] + '</button>').join('') + '</div>' + tip('묶음을 고르면 아래 제목 · 본문 글꼴이 한 번에 바뀝니다. 따로 정하려면 아래에서 각각 고르세요.') +
      fsel2('font', L.font, '본문 글꼴', '본문 — 기본') + fsel2('tfont', L.tfont, '제목 글꼴', '제목 — 본문과 같게') +
      '<div class="dx-row">' + fsel2('mfont', L.mfont, '카테고리 바 글꼴', '카테고리 바 — 기본 (모노)') + num('look.mfs', L.mfs || 11, '크기', 8, 20) + '</div>' +
      '<div class="dx-row">' + fsel2('wfont', L.wfont, '위젯 제목 글꼴', '위젯 제목 — 기본 (모노)') + num('look.wfs', L.wfs || 11, '크기', 8, 24) + '</div>' +
      tip('고딕 · 명조 같은 글꼴은 모노보다 작아 보여서 11~13px쯤이 알맞아요') +
      '<div class="dx-sec">내 글꼴 올리기</div><div class="dx-row"><label class="ll-f">글꼴 이름 (선택)<input data-x="look.myFont.name" value="' + esc((L.myFont || {}).name || '') + '"></label></div>' +
      '<label class="own-btn">파일 고르기 (.ttf · .otf · .woff2)<input type="file" accept=".ttf,.otf,.woff,.woff2" hidden data-xup="myFont"></label>' + ((L.myFont || {}).url ? ' <span class="dc-tip">✓ 올라가 있어요 — 위 글꼴 목록 맨 아래 「내 글꼴」로 고를 수 있어요</span>' : '');
  }
  if (tab === 'color'){
    const C = L.c || {}, T = L.tc || {};
    return '<div class="dx-sec">테마</div>' + seg('look.tone', L.tone || 'dark', [['dark', '어둡게'], ['light', '밝게']]) +
      '<div class="dx-sec">색 묶음</div><div class="dx-pal">' + PALETTES.map(([k, n, c]) => '<button type="button" data-pal="' + k + '" style="--a:' + c.bg + ';--b:' + c.card + ';--c:' + c.pri + ';--t:' + c.tx + '"><i></i><span>' + n + '</span></button>').join('') + '</div>' +
      '<div class="dx-sec">홈 색 · 포인트 색</div><div class="dx-row">' + col('look.c.bg', /^#/.test(C.bg || '') ? C.bg : '', '홈 색') + col('look.c.pri', /^#/.test(C.pri || '') ? C.pri : '', '포인트 색') + '</div>' + tip('홈 전체가 이 색으로') +
      '<div class="dx-sec">카드</div>' + sel('look.cardSkin', L.cardSkin || '', '카드', [['', '기본'], ['glass', '투명 (유리)'], ['paper', '종이 (그림자 · 살짝 기울기)'], ['line', '선만 (배경 없이 테두리)'], ['nolabel', '라벨 없이 (제목 줄 빼고 내용만)']]) +
      chk('look.motion', L.motion, '움직임 — 링크 · 화면 페이드 · 읽기 진행 바') +
      '<div class="dx-row">' + col('look.c.card', /^#/.test(C.card || '') ? C.card : '', '카드 색') + col('look.c.line', /^#/.test(C.line || '') ? C.line : '', '선 색') + '</div>' +
      num('look.contrast', L.contrast || 0, '글자 대비', 0, 60, 5) + tip('배경 사진이 밝거나 덮개를 옅게 둬서 글자가 묻힐 때 오른쪽으로') +
      '<div class="dx-sec">글씨 색 — 정하지 않은 건 테마 색 그대로</div><div class="dx-cols">' +
      col('look.tc.name', T.name, '홈 이름') + col('look.tc.wt', T.wt, '위젯 제목') + col('look.tc.tab', T.tab, '카테고리 탭') + col('look.tc.lt', T.lt, '목록 제목') + col('look.tc.pt', T.pt, '글 제목') + col('look.tc.body', T.body, '본문 글씨') + col('look.tc.btn', T.btn, '버튼') +
      col('look.c.tx', /^#/.test(C.tx || '') ? C.tx : '', '기본 글자') + '</div><button type="button" class="own-btn" data-xact="colreset">색 전부 기본으로</button>';
  }
  if (tab === 'list'){
    return '<div class="dx-sec">카테고리</div><div class="dx-row">' + sel('look.catPos', L.catPos || '', '자리', [['', '상단 알약 바'], ['side', '사이드 위젯 (위 바 숨김 · 메뉴 위젯으로)']]) +
      sel('look.catShape2', L.catShape2 || '', '모양', [['', '모양 — 기본'], ['square', '네모'], ['folder', '탭 폴더'], ['bracket', '브래킷 [ ]'], ['dot', '점 구분 ·'], ['vtoc', '세로 목차']]) + '</div>' +
      '<div class="ll-f" style="margin-bottom:6px">탭 모양 (알약 · 글씨만 · 목록)</div>' + seg('catShape', X.catShape || '', [['', '그대로'], ['pill', '알약'], ['text', '글씨만'], ['list', '목록']]) +
      chk('look.mHide', L.mHide, '메뉴 줄 숨기기') +
      sel('look.catSel', L.catSel || '', '선택 표시', [['', '기본'], ['soft', '연하게 (글자색만)'], ['none', '없음']]) +
      '<div class="dx-row">' + sel('look.mAlign', L.mAlign || '', '자리 맞춤', [['', '그대로'], ['flex-start', '왼쪽'], ['center', '가운데'], ['flex-end', '오른쪽']]) + '</div>' +
      '<div class="dx-sec">본문</div><div class="dx-row">' + sel('look.quote', L.quote || '', '인용', [['', '기본 (세로선)'], ['quote', '따옴표'], ['letter', '편지지']]) + num('look.fs', L.fs || 15.5, '본문 크기', 12, 22, .5) + '</div>' +
      '<div class="dx-row">' + sel('look.lh', L.lh || '', '줄간격', [['', '보통 (1.95)'], ['1.7', '촘촘 (1.7)'], ['1.85', '조금 촘촘 (1.85)'], ['2.3', '넓게 (2.3)']]) +
      sel('look.para', L.para || '', '문단 간격', [['', '보통 (1em)'], ['.5em', '좁게 (0.5em)'], ['1.5em', '조금 넓게 (1.5em)'], ['1.9em', '한 줄 (빈 줄 하나만큼)']]) + '</div>' +
      '<div class="dx-row">' + sel('look.link', L.link || '', '링크', [['', '기본 (밑줄)'], ['draw', '밑줄이 그려짐'], ['mark', '형광펜'], ['pri', '포인트색 글자']]) +
      sel('look.bodyW', L.bodyW || '', '본문 폭', [['', '카드 가득'], ['640', '좁게 (640px)'], ['760', '보통 (760px)']]) + '</div>' +
      chk('look.sel', L.sel, '드래그 색 — 포인트색') + chk('look.talk', L.talk, '대사 이름 강조 — 「이름: 대사」 줄의 이름을 포인트색 굵게') +
      '<div class="dx-sec">갤러리</div><div class="dx-row">' + sel('look.galCols', L.galCols || '', '한 줄', [['1', '1장 (크게)'], ['2', '2장'], ['', '기본'], ['3', '3장'], ['4', '4장']]) +
      sel('look.galRatio', L.galRatio || '', '비율', [['', '정사각 (기본)'], ['43', '4:3'], ['wide', '가로 와이드'], ['tall', '세로'], ['orig', '원본 그대로'], ['masonry', '벽돌형 — 핀터레스트처럼']]) + '</div>';
  }
  if (tab === 'shape'){
    return '<div class="dx-sec">모양 세트</div>' + '<div class="dx-seg">' + [['round', '둥근 세트'], ['square', '각진 세트'], ['under', '밑줄 세트'], ['term', '터미널 세트']].map(([k, n]) => '<button type="button" data-xact="shape:' + k + '">' + n + '</button>').join('') + '</div>' + tip('아래 항목을 한 번에 바꿔요') +
      '<div class="dx-row">' + sel('look.corner', L.corner || '', '모서리', [['', '테마대로'], ['round', '둥글게'], ['soft', '살짝 각지게'], ['sharp', '뾰족하게']]) +
      sel('look.scroll', L.scroll || '', '스크롤바', [['', '가는 알약 (기본)'], ['dot', '동그란 점'], ['line', '얇은 선'], ['rail', '레일 (선 위 손잡이)'], ['grad', '그라데이션'], ['hide', '숨기기']]) +
      sel('look.btn', L.btn || '', '버튼', [['', '테마대로'], ['pill', '알약'], ['square', '네모'], ['text', '글자만 (밑줄)']]) + '</div>' +
      '<div class="dx-row">' + num('look.w', L.w || 1240, '홈 폭 (px)', 640, 1800, 20) + num('look.rad', L.rad ?? 0, '모서리 둥글기 (직접)', 0, 32) + '</div>' + chk('look.noLine', L.noLine, '카드 테두리 선 없애기') +
      '<div class="dx-sec">글 목록</div><div class="dx-row">' + sel('look.row', L.row || '', '줄 모양', [['', '기본 (카드)'], ['num', '번호 목차 (01 02 03)'], ['dots', '점 리더 (제목 ····· 날짜)'], ['card', '둥근 카드'], ['minimal', '미니멀 (글자만)'], ['leftline', '왼쪽 선']]) +
      sel('look.order', L.order || '', '글 순서', [['', '최신순 (기본)'], ['old', '오래된 순 (1화부터)']]) + sel('look.divider', L.divider || '', '구분선', [['', '기본'], ['soft', '연하게'], ['dotted', '점선'], ['dashed', '끊긴 선'], ['pri', '포인트 색'], ['none', '없음']]) + '</div>' +
      '<div class="dx-row">' + col('look.cDate', L.cDate, '날짜') + col('look.cCat', L.cCat, '카테고리 칩') + '</div>' +
      chk('look.hideCat', L.hideCat, '목록에서 카테고리 칩 숨기기') + chk('look.hideThumb', L.hideThumb, '사진 격자 목록에서 썸네일 숨기기') +
      '<div class="dx-sec">페이지</div><div class="dx-row">' + num('look.perPage', L.perPage || 12, '한 페이지에', 4, 60) + sel('look.pageSt', L.pageSt || '', '페이지 번호', [['', '둥근 네모 (기본)'], ['pill', '알약'], ['square', '네모'], ['num', '숫자만 (밑줄)'], ['dot', '점']]) + '</div>' +
      '<div class="dx-sec">글 읽기 화면</div><div class="dx-row">' + sel('look.postHead', L.postHead || '', '글 상단', [['', '기본'], ['cover', '표지형 (큰 가운데 제목)'], ['news', '신문 헤드라인'], ['ticket', '티켓']]) +
      sel('look.postBorder', L.postBorder === false ? 'no' : '', '글 카드 테두리', [['', '보임 (기본)'], ['no', '없음']]) + sel('look.frame', L.frame || '', '사진 액자', [['', '없음'], ['polaroid', '폴라로이드'], ['film', '필름'], ['round', '둥근 그림자'], ['thin', '얇은 선']]) + '</div>';
  }
  if (tab === 'fx'){
    return '<div class="dx-sec">커서 효과</div><div class="dx-row">' + sel('look.cursorFx', L.cursorFx || '', '효과', [['', '없음'], ['sparkle', '✨ 반짝이 — 스파클'], ['heart', '💗 하트 뿅뿅'], ['bubble', '🫧 거품 — 몽글몽글']]) + col('look.cursorFxC', L.cursorFxC, '색 (비우면 테마색)') + '</div>' +
      '<div class="dx-sec">클릭 소리</div><div class="dx-row">' + sel('look.snd', L.snd || '', '소리', [['', '없음'], ['click', '마우스 클릭'], ['key', '키보드'], ['tap', '부드러운 탭'], ['beep', '전자음'], ['pop', '거품 터짐'], ['reload', '장전'], ['shutter', '카메라 셔터'], ['8bit', '8비트 선택음'], ['gb', '게임보이 커서'], ['glass', '유리 구슬'], ['drop', '물방울'], ['custom', '직접 올린 소리']]) +
      num('look.sndV', L.sndV ?? 60, '크기', 0, 100, 5) + '</div>' + (L.snd === 'custom' ? '<label class="own-btn">소리 파일 (mp3 · wav · 짧게)<input type="file" accept="audio/*" hidden data-xup="sndUrl"></label> ' + (L.sndUrl ? '<span class="dc-tip">✓ 올라가 있어요</span> ' : '') : '') +
      '<button type="button" class="own-btn" data-xact="sndtest">들어보기</button>' +
      '<div class="dx-sec">위젯 제목</div><div class="dx-row">' + txt('look.wtSym', L.wtSym, '기호 (예: ◈ · 비우면 없음)') + sel('look.wtStyle', L.wtStyle || '', '모양', [['', '기본 (기호 + 글자)'], ['underline', '밑줄 — 포인트색 짧은 선'], ['pill', '알약 — 포인트색 채움 칩'], ['sides', '기호 양쪽 — 가운데 정렬'], ['vertical', '세로 글자 — 카드 왼쪽에 세로로']]) + '</div>' +
      '<div class="dx-sec">버튼</div>' + sel('look.toTop', L.toTop || '', '맨 위로 버튼', [['', '끔'], ['circle', '원 · 화살표'], ['text', '글자 (↑ TOP)'], ['ring', '진행률 링'], ['vertical', '세로 글자'], ['retro', '레트로 버튼']]) +
      '<div class="dx-sec">마우스 커서</div><div class="dx-fav">' + (L.curImg ? '<img src="' + esc(L.curImg) + '" alt="">' : '') + '<label class="own-btn">기본 커서 올리기<input type="file" accept="image/png,image/gif,.cur" hidden data-xup="curImg"></label>' + (L.curImg ? '<button type="button" class="own-btn" data-xclear="look.curImg">기본 커서로</button>' : '') + '</div>' + tip('투명 배경 PNG · 32~64px 권장') +
      '<div class="dx-sec">클릭 이펙트</div>' + txt('look.clickFx', L.clickFx, '화면을 누르면 퐁', '예: ♥ ✨ 🫧 — 여러 개면 랜덤, 비우면 꺼져요') +
      '<div class="dx-sec">그 밖</div>' + chk('look.dots', L.dots, '배경 도트') + chk('look.protect', L.protect !== false, '이미지 저장 방지 (사진 길게 누르기 · 오른쪽 클릭 막기)');
  }
  if (tab === 'reset'){
    return '<p class="dc-tip">글 · 갤러리는 그대로, 꾸민 설정만 처음 상태로 돌아가요. [저장]을 눌러야 실제로 바뀌어요.</p>' +
      sel('_reset', X._reset || 'theme', '초기화', [['theme', '테마 · 색만'], ['tcolor', '직접 정한 글자색만 (제목 색 · 헤더 글씨색 · 카드 색 · 위젯 글자색)'], ['widgets', '위젯 구성만'], ['stk', '스티커만'], ['photo', '사진만 (헤더 · 대문 · 배경)'], ['all', '꾸미기 전체']]) +
      '<button type="button" class="own-btn" data-xact="reset" style="border-color:#c33;color:#f66">RESET</button>';
  }
  if (tab === 'name'){
    const H = X.head;
    return '<p class="dc-tip">헤더에 뜨는 글자예요.</p>' + txt('name', X.name, '홈 이름 (탭 제목 · 헤더 큰 글씨)') +
      '<label class="ll-f">부제 (엔터로 줄을 나눌 수 있어요)<textarea data-x="head.sub" style="min-height:70px;font:15px/1.6 \'Pretendard Variable\',sans-serif">' + esc(H.sub || '') + '</textarea></label>' +
      '<div class="ll-f" style="margin-bottom:6px">헤더 위 라벨 — 이름 위 작은 줄</div><div class="dx-row"><label class="ll-f" style="flex:0 0 90px">도형<input data-x="head.overShape" value="' + esc(H.overShape ?? '◈') + '" maxlength="4"></label>' +
      '<label class="ll-f">라벨<input data-x="head.over" value="' + esc(H.over || '') + '" placeholder="비우면 @핸들"></label></div>' +
      txt('head.name', H.name, '이 테마에서만 다른 헤더 이름 (선택 · 비우면 홈 이름)');
  }
  if (tab === 'icon'){
    return '<p class="dc-tip">탭 · 폰 홈 화면에 뜨는 아이콘이에요.</p><div class="dx-sec">파비콘</div><div class="dx-fav">' + (X.fav ? '<img src="' + esc(X.fav) + '" alt="">' : '') +
      '<label class="own-btn">파비콘 올리기<input type="file" accept="image/*" hidden data-xup="fav"></label>' + (X.fav ? '<button type="button" class="own-btn" data-xclear="fav">제거</button>' : '') + '</div>' +
      '<p class="dc-tip">브라우저 탭에 뜨는 작은 아이콘 — 정사각형 PNG 권장 (투명 배경 유지) · 탭 제목은 홈 이름으로 자동</p>' +
      '<div class="dx-sec">앱 아이콘</div>' + seg('appIcon', X.appIcon || '', [['', '대문·헤더 사진'], ['img', '직접 올린 사진'], ['logo', '기본 로고']]) +
      (X.appIcon === 'img' ? '<div class="dx-fav">' + (X.appIconImg ? '<img src="' + esc(X.appIconImg) + '" alt="">' : '') + '<label class="own-btn">사진 올리기<input type="file" accept="image/*" hidden data-xup="appIconImg"></label></div>' : '') +
      '<p class="dc-tip">폰 「홈 화면에 추가」 때 붙는 아이콘 · 정사각으로 잘립니다</p>';
  }
  if (tab === 'lock'){
    return '<p class="dc-tip">누가 볼 수 있는지 정해요.</p><div class="dx-sec">홈 비공개</div>' + chk('private', X.private, '나만 보기') +
      '<p class="dc-tip">켜면 다른 사람에겐 「없는 홈」으로 보여요. 데이터 자체를 서버가 막아서 개발자도구(F12)로도 못 봐요.</p>';
  }
  if (tab === 'head'){
    return '<p class="dc-tip">여러 장이면 자동 슬라이드 · 사진마다 보일 부분을 맞출 수 있어요.</p>' +
      '<div class="dx-sec">보이기</div>' + seg('head.mode', H.mode === 'none' ? 'none' : 'photo', [['none', '헤더 없음'], ['photo', '사진 헤더']]) +
      (H.mode === 'none' ? '' :
        '<div class="dx-sec">사진</div><div class="dx-imgs">' + (H.imgs || []).map((x, i) =>
          '<div class="dx-img" data-hi="' + i + '"><div class="pv" style="background-image:url(&quot;' + esc(x.img) + '&quot;);background-position:' + (x.x ?? 50) + '% ' + (x.y ?? 50) + '%"></div>' +
          '<div class="ctl"><span>좌우</span><input type="range" data-hx min="0" max="100" value="' + (x.x ?? 50) + '"><span>위아래</span><input type="range" data-hy min="0" max="100" value="' + (x.y ?? 50) + '"></div>' +
          '<button type="button" class="dx-del" data-hdel aria-label="사진 빼기">✕</button></div>').join('') + '</div>' +
        '<label class="own-btn">＋ 헤더 사진 올리기<input type="file" accept="image/*" multiple hidden data-xup="head"></label>' +
        '<div class="dx-row" style="margin-top:14px">' + num('head.h', H.h || 380, '높이 (px)', 140, 900, 10) + num('head.sec', H.sec || 5, '바뀌는 간격 (초)', 2, 20) + '</div>' +
        '<div class="dx-sec">높이 · 맞춤</div>' + seg('head.fit', H.fit || 'cover', [['ratio', '사진 비율에 맞추기 (여백 없음)'], ['cover', '꽉 채우기 (잘릴 수 있음)'], ['contain', '전체 보이기 (여백 생김)']]) +
        '<p class="dc-tip" style="margin-top:-4px">세로로 긴 사진이면 〈사진 비율에 맞추기〉 — 높이가 사진에 맞춰져 여백도 잘림도 없습니다</p>' +
        '<div class="dx-sec">그라데이션</div>' + seg('head.grad', H.grad || (H.shade === false ? 'none' : 'dark'), [['dark', '어둡게 (기본)'], ['light', '밝게 (흰색)'], ['none', '없음']]) +
        '<div class="dx-sec">표시</div>' + chk('head.hideText', !H.hideText, '헤더에 글씨 표시') + chk('head.noBg', H.noBg, '헤더 배경 없애기 — 투명 PNG 헤더가 배경 위에 그대로 얹힙니다') +
        chk('head.full', H.full, '화면 양끝까지 넓게') + chk('head.round', H.round, '모서리 둥글게') +
        '<div class="dx-sec">헤더 글씨</div><p class="dc-tip" style="margin:0 0 8px">이름 · 부제 · 라벨 글자는 「이름 · 라벨」에서 고쳐요.</p>' +
        '<div class="ll-f" style="margin-bottom:6px">글씨 자리</div>' + seg('head.pos', H.pos || 'lb', [['lt', '왼쪽 위'], ['ct', '가운데 위'], ['cc', '한가운데'], ['lb', '왼쪽 아래'], ['cb', '가운데 아래'], ['rb', '오른쪽 아래']]) +
        '<div class="dx-row">' + num('head.fs', H.fs || 28, '제목 크기 (px)', 14, 96) + col('head.tc', H.tc, '글씨 색') + '</div>');
  }
  if (tab === 'gate'){
    const G = X.gate;
    const fsel = '<label class="ll-f">대문 글꼴<select data-x="gate.font">' + FONTS.map(([n, css]) => '<option value="' + esc(css) + '"' + ((G.font || '') === css ? ' selected' : '') + '>' + esc(css ? n : '대문 글꼴 — 기본') + '</option>').join('') + '</select></label>';
    return '<p class="dc-tip">대문 사진 · 문구 · 버튼</p>' +
      '<div class="dx-sec">한 줄 문구</div><input class="dx-in" data-x="enterText" value="' + esc(X.enterText) + '" placeholder="대문에 뜰 한 줄 (예: 오늘도 천천히)">' +
      '<div class="dx-sec">사진</div>' + (X.enterImg ? '<div class="dx-imgs"><div class="dx-img"><div class="pv" style="background-image:url(&quot;' + esc(X.enterImg) + '&quot;)"></div><button type="button" class="dx-del" data-xclear="enterImg" aria-label="사진 빼기">✕</button></div></div>' : '') +
      '<label class="own-btn">입장 화면 사진<input type="file" accept="image/*" hidden data-xup="enterImg"></label>' + (X.enterImg ? ' <button type="button" class="own-btn" data-xclear="enterImg">제거</button>' : '') +
      '<div class="dx-sec">모양 · 배치</div>' + '<label class="ll-f">대문 모양<select data-x="gate.shape">' + [['', '기본 (알약 버튼)'], ['keyhole', '열쇠 구멍 (밑줄 칸 · →)'], ['card', '카드 (반투명 상자)'], ['term', '터미널 (검은 창)'], ['termbare', '터미널 (창 없이 사진 위에 바로)'], ['ticket', '티켓 (입장권)']].map(([v, n]) => '<option value="' + v + '"' + ((G.shape || '') === v ? ' selected' : '') + '>대문 모양 — ' + n + '</option>').join('') + '</select></label>' +
      '<label class="ll-f">배치<select data-x="gate.pos">' + [['', '아래 가운데 (기본)'], ['cc', '정중앙'], ['tc', '위 가운데'], ['lt', '왼쪽 위'], ['rt', '오른쪽 위'], ['lb', '왼쪽 아래'], ['rb', '오른쪽 아래']].map(([v, n]) => '<option value="' + v + '"' + ((G.pos || '') === v ? ' selected' : '') + '>배치 — ' + n + '</option>').join('') + '</select></label>' +
      '<div class="dx-sec">입장 버튼</div><input class="dx-in" data-x="gateBtn" value="' + esc(X.gateBtn) + '" placeholder="입장 버튼 문구 (기본: ENTER)">' +
      txt('gateTag', X.gateTag, '버튼 위 작은 줄', '비우면 @주소') +
      '<div class="dx-row">' + col('gate.color', G.color, '글씨') + col('gate.btnC', G.btnC, '버튼') + '</div>' + fsel +
      '<div class="dx-sec">옵션</div>' + chk('gate.grad', G.grad !== false, '사진 위 그라데이션') + chk('gate.skipPost', G.skipPost, '글 링크로 오면 대문 건너뛰기') + chk('gate.off2', G.off, '대문 끄기') +
      '<p class="dc-tip">대문 끄기 — 입장 화면 없이 바로 홈으로</p>' +
      '<div class="dx-sec">미리보기</div><button type="button" class="own-btn" data-xact="gateprev">대문 미리보기</button>';
  }
  if (tab === 'look'){
    const L = X.look, C = L.c || {};
    const fsel = (k, v, label) => '<label class="ll-f">' + label + '<select data-x="look.' + k + '">' + FONTS.map(([n, css]) => '<option value="' + esc(css) + '"' + ((v || '') === css ? ' selected' : '') + ' style="font-family:' + esc(css || 'inherit') + '">' + esc(n) + '</option>').join('') + '</select></label>';
    return '<p class="dc-tip">색 묶음을 누르면 한 번에 바뀌고, 아래에서 하나씩 고칠 수 있어요. 지금 보는 ' + esc(X.modeName) + ' 테마에만 적용돼요. 꾸미기 CSS에 쓴 색이 있으면 여기 고른 색이 이겨요.</p>' +
      '<div class="dx-sec">색 묶음</div><div class="dx-pal">' + PALETTES.map(([k, n, c]) => '<button type="button" data-pal="' + k + '" style="--a:' + c.bg + ';--b:' + c.card + ';--c:' + c.pri + ';--t:' + c.tx + '"><i></i><span>' + n + '</span></button>').join('') + '</div>' +
      '<div class="dx-sec">색 하나씩</div><div class="dx-cols">' + CVARS.map(([k, n]) => col('look.c.' + k, /^#/.test(C[k] || '') ? C[k] : '', n)).join('') + '</div>' +
      '<button type="button" class="own-btn" data-xact="colreset" style="margin-bottom:6px">색 전부 기본으로</button>' +
      '<div class="dx-sec">글씨체</div>' + fsel('font', L.font, '본문 · 전체') + fsel('tfont', L.tfont, '제목 (헤더 · 글 제목 · 칸 제목)') + fsel('mfont', L.mfont, '메뉴 (카테고리)') +
      '<div class="dx-row">' + num('look.fs', L.fs || 15.5, '글 본문 크기', 12, 22, .5) + num('look.lh', L.lh || 1.95, '줄 간격', 1.3, 2.6, .05) + '</div>' +
      '<div class="dx-sec">모양 · 화면</div>' +
      '<div class="dx-row">' + num('look.w', L.w || 1240, '홈 폭 (px)', 640, 1800, 20) + num('look.rad', L.rad ?? 0, '모서리 둥글기', 0, 32) + '</div>' +
      chk('look.noLine', L.noLine, '카드 테두리 선 없애기') + chk('look.sel', L.sel, '글자를 긁으면 포인트 색으로') +
      '<div class="ll-f" style="margin-bottom:6px">메뉴 모양</div>' + seg('catShape', X.catShape || '', [['', '그대로'], ['pill', '알약'], ['list', '목록'], ['text', '글자만']]) +
      '<div class="ll-f" style="margin-bottom:6px">메뉴 자리</div>' + seg('look.mAlign', L.mAlign || '', [['', '그대로'], ['flex-start', '왼쪽'], ['center', '가운데'], ['flex-end', '오른쪽']]) +
      chk('look.mHide', L.mHide, '메뉴 숨기기');
  }
  if (tab === 'bg'){
    return '<p class="dc-tip">홈 뒤에 깔리는 바탕이에요. 지금 보는 ' + esc(X.modeName) + ' 테마에만 적용돼요.</p>' +
      '<div class="dx-sec">배경 사진</div>' + (X.bgImg ? '<div class="dx-imgs"><div class="dx-img"><div class="pv" style="background-image:url(&quot;' + esc(X.bgImg) + '&quot;)"></div><button type="button" class="dx-del" data-xclear="bgImg" aria-label="사진 빼기">✕</button></div></div>' : '') +
      '<label class="own-btn">＋ 배경 사진 올리기<input type="file" accept="image/*" hidden data-xup="bgImg"></label>' +
      (X.bgImg ? '<div style="margin-top:14px">' + seg('bgFit', X.bgFit, [['cover', '꽉 채우기'], ['contain', '잘리지 않게'], ['tile', '바둑판으로 반복']]) +
        '<div class="ll-f" style="margin-bottom:6px">사진에서 보일 곳</div>' + seg('bgPos', X.bgPos, [['', '가운데'], ['top', '위'], ['bottom', '아래'], ['left', '왼쪽'], ['right', '오른쪽']]) +
        chk('bgScroll', X.bgScroll, '배경도 같이 스크롤 (고정하지 않기)') + '</div>' : '') +
      '<div class="dx-sec">덮개 (사진을 어둡게 · 물들이기)</div><div class="dx-row">' + num('bgDim', X.bgDim, '덮개 진하기 %', 0, 95) + col('dimC', X.dimC, '덮개 색') + '</div>' +
      '<div class="dx-sec">바탕 단색</div><p class="dc-tip" style="margin:0 0 8px">테마·글씨 탭의 「바탕」 색과 같아요.</p>' + col('look.c.bg', /^#/.test((X.look.c || {}).bg || '') ? X.look.c.bg : '', '바탕 색') +
      '<div class="dx-sec">무늬</div>' + seg('bgPat', X.bgPat, [['', '없음'], ['dots', '점'], ['grid', '격자'], ['lines', '줄 노트'], ['diag', '사선'], ['check', '체커'], ['noise', '종이 질감']]) +
      (X.bgPat ? num('bgPatOp', X.bgPatOp, '무늬 진하기 %', 10, 100, 5) : '') +
      '<div class="dx-sec">배경 HTML</div><p class="dc-tip" style="margin:0 0 8px">눈 · 별 · 움직이는 그림처럼 직접 쓴 HTML을 뒤에 깔 수 있어요.</p>' +
      '<textarea class="dc-code" data-x="bgHtml" spellcheck="false" style="min-height:140px">' + esc(X.bgHtml) + '</textarea>';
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
  if (tab === 'dual'){
    const Q = X.dual, mt = Q.meta;
    const box = k => '<div class="dx-box" style="padding:12px 14px;border:1px solid #e7e3dc;border-radius:12px;margin-bottom:10px"><b style="font-size:13px">' + k.toUpperCase() + ' 테마' + (X.curMode === k ? ' · 지금 보는 중' : '') + '</b>' +
      '<div class="dx-row" style="margin-top:8px">' + txt('dual.meta.' + k + '.name', mt[k].name, '테마 이름') + txt('dual.meta.' + k + '.btn', mt[k].btn, '전환 버튼 글씨 (앞에 이모지)', k === 'a' ? '🏁 YVAN' : '💜 ÉLOÏSE') + '</div>' +
      col('dual.meta.' + k + '.col', mt[k].col, '버튼 색') + '</div>';
    return '<p class="dc-tip">테마 두 벌(A · B)을 따로 꾸며 두고, 방문자가 버튼으로 바꿔 볼 수 있어요. 헤더 · 색 · 배경 · 위젯 · CSS · 펫 모두 테마마다 따로예요.</p>' +
      chk('dual.on', Q.on, '듀얼 테마 쓰기') +
      (!Q.on ? '' :
        '<div class="dx-sec">두 테마</div>' + box('a') + box('b') +
        '<div class="dx-sec">처음 들어왔을 때 보일 테마</div>' + seg('dual.def', Q.def, [['a', 'A'], ['b', 'B'], ['rnd', '랜덤'], ['time', '시간에 따라']]) +
        (Q.def === 'time' ? '<div class="dx-row">' + num('dual.tm.day', Q.tm.day, '낮 시작 (시)', 0, 23) + num('dual.tm.night', Q.tm.night, '밤 시작 (시)', 0, 23) + '</div>' +
          '<div class="ll-f" style="margin-bottom:6px">낮에 보일 테마</div>' + seg('dual.tm.dayM', Q.tm.dayM, [['a', 'A'], ['b', 'B']]) : '') +
        '<div class="dx-sec">전환 버튼 자리</div>' + seg('dual.swPos', Q.swPos, [['r', '오른쪽'], ['l', '왼쪽']]) + num('dual.swY', Q.swY, '아래에서 높이 %', 2, 90) +
        '<div class="dx-sec">꾸밈 복사</div><p class="dc-tip" style="margin:0 0 8px">한쪽 테마를 통째로(헤더 · 색 · 위젯 · CSS 전부) 다른 쪽에 덮어써요. [저장]을 눌러야 실제로 바뀌어요.</p>' +
        seg('dual.copy', Q.copy, [['', '안 함'], ['a2b', 'A → B로 덮어쓰기'], ['b2a', 'B → A로 덮어쓰기']]));
  }
  return '';
}

// 입력값을 초안에 담아요
const setPath = (o, path, v) => { const ks = path.split('.'); let t = o; ks.slice(0, -1).forEach(k => { t = t[k] = t[k] || {}; }); t[ks.at(-1)] = v; };
const getPath = (o, path) => path.split('.').reduce((t, k) => t?.[k], o);
const INVERT = new Set(['gate.off', 'stkOff', 'petOff', 'head.hideText']);   // 화면에는 '쓰기'로 보여 주지만 저장은 '끄기'
export function sync(body, X){
  body.querySelectorAll('[data-x]').forEach(i => {
    const k = i.dataset.x;
    let v = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value;
    if (INVERT.has(k)) v = !v;
    if (i.type === 'color' && !i.dataset.touched) return;   // 안 건드린 색은 그대로
    if (i.type === 'range' && !i.dataset.touched && getPath(X, k) == null) return;   // 안 건드린 크기는 '기본' 그대로   // 안 건드린 색·크기는 '기본' 그대로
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
  body.addEventListener('click', async e => {
    const t = e.target;
    const sb = t.closest('[data-xs] button');
    if (sb){
      sync(body, X); setPath(X, sb.parentElement.dataset.xs, sb.dataset.v);
      if (sb.parentElement.dataset.xs === 'look.tone' && !(X.look.c && X.look.c.bg)) X.look.c = { ...PALETTES.find(p => p[0] === (sb.dataset.v === 'light' ? 'mono' : 'dark'))[2] };
      redraw(); return;
    }
    if (t.closest('[data-hdel]')){ sync(body, X); X.head.imgs.splice(+t.closest('[data-hi]').dataset.hi, 1); redraw(); return; }
    const cl = t.closest('[data-xclear]');
    if (cl){ sync(body, X); setPath(X, cl.dataset.xclear, ''); redraw(); return; }
    if (t.closest('[data-pdel]')){ sync(body, X); X.pets.splice(+t.closest('[data-pi]').dataset.pi, 1); redraw(); return; }
    const pv = t.closest('.dx-pet');
    if (pv && !t.closest('button')){ const p = X.pets[+pv.dataset.pi]; p.flip = !p.flip; pv.style.transform = p.flip ? 'scaleX(-1)' : ''; deps.toast(p.flip ? '걷는 방향을 뒤집었어요' : '원래 방향으로'); return; }
    const pl = t.closest('[data-pal]');
    if (pl){ sync(body, X); X.look.c = { ...PALETTES.find(p => p[0] === pl.dataset.pal)[2] }; redraw(); deps.toast('색을 바꿨어요 — [저장]을 눌러야 홈에 나와요'); return; }
    const a = t.closest('[data-xact]'); if (!a) return;
    sync(body, X);
    if (a.dataset.xact === 'petemo'){ const v = $('[data-xemo]', body).value.trim(); if (!v) return deps.toast('이모지를 적어 주세요'); X.pets.push({ emo: [...v].slice(0, 2).join('') }); redraw(); }
    if (a.dataset.xact === 'stkclear'){ X.stickers = []; redraw(); }
    if (a.dataset.xact === 'colreset'){ X.look.c = {}; X.look.tc = {}; redraw(); }
    const [act, arg] = a.dataset.xact.split(':');
    if (act === 'fpack'){ const P2 = [["'Noto Serif KR',serif", "'Pretendard Variable',Pretendard,sans-serif"], ["'Nanum Myeongjo',serif", "'Nanum Myeongjo',serif"], ["'Black Han Sans',sans-serif", "'Pretendard Variable',Pretendard,sans-serif"], ["'IBM Plex Mono',monospace", "'Noto Serif KR',serif"]][+arg]; X.look.tfont = P2[0]; X.look.font = P2[1]; redraw(); deps.toast('글꼴 묶음을 골랐어요'); }
    if (act === 'shape'){ const S = { round: { corner: 'round', btn: 'pill', pageSt: 'pill', scroll: '' }, square: { corner: 'sharp', btn: 'square', pageSt: 'square', scroll: '' }, under: { btn: 'text', pageSt: 'num', scroll: 'line' }, term: { corner: 'sharp', catShape2: 'bracket', btn: 'square', scroll: 'line', pageSt: 'square' } }[arg]; Object.assign(X.look, S); redraw(); deps.toast('모양 세트를 골랐어요'); }
    if (act === 'sndtest') deps.sound && deps.sound(X.look.snd || 'tap', X.look.sndV ?? 60, X.look.sndUrl);
    if (act === 'reset'){
      const sc = X._reset || 'theme';
      if (!(await deps.confirm('「' + ({ theme: '테마 · 색', tcolor: '직접 정한 글자색', widgets: '위젯 구성', stk: '스티커', photo: '사진', all: '꾸미기 전체' })[sc] + '」을 처음 상태로 돌릴까요? (저장을 눌러야 실제로 바뀌어요)'))) return;
      if (sc === 'theme' || sc === 'all'){ const mf = X.look.myFont; X.look = mf ? { myFont: mf } : {}; X.catShape = ''; X.bgPat = ''; X.dimC = ''; }
      if (sc === 'tcolor'){ X.look.tc = {}; if (X.look.c) delete X.look.c.card; X.head.tc = ''; ['hdCOver', 'hdCSub', 'hdCDday', 'cDate', 'cCat'].forEach(k => delete X.look[k]); }
      if (sc === 'widgets' || sc === 'all') deps.resetWidgets && deps.resetWidgets();
      if (sc === 'stk' || sc === 'all'){ X.stickers = []; X.pets = []; }
      if (sc === 'photo' || sc === 'all'){ X.head.imgs = []; X.enterImg = ''; X.bgImg = ''; }
      if (sc === 'all') deps.resetCss && deps.resetCss();
      redraw(); deps.toast('초기화했어요 — [저장]을 눌러야 홈에 반영돼요');
    }
    if (a.dataset.xact === 'stkplace') deps.placeStickers();
    if (a.dataset.xact === 'gateprev') deps.previewGate && deps.previewGate();
  });
  body.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.x === 'dual.on' || ['look.struct', 'look.preset', 'look.homeSrc', 'look.snd', 'look.hdDeco'].includes(t.dataset.x)){ sync(body, X); redraw(); return; }
    const kind = t.dataset.xup; if (!kind) return;
    const files = [...t.files]; if (!files.length) return;
    sync(body, X); deps.toast('올리는 중… (' + files.length + ')');
    try{
      for (const f of files){
        if (kind === 'head'){ (X.head.imgs = X.head.imgs || []).push({ img: await deps.upload(f, 'photo'), x: 50, y: 50 }); if (X.head.mode === 'none') X.head.mode = 'photo'; }
        if (kind === 'enterImg') X.enterImg = await deps.upload(f, 'photo');
        if (kind === 'bgImg') X.bgImg = await deps.upload(f, 'photo');
        if (kind === 'myFont'){ X.look.myFont = { name: (X.look.myFont || {}).name || f.name.replace(/\.\w+$/, ''), url: await deps.uploadRaw(f) }; }
        if (kind === 'sndUrl') X.look.sndUrl = await deps.uploadRaw(f);
        if (kind === 'curImg') X.look.curImg = await deps.upload(f, 'small');
        if (kind === 'fav') X.fav = await deps.upload(f, 'small');
        if (kind === 'appIconImg') X.appIconImg = await deps.upload(f, 'small');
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
  X.look.c = Object.fromEntries(Object.entries(X.look.c || {}).filter(([, v]) => v));
  if (X.look.tc) X.look.tc = Object.fromEntries(Object.entries(X.look.tc).filter(([, v]) => v));
  if (X.look.postBorder === 'no') X.look.postBorder = false; else if (X.look.postBorder === '') delete X.look.postBorder;
  if (X.look.hdSec) X.head.sec = +X.look.hdSec;
  delete X._reset;
  M.look = X.look; M.bgImg = X.bgImg; M.bgDim = X.bgDim; M.bgHtml = X.bgHtml; M.bgPat = X.bgPat; M.bgPatOp = X.bgPatOp;
  M.dimC = X.dimC; M.bgFit = X.bgFit; M.bgPos = X.bgPos; M.bgScroll = X.bgScroll;
  if (X.catShape){ M.catShape = X.catShape; if (!M.theme) M.theme = 'plain'; } else if (M.theme === 'plain'){ delete M.theme; }
  M.pets = X.pets; M.petSz = X.petSz; M.petSpd = X.petSpd; M.petSay = X.petSay; M.petOff = X.petOff;
  const Q = X.dual;
  if (Q.on && !D.modes.b){ D.modes.b = JSON.parse(JSON.stringify(D.modes.a)); D.modes.b.name = 'B'; }
  if (Q.copy === 'a2b' && D.modes.a) D.modes.b = JSON.parse(JSON.stringify(D.modes.a));
  if (Q.copy === 'b2a' && D.modes.b) D.modes.a = JSON.parse(JSON.stringify(D.modes.b));
  ['a', 'b'].forEach(k => { if (D.modes[k]) Object.assign(D.modes[k], { name: Q.meta[k].name || k.toUpperCase(), btn: Q.meta[k].btn, col: Q.meta[k].col || D.modes[k].col || '' }); });
  D.dualOff = !Q.on; D.rndMode = Q.def === 'rnd'; D.timeMode = { ...Q.tm, on: Q.def === 'time' };
  if (/^[ab]$/.test(Q.def)) D.def = Q.def;
  D.swPos = Q.swPos; D.swY = Q.swY;
  if (X.name) D.name = X.name;
  if ('off2' in X.gate){ X.gate.off = !!X.gate.off2; delete X.gate.off2; }
  if (X.head && !('overShape' in X.head) && (X._touchedName)) X.head.overShape = '◈';
  D.appIcon = X.appIcon || ''; D.appIconImg = X.appIconImg || ''; D.private = !!X.private;
  D.gate = X.gate; D.gateBtn = X.gateBtn || 'ENTER'; D.gateTag = X.gateTag ? X.gateTag : null; D.fav = X.fav || '';
  return { name: D.name, appIcon: D.appIcon, appIconImg: D.appIconImg, private: D.private, gate: D.gate, gateBtn: D.gateBtn, gateTag: D.gateTag, fav: D.fav, modes: D.modes, dualOff: D.dualOff, rndMode: D.rndMode, timeMode: D.timeMode, def: D.def || 'a', swPos: D.swPos, swY: D.swY };
}


/* ───────── 글쓰기 도구 (쓰기 화면 둘째 줄) ───────── */
const MENUS = {
  align: ['정렬 ▾', [['justifyLeft', '왼쪽 (기본)'], ['justifyCenter', '가운데'], ['justifyRight', '오른쪽'], ['justifyFull', '양쪽 맞춤'], ['indent', '들여쓰기'], ['outdent', '내어쓰기']]],
  quote: ['❞ 인용 ▾', [['q-line', '발췌 — 왼쪽 선'], ['q-book', '발췌 — 책 페이지'], ['q-mark', '발췌 — 형광펜'], ['q-margin', '발췌 — 여백'], ['bigq', '“ 큰 따옴표 인용'], ['letter', '✉ 편지지 인용']]],
  hr: ['― 선 ▾', [['hr-thin', '─── 가는 선'], ['hr-thick', '━━━ 굵은 선'], ['hr-dot', '┈┈┈ 점선'], ['hr-zig', '〰〰 지그재그'], ['hr-deco', '◆ ◆ ◆ 장식']]],
  more: ['＋ 더 ▾', [['ol', '1. 순서 목록'], ['h3', '작은 소제목'], ['drop', '🅐 드롭캡 (첫 글자 크게)'], ['table', '▦ 표 넣기'], ['fn', '¹ 각주 달기'], ['fold', '▸ 접은 글'], ['cap', '~ 사진 아래 설명 줄'], ['blur', '🌫 가리기 (눌러야 보임)'], ['find', '⌕ 찾아 바꾸기'], ['clear', '⌫ 꾸밈 지우기']]]
};
const selText = () => String(window.getSelection() || '');
const escT = t => esc(t).replace(/\n/g, '<br>');
export function writeTools(m, body, deps){
  const bar = m.querySelector('#ed-bar2'); if (!bar) return;
  bar.innerHTML = Object.entries(MENUS).map(([k, [label, items]]) => '<span class="wr-dd"><button type="button" data-dd="' + k + '">' + label + '</button><div class="wr-menu" hidden>' +
    items.map(([v, n]) => '<button type="button" data-tool="' + v + '">' + n + '</button>').join('') + '</div></span>').join('') +
    '<i></i><button type="button" data-tool="html" title="HTML로 쓰기">&lt;/&gt; HTML</button>';
  let saved = null;
  const keep = () => { const s = getSelection(); if (s.rangeCount && body.contains(s.anchorNode)) saved = s.getRangeAt(0).cloneRange(); };
  const restore = () => { body.focus(); if (saved){ const s = getSelection(); s.removeAllRanges(); s.addRange(saved); } };
  body.addEventListener('keyup', keep); body.addEventListener('mouseup', keep); body.addEventListener('input', keep);
  const ins = html => { restore(); document.execCommand('insertHTML', false, html); deps.dirty(); };
  bar.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  bar.addEventListener('click', async e => {
    const dd = e.target.closest('[data-dd]');
    if (dd){ const menu = dd.nextElementSibling, open = menu.hidden; bar.querySelectorAll('.wr-menu').forEach(x => x.hidden = true); menu.hidden = !open; return; }
    const b = e.target.closest('[data-tool]'); if (!b) return;
    bar.querySelectorAll('.wr-menu').forEach(x => x.hidden = true);
    const v = b.dataset.tool, t = (restore(), selText());
    if (MENUS.align[1].some(x => x[0] === v)){ document.execCommand(v); deps.dirty(); return; }
    if (/^q-/.test(v)) return ins('<blockquote class="' + v + '">' + (v === 'q-mark' ? '<span>' + escT(t || '발췌할 문장') + '</span>' : escT(t || '발췌할 문장')) + '</blockquote><p><br></p>');
    if (v === 'bigq') return ins('<blockquote class="ll-bigq">' + escT(t || '인용할 말') + '</blockquote><p><br></p>');
    if (v === 'letter') return ins('<div class="ll-letter">' + escT(t || '편지 내용을 적어 주세요') + '</div><p><br></p>');
    if (/^hr-/.test(v)) return ins('<hr class="' + v + '"><p><br></p>');
    if (v === 'ol'){ document.execCommand('insertOrderedList'); deps.dirty(); return; }
    if (v === 'h3'){ document.execCommand('formatBlock', false, 'H3'); deps.dirty(); return; }
    if (v === 'drop'){
      let sel = getSelection(), n = sel.anchorNode;
      if (n && n.parentNode === body && n.nodeType === 3){ document.execCommand('formatBlock', false, 'P'); sel = getSelection(); n = sel.anchorNode; }
      while (n && n.parentNode !== body) n = n.parentNode;
      if (n && n.nodeType === 1){ n.classList.toggle('ll-drop'); deps.dirty(); } else deps.toast('드롭캡을 넣을 문단을 먼저 눌러 주세요');
      return;
    }
    if (v === 'table'){
      const sz = prompt('표 크기를 적어 주세요 (줄 × 칸, 예: 3x2)', '3x2'); if (!sz) return;
      const [r, c] = sz.split(/[x×*\s]+/).map(n => Math.min(20, Math.max(1, +n || 2)));
      return ins('<table class="ll-tbl"><tbody>' + Array.from({ length: r }, () => '<tr>' + Array.from({ length: c }, () => '<td><br></td>').join('') + '</tr>').join('') + '</tbody></table><p><br></p>');
    }
    if (v === 'fn'){
      const note = prompt('각주 내용 (글 맨 아래에 붙어요)'); if (!note) return;
      let ol = body.querySelector('ol.ll-fn'); const n = (ol ? ol.children.length : 0) + 1;
      ins('<sup class="fn"><a href="#fn' + n + '">' + n + '</a></sup>&nbsp;');
      ol = body.querySelector('ol.ll-fn'); if (!ol){ ol = document.createElement('ol'); ol.className = 'll-fn'; body.appendChild(ol); }
      const li = document.createElement('li'); li.id = 'fn' + n; li.textContent = note; ol.appendChild(li);
      if (ol !== body.lastElementChild) body.appendChild(ol);
      return;
    }
    if (v === 'fold'){ const sum = prompt('접은 글 제목', '더 보기'); if (sum == null) return; return ins('<details class="ll-fold"><summary>' + esc(sum || '더 보기') + '</summary><p>' + escT(t || '접혀 있을 내용') + '</p></details><p><br></p>'); }
    if (v === 'cap') return ins('<span class="ll-cap">' + escT(t || '사진 설명') + '</span>');
    if (v === 'blur'){ if (!t) return deps.toast('가릴 글자를 먼저 긁어 주세요'); return ins('<span class="ll-blur">' + escT(t) + '</span>'); }
    if (v === 'clear'){ document.execCommand('removeFormat'); document.execCommand('formatBlock', false, 'P'); deps.dirty(); return; }
    if (v === 'find'){
      const f = prompt('찾을 글자'); if (!f) return; const r = prompt('"' + f + '" 를 무엇으로 바꿀까요?', ''); if (r == null) return;
      let cnt = 0; const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT); const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
      nodes.forEach(nd => { const parts = nd.nodeValue.split(f); if (parts.length > 1){ cnt += parts.length - 1; nd.nodeValue = parts.join(r); } });
      deps.dirty(); deps.toast(cnt ? cnt + '군데 바꿨어요' : '찾지 못했어요'); return;
    }
    if (v === 'html'){
      let ta = m.querySelector('.wr-html');
      if (ta){ body.innerHTML = ta.value; ta.remove(); body.hidden = false; b.classList.remove('on'); deps.dirty(); return; }
      ta = document.createElement('textarea'); ta.className = 'wr-html'; ta.spellcheck = false; ta.value = body.innerHTML;
      body.hidden = true; body.after(ta); b.classList.add('on'); ta.addEventListener('input', deps.dirty); ta.focus();
    }
  });
  m.addEventListener('pointerdown', e => { if (!e.target.closest('.wr-dd')) bar.querySelectorAll('.wr-menu').forEach(x => x.hidden = true); });
}
// 발행 전: HTML로 쓰던 중이면 그 내용을 본문으로
export function flushHtml(m, body){ const ta = m.querySelector('.wr-html'); if (ta){ body.innerHTML = ta.value; } }

// 글 화면: 가린 글자 누르면 보이기
document.addEventListener('click', e => { const b = e.target.closest('.pv-body .ll-blur'); if (b) b.classList.toggle('open'); });


/* ───────── 더 자유롭게: 위젯을 아무 데나 놓기 ───────── */
// w.fx = { x: 왼쪽에서 %, y: 위에서 px, w: 폭 %, h: 높이 px(없으면 저절로) }
export const freeOn = M => !!M.free && (innerWidth > 760 || !!M.freeM);
let freeRO = null;
export function applyFree(M){
  ensureCss();
  const on = freeOn(M);
  document.body.classList.toggle('ll-free', on);
  const g = $('#home-grid'); if (!g) return;
  freeRO?.disconnect(); freeRO = null;
  if (!on){ g.style.height = ''; g.querySelectorAll('[data-ix]').forEach(el => { el.style.left = el.style.top = el.style.width = el.style.height = ''; }); return; }
  const side = M.side || [];
  const put = (el, f) => { el.style.left = f.x + '%'; el.style.top = f.y + 'px'; el.style.width = f.w + '%'; el.style.height = f.h ? f.h + 'px' : ''; };
  const els = [...g.querySelectorAll('[data-ix]')], later = [];
  els.forEach(el => {
    const w = side[+el.dataset.ix] || {};
    if (w.fx) put(el, w.fx); else later.push([el, w]);
    if (!el.querySelector(':scope > .fx-rs')){ const h = document.createElement('i'); h.className = 'fx-rs'; h.title = '크기'; el.appendChild(h); }
  });
  // 자리가 없는 새 위젯은 맨 아래에 차례로 놓아요
  let low = 0; els.forEach(el => { if (!later.some(l => l[0] === el)) low = Math.max(low, el.offsetTop + el.offsetHeight); });
  later.forEach(([el, w]) => { w.fx = { x: 0, y: low + (low ? 16 : 0), w: 40 }; put(el, w.fx); low = w.fx.y + el.offsetHeight; });
  const fit = () => { let mx = 0; g.querySelectorAll('[data-ix]').forEach(el => { mx = Math.max(mx, el.offsetTop + el.offsetHeight); }); g.style.height = (mx + 30) + 'px'; };
  fit(); freeRO = new ResizeObserver(fit); g.querySelectorAll('[data-ix]').forEach(el => freeRO.observe(el));
}
// 자유 배치를 처음 켤 때: 지금 보이는 자리 그대로 fx를 만들어요
export function captureFree(M){
  const g = $('#home-grid'); if (!g) return;
  const gr = g.getBoundingClientRect(), side = M.side || [];
  g.querySelectorAll('[data-ix]').forEach(el => {
    const w = side[+el.dataset.ix]; if (!w || w.fx) return;
    const r = el.getBoundingClientRect();
    w.fx = { x: +((r.left - gr.left) / gr.width * 100).toFixed(2), y: Math.round(r.top - gr.top), w: +(r.width / gr.width * 100).toFixed(2), _n: 1 };
  });
  // 맨 위 위젯이 0에서 시작하게 당겨요 (편집 표시가 차지한 자리 빼기)
  const nw = side.filter(w => w.fx && w.fx._n), top = Math.min(...nw.map(w => w.fx.y));
  nw.forEach(w => { if (isFinite(top)) w.fx.y -= top; delete w.fx._n; });
}
// 편집할 때: 이름표(⠿)를 끌면 옮기고, 오른쪽 아래 동그라미를 끌면 크기
export function freeDrag(e, el, w, after){
  e.preventDefault();
  const g = $('#home-grid'), gr = g.getBoundingClientRect();
  const rs = e.target.classList.contains('fx-rs');
  const f = w.fx = w.fx || { x: 0, y: 0, w: 32 };
  const x0 = f.x, y0 = f.y, w0 = f.w, h0 = el.offsetHeight, sx = e.clientX, sy = e.clientY;
  const snap = v => Math.round(v / 4) * 4;
  el.classList.add('fx-moving');
  const move = ev => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (rs){
      f.w = +clamp(w0 + dx / gr.width * 100, 8, 100 - f.x).toFixed(2); el.style.width = f.w + '%';
      if (ev.shiftKey || f.h){ f.h = Math.max(40, snap(h0 + dy)); el.style.height = f.h + 'px'; }
    } else {
      f.x = +clamp(x0 + dx / gr.width * 100, 0, 100 - f.w).toFixed(2); f.y = Math.max(0, snap(y0 + dy));
      el.style.left = f.x + '%'; el.style.top = f.y + 'px';
    }
    if (ev.clientY > innerHeight - 70) scrollBy(0, 12); else if (ev.clientY < 60) scrollBy(0, -12);
  };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); el.classList.remove('fx-moving'); after && after(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
