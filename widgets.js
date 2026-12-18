// Love Lap 위젯 모음 — 러브로그에 있던 위젯들 (app.js 의 widget() 이 여기로 넘겨요)
import { getFirestore, doc, getDoc, setDoc, updateDoc, increment } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const br = s => esc(s).replace(/\n/g, '<br>');
const $ = (s, r = document) => r.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const WD = ['일', '월', '화', '수', '목', '금', '토'];

/* ───────── 위젯 목록 (러브로그와 같은 묶음 · 같은 순서) ───────── */
export const CATALOG = [
  ['기간 한정', [['letter', '편지함', '정한 날짜·시간에 열리는 편지']]],
  ['글 · 탐색', [['menu', '메뉴', '카테고리 세로 목록'], ['category', '카테고리', '카테고리와 글 수'], ['search', '검색', '글 제목·내용 찾기'],
    ['mag', '최신글 블록', '고정글 + 최신 5개'], ['pinned', '고정글', '최신글과 따로 두는 고정 카드'], ['star', '대표글', '「대표글」을 켠 글 모음'], ['notice', '공지', '제목 + 내용 고정 카드'], ['series', '연재 목록', '연재별 화 수 · 바로 가기']]],
  ['소개 · 캐릭터', [['profile', '프로필 사진 카드', '사진 · 이름 · 소개'], ['char', '캐릭터 프로필 (1인)', '사진 · 이름 · 정보 줄'], ['pair', '페어 프로필 (2인)', '두 사람 카드'], ['pcard', '페어 소개 카드', '두 사람 정보 · 관계 · 함께한 날'],
    ['pairqa', '페어 인터뷰', '질문마다 두 사람 말풍선'], ['stat', '상태창', '호감도 · HP · 진행률 바'], ['chat', '채팅로그', '좌우 대사 말풍선'],
    ['phone', '단말기', '핸드폰 알림 화면'], ['tl', '연표', '사진 · 강조 · 세로/카드/가로 모양']]],
  ['기록 · 일상', [['todo', '투두리스트', '홈에서 바로 체크'], ['cal', '달력', '날짜 마킹 · 기간 줄 · 메모 점'], ['habit', '해빗 트래커', '칸 채우기'],
    ['diary', '한 줄 일기', '하루 한 줄 · 기분 이모지'], ['prog', 'IN PROGRESS', '보는 중인 책 · 드라마 · 게임 진행도'], ['dday', '디데이', '날짜까지 D-day']]],
  ['꾸밈 · 분위기', [['clock', '시계', '숫자 · 미니멀 · 바늘 · 여러 도시 · 플립'], ['weather', '날씨', '도시 날씨 · 예보 · 기분 날씨 직접 쓰기'], ['ticker', '전광판', '한 줄 흐르는 띠'],
    ['quote', '인용구', '좋아하는 문장'], ['bgm', '음악', '유튜브 노래'], ['img', '이미지', '사진 + 제목'], ['banner', '배너칸', '이웃 · 링크 배너 모음']]],
  ['소통 · 연결', [['nb', '이웃 홈', '다른 홈 링크 (동그라미 사진)'], ['links', '링크 목록', '이름 + 주소'], ['cnt', '방문자수', 'TODAY / TOTAL'], ['stamp', '발도장', '❤️🐾⭐💧 방문 도장']]],
  ['직접 쓰기', [['text', '글', '자유 텍스트'], ['html', 'HTML', '직접 짠 코드 — 상태창 · 표 · 배너 격자']]]
];
export const NAMES = Object.fromEntries(CATALOG.flatMap(g => g[1].map(x => [x[0], x[1]])));

/* ───────── 설정 칸 정의: [키, 이름, 종류, 옵션] ───────── */
const LBL = ['label', '위젯 이름 (맨 위 작은 글씨)', 'text'];
const PERSON = p => [[p + '.name', '이름', 'text'], [p + '.img', '사진', 'img'], [p + '.sub', '작은 글씨', 'text']];
const DEF = {
  profile: { d: { label: 'PROFILE', name: '', sub: '', bio: '', img: '', shape: 'circle' },
    f: [LBL, ['img', '사진', 'img'], ['name', '이름', 'text'], ['sub', '한 줄 (예: @handle · 직업)', 'text'], ['bio', '소개', 'area'], ['shape', '사진 모양', 'sel', [['circle', '동그라미'], ['square', '네모'], ['wide', '가로로 길게']]]] },
  char: { d: { label: 'CHARACTER', name: '', en: '', img: '', tags: '', rows: [{ k: '나이', v: '' }, { k: '키', v: '' }], quote: '' },
    f: [LBL, ['img', '사진', 'img'], ['name', '이름', 'text'], ['en', '영문 · 별명', 'text'], ['tags', '태그 (쉼표로)', 'text'], ['rows', '정보 줄', 'list', { add: '정보 줄 추가', f: [['k', '항목', 'text'], ['v', '내용', 'text']] }], ['quote', '대사 한 줄', 'text']] },
  pair: { d: { style: 'holo', a: { name: '', img: '', sub: '' }, b: { name: '', img: '', sub: '' } },
    f: [['style', '모양', 'sel', [['holo', '홀로그램'], ['plain', '기본']]], ...PERSON('a').map(x => [x[0], '왼쪽 사람 · ' + x[1], x[2]]), ...PERSON('b').map(x => [x[0], '오른쪽 사람 · ' + x[1], x[2]])] },
  pairqa: { d: { label: 'INTERVIEW', a: { name: '', img: '' }, b: { name: '', img: '' }, qs: [{ q: '첫인상은?', a: '', b: '' }] },
    f: [LBL, ['a.name', '왼쪽 사람 이름', 'text'], ['a.img', '왼쪽 사람 사진', 'img'], ['b.name', '오른쪽 사람 이름', 'text'], ['b.img', '오른쪽 사람 사진', 'img'],
      ['qs', '질문', 'list', { add: '질문 추가', f: [['q', '질문', 'text'], ['a', '왼쪽 사람 대답', 'area'], ['b', '오른쪽 사람 대답', 'area']] }]] },
  pcard: { d: { label: '', style: 'split', title: '', en: '', cover: '', rel: '', since: '', tags: '', a: { name: '', en: '', img: '', info: '', line: '' }, b: { name: '', en: '', img: '', info: '', line: '' } },
    f: [LBL, ['style', '모양', 'sel', [['split', '나란히 (두 사람 좌우)'], ['poster', '포스터 (큰 사진 위)'], ['ticket', '티켓']]],
      ['title', '페어 이름 (예: 한야 × 레이카)', 'text'], ['en', '영문 · 부제', 'text'], ['cover', '페어 사진 (포스터 모양에서 크게)', 'img'],
      ['a.img', '왼쪽 사람 · 사진', 'img'], ['a.name', '왼쪽 사람 · 이름', 'text'], ['a.en', '왼쪽 사람 · 영문 · 별명', 'text'], ['a.info', '왼쪽 사람 · 정보 (줄마다 한 개, 예: 20세 / 184cm)', 'area'], ['a.line', '왼쪽 사람 · 대사 한 줄', 'text'],
      ['b.img', '오른쪽 사람 · 사진', 'img'], ['b.name', '오른쪽 사람 · 이름', 'text'], ['b.en', '오른쪽 사람 · 영문 · 별명', 'text'], ['b.info', '오른쪽 사람 · 정보 (줄마다 한 개)', 'area'], ['b.line', '오른쪽 사람 · 대사 한 줄', 'text'],
      ['rel', '관계 한 줄 (예: 팀메이트 → 연인)', 'text'], ['since', '함께한 날 (D+로 세요)', 'date'], ['tags', '태그 (쉼표로)', 'text']] },
  series: { d: { label: 'SERIES', n: 6 }, f: [LBL, ['n', '보여줄 연재 수', 'num']] },
  stat: { d: { label: 'STATUS', name: '', bars: [{ n: '호감도', v: 72, max: 100, c: '' }, { n: 'HP', v: 100, max: 100, c: '' }], note: '' },
    f: [LBL, ['name', '누구의 상태창 (선택)', 'text'], ['bars', '막대', 'list', { add: '막대 추가', f: [['n', '이름', 'text'], ['v', '값', 'num'], ['max', '최대', 'num'], ['c', '색 (비우면 테마색)', 'color']] }], ['note', '아래 작은 글씨', 'text']] },
  chat: { d: { label: 'CHAT LOG', a: { name: '', img: '' }, b: { name: '', img: '' }, lines: [{ w: 'a', t: '' }, { w: 'b', t: '' }] },
    f: [LBL, ['a.name', '왼쪽 사람 이름', 'text'], ['a.img', '왼쪽 사람 사진', 'img'], ['b.name', '오른쪽 사람 이름', 'text'], ['b.img', '오른쪽 사람 사진', 'img'],
      ['lines', '대사', 'list', { add: '대사 추가', f: [['w', '누가', 'sel', [['a', '왼쪽'], ['b', '오른쪽'], ['n', '가운데 (지문)']]], ['t', '대사', 'area']] }]] },
  phone: { d: { label: '', time: '', date: '', wall: '', notis: [{ app: 'MESSAGE', title: '', t: '' }] },
    f: [LBL, ['time', '시계 (비우면 지금 시간)', 'text'], ['date', '날짜 줄 (예: 12월 18일 금요일)', 'text'], ['wall', '배경화면', 'img'],
      ['notis', '알림', 'list', { add: '알림 추가', f: [['app', '앱 이름', 'text'], ['title', '보낸 사람 · 제목', 'text'], ['t', '내용', 'area'], ['ago', '언제 (예: 방금, 3분 전)', 'text']] }]] },
  tl: { d: { label: 'TIMELINE', style: 'line', items: [{ when: '', title: '', t: '' }] },
    f: [LBL, ['style', '모양', 'sel', [['line', '세로 줄'], ['card', '카드 (사진 크게)'], ['zig', '지그재그 (좌우 번갈아)'], ['h', '가로로 넘기기']]], ['rev', '최근 것이 위로', 'check'],
      ['items', '일', 'list', { add: '한 줄 추가', f: [['when', '때 (예: 2024.05)', 'text'], ['title', '제목', 'text'], ['t', '설명', 'area'], ['img', '사진', 'img'], ['hl', '강조 (중요한 날)', 'check']] }]] },
  todo: { d: { label: 'TO DO', items: [{ t: '할 일', done: false }] },
    f: [LBL, ['items', '할 일', 'list', { add: '할 일 추가', f: [['t', '할 일', 'text'], ['done', '했어요', 'check']] }], ['hideDone', '한 일은 숨기기', 'check']] },
  cal: { d: { label: 'CALENDAR', marks: [], ranges: [], start: 0 },
    f: [LBL, ['start', '한 주 시작', 'sel', [['0', '일요일'], ['1', '월요일']]],
      ['marks', '날짜 표시 (홈 달력에서 날짜를 눌러도 넣을 수 있어요)', 'list', { add: '날짜 추가', f: [['d', '날짜', 'date'], ['e', '표시 (이모지 · 비우면 점)', 'text'], ['note', '메모', 'text']] }],
      ['ranges', '기간 줄', 'list', { add: '기간 추가', f: [['from', '시작', 'date'], ['to', '끝', 'date'], ['n', '이름', 'text'], ['c', '색', 'color']] }]] },
  habit: { d: { label: 'HABIT', days: 7, mode: 'sq', emo: '💛', habits: [{ n: '물 마시기', m: {} }] },
    f: [LBL, ['days', '보여줄 날 수', 'sel', [['7', '7일'], ['14', '14일']]], ['mode', '채우는 모양', 'sel', [['sq', '■ 네모'], ['ci', '● 동그라미'], ['emo', '이모지']]], ['emo', '이모지 (모양이 이모지일 때)', 'text'],
      ['habits', '습관 (홈에서 칸을 눌러 채워요)', 'list', { add: '습관 추가', f: [['n', '이름', 'text']] }]] },
  diary: { d: { label: 'ONE LINE', n: 5, entries: [] },
    f: [LBL, ['n', '보여줄 줄 수', 'num'], ['entries', '일기 (홈에서 바로 쓸 수도 있어요)', 'list', { add: '한 줄 추가', f: [['d', '날짜', 'date'], ['mood', '기분 이모지', 'text'], ['t', '한 줄', 'text']] }]] },
  prog: { d: { label: 'IN PROGRESS', items: [{ title: '', kind: '책', cur: 0, total: 100, img: '' }] },
    f: [LBL, ['items', '보는 중', 'list', { add: '추가', f: [['title', '제목', 'text'], ['kind', '종류 (책 · 드라마 · 게임)', 'text'], ['cur', '지금', 'num'], ['total', '전체', 'num'], ['img', '표지', 'img']] }]] },
  dday: { d: { label: 'D-DAY', items: [{ title: '', date: '' }] },
    f: [LBL, ['items', '날', 'list', { add: '디데이 추가', f: [['title', '이름', 'text'], ['date', '날짜', 'date'], ['yearly', '해마다 (생일 · 기념일)', 'check']] }]] },
  clock: { d: { label: '', style: 'digital', h12: false, sec: true, cities: 'Seoul|Asia/Seoul, Paris|Europe/Paris' },
    f: [LBL, ['style', '모양', 'sel', [['digital', '숫자'], ['minimal', '미니멀'], ['analog', '바늘'], ['cities', '여러 도시'], ['flip', '플립']]], ['h12', '오전/오후 12시간', 'check'], ['sec', '초 보이기', 'check'],
      ['cities', '여러 도시 (이름|시간대, 쉼표로)', 'text']] },
  weather: { d: { label: 'WEATHER', mode: 'city', city: '서울', lat: 37.57, lon: 126.98, skin: 'card', mEmo: '☁️', mText: '', mTemp: '' },
    f: [LBL, ['mode', '방식', 'sel', [['city', '도시의 진짜 날씨'], ['mood', '기분 날씨 직접 쓰기']]], ['city', '도시 이름 (아래 「도시 찾기」로 자리를 맞춰요)', 'text'], ['_geo', '', 'geo'],
      ['skin', '모양', 'sel', [['card', '카드'], ['pill', '한 줄'], ['fc', '4일 예보']]], ['mEmo', '기분 날씨 이모지', 'text'], ['mTemp', '기분 날씨 온도 · 숫자', 'text'], ['mText', '기분 날씨 한 줄', 'text']] },
  ticker: { d: { text: '◆ LOVE LAP ◆ 오늘도 달려요', speed: 18, bg: '', tc: '' },
    f: [['text', '흐를 글', 'text'], ['speed', '한 바퀴 걸리는 초 (작을수록 빨라요)', 'num'], ['bg', '바탕색', 'color'], ['tc', '글자색', 'color']] },
  quote: { d: { label: '', text: '', by: '', style: 'big' },
    f: [LBL, ['text', '문장', 'area'], ['by', '누구의 말 · 출처', 'text'], ['style', '모양', 'sel', [['big', '큰 따옴표'], ['line', '왼쪽 선'], ['center', '가운데 작게']]]] },
  img: { d: { label: '', img: '', title: '', cap: '', url: '', fit: 'cover', h: 0 },
    f: [LBL, ['img', '이미지', 'img'], ['title', '제목', 'text'], ['cap', '아래 설명', 'text'], ['url', '누르면 갈 주소 (선택)', 'text'], ['fit', '맞춤', 'sel', [['cover', '꽉 채우기'], ['contain', '잘리지 않게']]], ['h', '높이 px (0이면 원래 비율)', 'num']] },
  nb: { d: { label: 'NEIGHBORS', items: [] },
    f: [LBL, ['items', '이웃', 'list', { add: '이웃 추가', f: [['name', '이름', 'text'], ['url', '주소', 'text'], ['img', '사진', 'img']] }]] },
  links: { d: { label: 'LINKS', items: [{ name: '', url: '', ic: '' }] },
    f: [LBL, ['items', '링크', 'list', { add: '링크 추가', f: [['ic', '앞 아이콘 (이모지 · 선택)', 'text'], ['name', '이름', 'text'], ['url', '주소', 'text']] }]] },
  cnt: { d: { label: 'VISITORS', style: 'row' },
    f: [LBL, ['style', '모양', 'sel', [['row', 'TODAY · TOTAL 한 줄'], ['big', '큰 숫자'], ['odo', '계기판']]]] },
  stamp: { d: { label: 'STAMP', kinds: '❤️,🐾,⭐,💧' },
    f: [LBL, ['kinds', '도장 종류 (이모지, 쉼표로 4개까지)', 'text']] },
  text: { d: { label: '', title: '', body: '', align: 'left' },
    f: [LBL, ['title', '제목 (선택)', 'text'], ['body', '내용', 'area'], ['align', '정렬', 'sel', [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']]]] }
};
export const has = t => !!DEF[t];
export const defaults = t => DEF[t] ? JSON.parse(JSON.stringify(DEF[t].d)) : null;
const RENDERED = new Set(Object.keys(DEF).filter(t => t !== 'pair' && t !== 'series'));   // series 도 app.js 가 그려요 (글 목록이 필요해서)   // pair 는 app.js 가 그려요
export const renders = t => RENDERED.has(t);

/* ───────── 모양 (테마색을 따라가요) ───────── */
const CSS = `
.ww{position:relative;padding:16px 18px;background:var(--card);border:1px solid var(--line);margin-bottom:16px;color:var(--tx);overflow:hidden}
.ww>.label{margin:0 0 12px;font:700 11px/1 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--pri)}
.ww .mut{color:var(--muted)}
.ww-ph{width:100%;height:100%;object-fit:cover;display:block}
.ww-prof{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px}
.ww-prof .pi{width:110px;height:110px;border-radius:50%;overflow:hidden;border:2px solid var(--pri);margin-bottom:6px;background:color-mix(in srgb,var(--pri) 15%,transparent)}
.ww-prof.square .pi{border-radius:14px}.ww-prof.wide .pi{width:100%;height:150px;border-radius:10px}
.ww-prof b{font-size:18px;color:var(--ink,var(--tx))}.ww-prof small{font:11px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:var(--muted)}
.ww-prof p{margin:6px 0 0;font-size:13px;line-height:1.7;color:var(--body,var(--tx))}
.ww-char{display:grid;grid-template-columns:110px 1fr;gap:14px;align-items:start}
.ww-char .pi{aspect-ratio:3/4;border-radius:8px;overflow:hidden;background:color-mix(in srgb,var(--pri) 15%,transparent)}
.ww-char h4{margin:0;font-size:19px;color:var(--ink,var(--tx))}.ww-char .en{font:11px 'IBM Plex Mono',monospace;letter-spacing:.14em;color:var(--muted);margin:2px 0 8px}
.ww-tags{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}.ww-tags i{font-style:normal;font-size:11px;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--pri) 20%,transparent);color:var(--pri)}
.ww-rows{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0;font-size:13px}.ww-rows dt{color:var(--muted);font-size:12px}.ww-rows dd{margin:0}
.ww-char q,.ww-q{display:block;margin-top:10px;font-style:italic;color:var(--pri);font-size:13px}
@media(max-width:420px){.ww-char{grid-template-columns:1fr}.ww-char .pi{width:120px}}
.ww-qa .who{display:flex;justify-content:space-between;margin-bottom:10px}
.ww-qa .who span{display:flex;align-items:center;gap:6px;font-weight:700;font-size:13px}
.ww-av{width:30px;height:30px;border-radius:50%;overflow:hidden;flex:none;background:color-mix(in srgb,var(--pri) 25%,transparent);display:inline-grid;place-items:center;font-size:12px}
.ww-qa .q{margin:14px 0 8px;font-weight:700;font-size:13px;color:var(--pri)}
.ww-bub{display:flex;gap:8px;margin:6px 0;align-items:flex-end}.ww-bub.r{flex-direction:row-reverse}
.ww-bub p{margin:0;max-width:78%;padding:8px 12px;border-radius:14px 14px 14px 4px;background:color-mix(in srgb,var(--tx) 8%,transparent);font-size:13px;line-height:1.6;white-space:pre-wrap}
.ww-bub.r p{border-radius:14px 14px 4px 14px;background:color-mix(in srgb,var(--pri) 30%,transparent)}
.ww-bub.n{justify-content:center}.ww-bub.n p{background:none;font-size:12px;color:var(--muted);text-align:center;max-width:100%}
.ww-bub .nm{display:block;font-size:10px;color:var(--muted);margin-bottom:2px}
.ww-stat .nm{font-weight:700;margin-bottom:8px}
.ww-bar{margin:8px 0}.ww-bar .h{display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px}.ww-bar .h b{font:600 11px 'IBM Plex Mono',monospace}
.ww-bar .t{height:8px;border-radius:99px;background:color-mix(in srgb,var(--tx) 10%,transparent);overflow:hidden}
.ww-bar .t i{display:block;height:100%;border-radius:inherit;background:var(--bc,var(--pri));transition:width 1s ease}
.ww-phone{padding:0;border-radius:26px;max-width:300px;margin-inline:auto;aspect-ratio:9/16;background:#111 center/cover;color:#fff;display:flex;flex-direction:column;align-items:center;padding:34px 12px 16px!important}
.ww-phone::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.55));pointer-events:none}
.ww-phone>*{position:relative}
.ww-phone .pd{font-size:12px;opacity:.85}.ww-phone .pt{font:300 54px/1 'Pretendard Variable',sans-serif;letter-spacing:-.02em;margin:4px 0 18px}
.ww-noti{width:100%;margin:5px 0;padding:10px 12px;border-radius:16px;background:rgba(255,255,255,.18);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);font-size:12px;line-height:1.45}
.ww-noti .a{display:flex;justify-content:space-between;font-size:10px;letter-spacing:.06em;opacity:.8;margin-bottom:2px}.ww-noti b{display:block}
.ww-tl{list-style:none;margin:0;padding:0 0 0 14px;border-left:2px solid color-mix(in srgb,var(--pri) 50%,transparent)}
.ww-tl li{position:relative;margin:0 0 14px}.ww-tl li::before{content:"";position:absolute;left:-20px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--pri);box-shadow:0 0 0 3px var(--card)}
.ww-tl .w{font:600 11px 'IBM Plex Mono',monospace;color:var(--pri)}.ww-tl b{display:block;font-size:14px}.ww-tl p{margin:2px 0 0;font-size:12.5px;color:var(--body,var(--tx));white-space:pre-wrap}
.ww-todo{list-style:none;margin:0;padding:0}.ww-todo li{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px dashed color-mix(in srgb,var(--pri) 25%,transparent);font-size:14px}
.ww-todo .cb{width:18px;height:18px;border:1.5px solid var(--pri);border-radius:5px;flex:none;display:grid;place-items:center;font-size:12px;color:var(--card)}
.ww-todo li.on .cb{background:var(--pri)}.ww-todo li.on span{text-decoration:line-through;opacity:.55}
.ww-todo.mine li{cursor:pointer}
.ww-cal .ch{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font:700 13px 'IBM Plex Mono',monospace}
.ww-cal .ch button{border:0;background:none;color:var(--tx);font-size:16px;cursor:pointer;padding:2px 8px}
.ww-cal .g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.ww-cal .g>span{font-size:10px;color:var(--muted);padding:2px 0}
.ww-cal .g>i{position:relative;font-style:normal;font-size:12px;padding:6px 0 10px;border-radius:6px;min-height:30px}
.ww-cal .g>i.o{opacity:.25}.ww-cal .g>i.td{outline:1.5px solid var(--pri)}
.ww-cal .g>i em{position:absolute;left:50%;bottom:0;translate:-50% 0;font-style:normal;font-size:10px;line-height:1}
.ww-cal .g>i em.dot{width:5px;height:5px;border-radius:50%;background:var(--pri);bottom:3px}
.ww-cal .g>i.rg{background:color-mix(in srgb,var(--rc,var(--pri)) 22%,transparent);border-radius:0}
.ww-cal.mine .g>i:not(.o){cursor:pointer}
.ww-cal .rl{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:8px;font-size:11px;color:var(--muted)}.ww-cal .rl i{display:inline-block;width:10px;height:4px;border-radius:2px;margin-right:4px;vertical-align:middle;background:var(--rc,var(--pri))}
.ww-cal .memo{margin:8px 0 0;font-size:12px;color:var(--body,var(--tx));min-height:1em}
.ww-hb .gr{display:grid;gap:3px;align-items:center;font-size:11px}
.ww-hb .hd{text-align:center;color:var(--muted);font-size:9px;line-height:1.2}.ww-hb .hd i{display:block;font-style:normal;font-size:10px;color:var(--tx)}
.ww-hb .hn{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:6px}
.ww-hb .hc{aspect-ratio:1;border-radius:4px;background:color-mix(in srgb,var(--tx) 8%,transparent);display:grid;place-items:center;font-size:12px;color:var(--pri)}
.ww-hb.ci .hc{border-radius:50%}.ww-hb .hc.on{background:color-mix(in srgb,var(--pri) 30%,transparent)}
.ww-hb.mine .hc{cursor:pointer}
.ww-hb .rate{margin-top:8px;font-size:11px;color:var(--muted)}
.ww-dy{list-style:none;margin:0;padding:0}.ww-dy li{display:grid;grid-template-columns:auto auto 1fr;gap:8px;align-items:baseline;padding:6px 0;border-bottom:1px dashed color-mix(in srgb,var(--pri) 25%,transparent);font-size:13px}
.ww-dy .d{font:11px 'IBM Plex Mono',monospace;color:var(--muted)}
.ww-dy-in{display:flex;gap:6px;margin-top:10px}.ww-dy-in input{flex:1;min-width:0;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--tx);font:13px 'Pretendard Variable',sans-serif}
.ww-dy-in input.mo{flex:none;width:46px;text-align:center}.ww-dy-in button{border:0;border-radius:8px;padding:0 12px;background:var(--pri);color:var(--card);font-weight:700;cursor:pointer}
.ww-pg{display:flex;gap:10px;align-items:center;margin:10px 0}.ww-pg .cv{width:42px;height:58px;border-radius:4px;overflow:hidden;flex:none;background:color-mix(in srgb,var(--pri) 20%,transparent)}
.ww-pg .in{flex:1;min-width:0}.ww-pg b{font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ww-pg .k{font-size:10px;color:var(--muted);letter-spacing:.08em}
.ww-dd{display:flex;justify-content:space-between;align-items:baseline;padding:8px 0;border-bottom:1px dashed color-mix(in srgb,var(--pri) 25%,transparent)}
.ww-dd b{font:700 20px 'IBM Plex Mono',monospace;color:var(--pri)}.ww-dd span{font-size:13px}.ww-dd small{display:block;font-size:10px;color:var(--muted)}
.ww-clk{text-align:center}.ww-clk .t{font:600 40px/1.1 'IBM Plex Mono',monospace;letter-spacing:.04em;color:var(--ink,var(--tx))}.ww-clk .t small{font-size:.45em;margin-left:4px;color:var(--muted)}
.ww-clk .d{font-size:11px;letter-spacing:.16em;color:var(--muted);margin-top:4px}
.ww-clk.minimal .t{font:200 46px/1 'Pretendard Variable',sans-serif;letter-spacing:-.02em}
.ww-clk svg{width:150px;height:150px}
.ww-clk .cities{display:grid;gap:6px;text-align:left}.ww-clk .cities div{display:flex;justify-content:space-between;font-size:13px;border-bottom:1px dashed var(--line);padding:4px 0}.ww-clk .cities b{font:600 15px 'IBM Plex Mono',monospace}
.ww-clk .flip{display:inline-flex;gap:6px}.ww-clk .flip span{display:inline-block;min-width:1.15em;padding:6px 4px;border-radius:6px;background:#141414;color:#f4f4f4;font:700 38px/1 'IBM Plex Mono',monospace;box-shadow:inset 0 -2px 0 rgba(255,255,255,.08),0 2px 0 #000;position:relative}
.ww-clk .flip span::after{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(0,0,0,.6)}
.ww-wx .card{display:flex;align-items:center;gap:14px}.ww-wx .ic{font-size:42px;line-height:1}.ww-wx .tp{font:600 32px 'IBM Plex Mono',monospace}.ww-wx .k{font-size:12px;color:var(--muted)}
.ww-wx .pill{display:flex;align-items:center;gap:8px;font-size:14px}.ww-wx .pill b{font-family:'IBM Plex Mono',monospace}
.ww-wx .fc{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px;text-align:center;font-size:11px}.ww-wx .fc span{display:block;color:var(--muted)}.ww-wx .fc i{font-style:normal;font-size:20px;display:block;margin:2px 0}
.ww-tk{padding:0!important;overflow:hidden;white-space:nowrap;background:var(--tkb,var(--pri));color:var(--tkc,var(--card))}
.ww-tk .run{display:inline-block;padding:9px 0;font:600 13px 'IBM Plex Mono',monospace;letter-spacing:.12em;animation:wwTk var(--tks,18s) linear infinite}
.ww-tk .run span{padding-right:3em}
@keyframes wwTk{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.ww-qt.big blockquote{position:relative;margin:0;padding:6px 0 0 40px;font-size:15px;line-height:1.8}.ww-qt.big blockquote::before{content:"\\201C";position:absolute;left:0;top:-10px;font:700 56px/1 Georgia,serif;color:var(--pri)}
.ww-qt.line blockquote{margin:0;padding-left:14px;border-left:3px solid var(--pri);font-style:italic;line-height:1.8}
.ww-qt.center blockquote{margin:0;text-align:center;font-size:13px;line-height:1.9;letter-spacing:.02em}
.ww-qt cite{display:block;margin-top:8px;font-size:11px;color:var(--muted);font-style:normal;text-align:right}
.ww-im{padding:0!important}.ww-im>.label{padding:14px 16px 0}.ww-im .fr{overflow:hidden}.ww-im img{display:block;width:100%;height:auto}
.ww-im .fr.fx img{height:100%;object-fit:cover}.ww-im.contain .fr.fx img{object-fit:contain}
.ww-im .cp{padding:10px 16px 14px}.ww-im .cp b{display:block;font-size:14px}.ww-im .cp span{font-size:12px;color:var(--muted)}
.ww-nb{display:flex;flex-wrap:wrap;gap:12px}.ww-nb a{display:flex;flex-direction:column;align-items:center;gap:4px;width:64px;text-decoration:none;color:inherit;font-size:11px;text-align:center}
.ww-nb .ww-av{width:52px;height:52px;border:2px solid var(--pri)}
.ww-ln{list-style:none;margin:0;padding:0}.ww-ln a{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px dashed color-mix(in srgb,var(--pri) 25%,transparent);text-decoration:none;color:inherit;font-size:14px}
.ww-ln a::after{content:"↗";margin-left:auto;color:var(--muted);font-size:12px}
.ww-cn.row{display:flex;justify-content:space-around;text-align:center}.ww-cn span{display:block;font:10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--muted)}.ww-cn b{font:700 24px 'IBM Plex Mono',monospace;color:var(--ink,var(--tx))}
.ww-cn.big{text-align:center}.ww-cn.big b{font-size:44px;display:block}
.ww-cn.odo{display:flex;justify-content:center;gap:3px}.ww-cn.odo i{font-style:normal;padding:6px 7px;background:#111;color:#f5f5f5;border-radius:4px;font:700 22px 'IBM Plex Mono',monospace}
.ww-st{display:flex;justify-content:space-around}.ww-st button{display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;color:var(--tx);cursor:pointer;font-size:24px;padding:4px 8px;border-radius:10px;transition:transform .15s}
.ww-st button:active{transform:scale(1.25)}.ww-st button b{font:600 12px 'IBM Plex Mono',monospace}.ww-st button.did{background:color-mix(in srgb,var(--pri) 18%,transparent)}
.ww-tx h4{margin:0 0 6px;font-size:16px;color:var(--ink,var(--tx))}.ww-tx p{margin:0;font-size:13.5px;line-height:1.8;color:var(--body,var(--tx));white-space:pre-wrap}
/* 설정 창 */
.wf-list{display:flex;flex-direction:column;gap:8px;margin:0 0 8px}
.wf-row{position:relative;display:grid;gap:6px;padding:10px 38px 10px 10px;border:1px solid #e3dfd8;border-radius:10px;background:#fff}
.wf-row .ll-f{margin:0}.wf-row .ll-f textarea{min-height:60px;font:14px/1.5 'Pretendard Variable',sans-serif}
.wf-row .wf-x{position:absolute;right:6px;top:6px;width:26px;height:26px;border:0;border-radius:50%;background:#eee;cursor:pointer}
.wf-row .wf-up{position:absolute;right:6px;top:36px;width:26px;height:26px;border:0;border-radius:50%;background:#f4f4f4;cursor:pointer}
.wf-img{display:flex;align-items:center;gap:8px}.wf-img img{width:52px;height:52px;object-fit:cover;border-radius:8px;border:1px solid #ddd}
.wf-modal>.ll-sheet{padding:0!important;max-width:640px;width:100%;max-height:90vh;display:flex;flex-direction:column}
.wf-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(127,127,127,.25);background:inherit}
.wf-head span{flex:1;font:12px 'IBM Plex Mono',monospace;letter-spacing:.12em;opacity:.7}.wf-head span b{font-family:'Pretendard Variable',sans-serif;letter-spacing:0;opacity:1;margin-right:4px}
.wf-close{width:34px;height:34px;border:1px solid rgba(127,127,127,.35)!important;border-radius:50%!important;background:none!important;color:inherit!important;cursor:pointer;padding:0!important}
.wf-ok{padding:9px 16px!important;border:1px solid rgba(127,127,127,.45)!important;border-radius:999px!important;background:transparent!important;color:inherit!important;font:600 13px 'Pretendard Variable',sans-serif!important;cursor:pointer}
.wf-ok:hover{background:#b9a6ff!important;color:#111!important}
.wf-body{padding:16px 18px 22px;overflow-y:auto}
.wf-geo{display:flex;gap:6px;margin:-6px 0 14px}.wf-geo span{font-size:12px;color:#888;align-self:center}
/* 연표 모양 */
.ww-tl li{display:flex;gap:10px;align-items:flex-start}.ww-tl li>div{flex:1;min-width:0}
.ww-tl li>img{width:64px;height:64px;object-fit:cover;border-radius:6px;flex:none}
.ww-tl li.hl::before{background:#fff;box-shadow:0 0 0 3px var(--pri),0 0 12px var(--pri)}.ww-tl li.hl b{color:var(--pri)}
.ww-tl.tl-card{border:0;padding:0;display:grid;gap:12px}.ww-tl.tl-card li{display:block;margin:0;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:color-mix(in srgb,var(--pri) 5%,transparent)}
.ww-tl.tl-card li::before{display:none}.ww-tl.tl-card li>img{width:100%;height:auto;aspect-ratio:16/9;border-radius:0}.ww-tl.tl-card li>div{padding:10px 12px}
.ww-tl.tl-card li.hl{border-color:var(--pri);box-shadow:0 0 0 1px var(--pri)}
.ww-tl.tl-zig{border:0;padding:0;position:relative}.ww-tl.tl-zig::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:color-mix(in srgb,var(--pri) 50%,transparent)}
.ww-tl.tl-zig li{width:calc(50% - 16px);flex-direction:column;gap:6px}.ww-tl.tl-zig li>img{width:100%;height:auto;aspect-ratio:4/3}
.ww-tl.tl-zig li:nth-child(odd){margin-right:auto;text-align:right;align-items:flex-end}.ww-tl.tl-zig li:nth-child(even){margin-left:auto}
.ww-tl.tl-zig li::before{left:auto;right:-21px}.ww-tl.tl-zig li:nth-child(even)::before{right:auto;left:-21px}
.ww-tl.tl-h{display:flex;gap:12px;overflow-x:auto;border:0;padding:16px 0 6px;scroll-snap-type:x mandatory;border-top:2px solid color-mix(in srgb,var(--pri) 50%,transparent)}
.ww-tl.tl-h li{flex:0 0 min(200px,70%);flex-direction:column;margin:0;scroll-snap-align:start}.ww-tl.tl-h li::before{left:0;top:-22px}.ww-tl.tl-h li>img{width:100%;height:auto;aspect-ratio:4/3}
/* 페어 소개 카드 */
.ww-pc{text-align:center}
.ww-pc .hd{margin:0 0 14px}.ww-pc .k{font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.25em;color:var(--pri)}
.ww-pc h3{margin:4px 0 2px;font-size:22px;color:var(--ink,var(--tx))}.ww-pc .hd em{font:italic 12px 'Noto Serif KR',serif;color:var(--muted)}
.ww-pc .duo{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:start}
.ww-pc .pp{min-width:0}.ww-pc .ph{width:min(120px,100%);aspect-ratio:3/4;margin:0 auto 8px;border-radius:10px;overflow:hidden;background:color-mix(in srgb,var(--pri) 15%,transparent);box-shadow:0 0 0 1px var(--line)}
.ww-pc .ph img{width:100%;height:100%;object-fit:cover;display:block}
.ww-pc .pp b{display:block;font-size:15px;color:var(--ink,var(--tx))}.ww-pc .pp em{display:block;font:11px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:var(--muted);font-style:normal;margin-top:2px}
.ww-pc .pp ul{list-style:none;margin:8px 0 0;padding:0;font-size:12px;color:var(--body,var(--tx))}.ww-pc .pp li{padding:2px 0}
.ww-pc .pp q{display:block;margin-top:8px;font-size:12px;font-style:italic;color:var(--pri)}
.ww-pc .mid{align-self:center;display:flex;flex-direction:column;align-items:center;gap:4px;padding-top:20px}.ww-pc .mid i{font-style:normal;color:var(--pri);font-size:20px;animation:wwBeat 1.6s ease-in-out infinite}
.ww-pc .mid b{font:600 11px 'IBM Plex Mono',monospace;color:var(--pri);white-space:nowrap}
@keyframes wwBeat{0%,100%{transform:scale(1)}15%{transform:scale(1.25)}30%{transform:scale(1)}}
.ww-pc .rl{margin:14px 0 0;padding:10px 0 0;border-top:1px dashed var(--line);display:flex;flex-direction:column;gap:3px}.ww-pc .rl span{font-size:13px;font-weight:600}.ww-pc .rl small{font:500 10.5px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:var(--muted)}
.ww-pc .ww-tags{justify-content:center;margin:10px 0 0}
.ww-pc .cv{margin:0 0 14px;border-radius:10px;overflow:hidden}.ww-pc .cv img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}
.ww-pc.pc-poster .ph{width:min(72px,100%);aspect-ratio:1;border-radius:50%}
.ww-pc.pc-ticket{position:relative;padding:16px 14px;border:1px solid var(--pri);border-radius:12px;background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--pri) 6%,transparent) 0 8px,transparent 8px 16px)}
.ww-pc.pc-ticket::before,.ww-pc.pc-ticket::after{content:"";position:absolute;top:50%;width:18px;height:18px;margin-top:-9px;border-radius:50%;background:var(--bg);border:1px solid var(--pri)}
.ww-pc.pc-ticket::before{left:-10px;clip-path:inset(0 0 0 50%)}.ww-pc.pc-ticket::after{right:-10px;clip-path:inset(0 50% 0 0)}
.ww-pc.pc-ticket .rl{border-top-style:dashed;border-top-color:var(--pri)}
`;
function css(){ if ($('#ll-widgets-css')) return; const s = document.createElement('style'); s.id = 'll-widgets-css'; s.textContent = CSS; document.head.prepend(s); }

/* ───────── 방문자 · 발도장 (방문한 사람이 숫자를 하나씩 올려요) ───────── */
const db = () => getFirestore();
const ses = { get(k){ try{ return sessionStorage.getItem(k); }catch(e){ return null; } }, set(k){ try{ sessionStorage.setItem(k, '1'); }catch(e){} } };
const loc = { get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k){ try{ localStorage.setItem(k, '1'); }catch(e){} } };
let visitP = null;
function countVisit(H, isOwner){
  if (visitP) return visitP;
  const today = ymd(new Date()), ref = doc(db(), 'homes', H, 'stats', 'visit');
  visitP = (async () => {
    let s = await getDoc(ref).catch(() => null), v = s && s.exists() ? s.data() : null;
    if (!isOwner && !ses.get('llv-' + H)){
      try{
        if (!v) await setDoc(ref, { total: 1, d: { [today]: 1 } });
        else await updateDoc(ref, { total: increment(1), ['d.' + today]: increment(1) });
        ses.set('llv-' + H);
        v = v ? { ...v, total: (v.total || 0) + 1, d: { ...(v.d || {}), [today]: ((v.d || {})[today] || 0) + 1 } } : { total: 1, d: { [today]: 1 } };
      }catch(e){ console.warn('방문자 수를 못 올렸어요', e); }
    }
    return { today: (v && v.d && v.d[today]) || 0, total: (v && v.total) || 0 };
  })();
  return visitP;
}

/* ───────── 날씨 ───────── */
const WX = { 0: ['☀️', '맑음'], 1: ['🌤', '대체로 맑음'], 2: ['⛅', '구름 조금'], 3: ['☁️', '흐림'], 45: ['🌫', '안개'], 48: ['🌫', '안개'], 51: ['🌦', '이슬비'], 53: ['🌦', '이슬비'], 55: ['🌦', '이슬비'],
  61: ['🌧', '비'], 63: ['🌧', '비'], 65: ['🌧', '많은 비'], 66: ['🌧', '어는 비'], 67: ['🌧', '어는 비'], 71: ['🌨', '눈'], 73: ['🌨', '눈'], 75: ['❄️', '많은 눈'], 77: ['🌨', '싸락눈'],
  80: ['🌦', '소나기'], 81: ['🌧', '소나기'], 82: ['⛈', '센 소나기'], 85: ['🌨', '눈 소나기'], 86: ['🌨', '눈 소나기'], 95: ['⛈', '뇌우'], 96: ['⛈', '뇌우'], 99: ['⛈', '뇌우'] };
const wxI = (c, day = true) => { const x = WX[c] || ['🌡', '']; return c === 0 && !day ? ['🌙', '맑은 밤'] : x; };
const wxCache = {};
function wxGet(lat, lon){
  const k = (+lat).toFixed(2) + ',' + (+lon).toFixed(2);
  if (!wxCache[k]) wxCache[k] = fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5').then(r => r.json());
  return wxCache[k];
}

/* ───────── 그리기 ───────── */
const av = (p, fb) => '<span class="ww-av">' + (p && p.img ? '<img class="ww-ph" src="' + esc(p.img) + '" alt="">' : esc(fb || [...((p && p.name) || '?')][0])) + '</span>';
const timers = new Set();
const every = (el, ms, fn) => { fn(); const t = setInterval(() => { if (!el.isConnected){ clearInterval(t); timers.delete(t); return; } fn(); }, ms); timers.add(t); };
const dday = (date, yearly) => {
  if (!date) return null;
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  let d = new Date(date + 'T00:00:00');
  if (yearly){ d.setFullYear(t0.getFullYear()); if (d < t0) d.setFullYear(t0.getFullYear() + 1); }
  const n = Math.round((d - t0) / 86400000);
  return n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + (-n);
};

// ctx: { isOwner, handle, save(), rerender(), toast }
export function render(w, el, ctx){
  css();
  const L = w.label ? '<p class="label">' + esc(w.label) + '</p>' : '';
  el.className = 'side ww wt-' + w.t;
  const t = w.t;
  if (t === 'profile'){
    el.innerHTML = L + '<div class="ww-prof ' + esc(w.shape || 'circle') + '"><div class="pi">' + (w.img ? '<img class="ww-ph" src="' + esc(w.img) + '" alt="">' : '') + '</div><b>' + esc(w.name) + '</b>' + (w.sub ? '<small>' + esc(w.sub) + '</small>' : '') + (w.bio ? '<p>' + br(w.bio) + '</p>' : '') + '</div>';
  } else if (t === 'char'){
    const tags = String(w.tags || '').split(',').map(s => s.trim()).filter(Boolean);
    el.innerHTML = L + '<div class="ww-char"><div class="pi">' + (w.img ? '<img class="ww-ph" src="' + esc(w.img) + '" alt="">' : '') + '</div><div><h4>' + esc(w.name) + '</h4>' + (w.en ? '<div class="en">' + esc(w.en) + '</div>' : '') +
      (tags.length ? '<div class="ww-tags">' + tags.map(x => '<i>#' + esc(x) + '</i>').join('') + '</div>' : '') +
      '<dl class="ww-rows">' + (w.rows || []).filter(r => r.k || r.v).map(r => '<dt>' + esc(r.k) + '</dt><dd>' + esc(r.v) + '</dd>').join('') + '</dl>' + (w.quote ? '<q>' + esc(w.quote) + '</q>' : '') + '</div></div>';
  } else if (t === 'pairqa'){
    el.innerHTML = L + '<div class="ww-qa"><div class="who"><span>' + av(w.a) + esc(w.a?.name) + '</span><span>' + esc(w.b?.name) + av(w.b) + '</span></div>' +
      (w.qs || []).map(q => '<p class="q">Q. ' + esc(q.q) + '</p>' + (q.a ? '<div class="ww-bub">' + av(w.a) + '<p>' + esc(q.a) + '</p></div>' : '') + (q.b ? '<div class="ww-bub r">' + av(w.b) + '<p>' + esc(q.b) + '</p></div>' : '')).join('') + '</div>';
  } else if (t === 'stat'){
    el.innerHTML = L + '<div class="ww-stat">' + (w.name ? '<div class="nm">' + esc(w.name) + '</div>' : '') + (w.bars || []).map(b => {
      const mx = +b.max || 100, v = clamp(+b.v || 0, 0, mx);
      return '<div class="ww-bar"><div class="h"><span>' + esc(b.n) + '</span><b>' + v + ' / ' + mx + '</b></div><div class="t"><i style="width:0;' + (b.c ? '--bc:' + esc(b.c) : '') + '" data-w="' + (v / mx * 100).toFixed(1) + '"></i></div></div>';
    }).join('') + (w.note ? '<p class="mut" style="font-size:11px;margin:8px 0 0">' + esc(w.note) + '</p>' : '') + '</div>';
    requestAnimationFrame(() => setTimeout(() => el.querySelectorAll('[data-w]').forEach(i => i.style.width = i.dataset.w + '%'), 60));
  } else if (t === 'chat'){
    el.innerHTML = L + (w.lines || []).filter(x => x.t).map(x => x.w === 'n' ? '<div class="ww-bub n"><p>' + esc(x.t) + '</p></div>'
      : '<div class="ww-bub' + (x.w === 'b' ? ' r' : '') + '">' + av(x.w === 'b' ? w.b : w.a) + '<p><span class="nm">' + esc((x.w === 'b' ? w.b : w.a)?.name) + '</span>' + esc(x.t) + '</p></div>').join('');
  } else if (t === 'phone'){
    el.className += ' ww-phone'; if (w.wall) el.style.backgroundImage = 'url("' + w.wall + '")';
    el.innerHTML = (w.label ? '<p class="label" style="color:#fff;opacity:.8">' + esc(w.label) + '</p>' : '') + '<div class="pd"></div><div class="pt"></div>' +
      (w.notis || []).filter(n => n.title || n.t).map(n => '<div class="ww-noti"><div class="a"><span>' + esc(n.app || 'MESSAGE') + '</span><span>' + esc(n.ago || '지금') + '</span></div><b>' + esc(n.title) + '</b>' + br(n.t) + '</div>').join('');
    every(el, 15000, () => { const d = new Date(); $('.pt', el).textContent = w.time || (d.getHours() + ':' + pad(d.getMinutes())); $('.pd', el).textContent = w.date || ((d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일'); });
  } else if (t === 'tl'){
    let items = (w.items || []).filter(x => x.title || x.when); if (w.rev) items = items.slice().reverse();
    const st = ['card', 'zig', 'h'].includes(w.style) ? w.style : 'line';
    el.innerHTML = L + '<ul class="ww-tl tl-' + st + '">' + items.map(x => '<li' + (x.hl ? ' class="hl"' : '') + '>' + (x.img ? '<img class="ww-ph" src="' + esc(x.img) + '" alt="" loading="lazy">' : '') + '<div><span class="w">' + esc(x.when) + '</span><b>' + esc(x.title) + '</b>' + (x.t ? '<p>' + esc(x.t) + '</p>' : '') + '</div></li>').join('') + '</ul>';
  } else if (t === 'pcard'){
    const st = ['poster', 'ticket'].includes(w.style) ? w.style : 'split';
    const tags = String(w.tags || '').split(',').map(x => x.trim()).filter(Boolean);
    let dd = '';
    if (w.since){ const n = Math.floor((new Date(new Date().toDateString()) - new Date(w.since + 'T00:00:00')) / 864e5) + 1; if (n > 0) dd = 'D+' + n; }
    const who = q => { q = q || {}; const info = String(q.info || '').split('\n').map(x => x.trim()).filter(Boolean);
      return '<div class="pp">' + '<div class="ph">' + (q.img ? '<img class="ww-ph" src="' + esc(q.img) + '" alt="">' : '') + '</div><b>' + esc(q.name) + '</b>' + (q.en ? '<em>' + esc(q.en) + '</em>' : '') +
        (info.length ? '<ul>' + info.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + (q.line ? '<q>' + esc(q.line) + '</q>' : '') + '</div>'; };
    el.innerHTML = L + '<div class="ww-pc pc-' + st + '">' + (st === 'poster' && w.cover ? '<div class="cv"><img class="ww-ph" src="' + esc(w.cover) + '" alt=""></div>' : '') +
      (w.title || w.en ? '<div class="hd"><span class="k">PAIR</span>' + (w.title ? '<h3>' + esc(w.title) + '</h3>' : '') + (w.en ? '<em>' + esc(w.en) + '</em>' : '') + '</div>' : '') +
      '<div class="duo">' + who(w.a) + '<div class="mid"><i>♥</i>' + (dd ? '<b>' + dd + '</b>' : '') + '</div>' + who(w.b) + '</div>' +
      (w.rel || w.since ? '<div class="rl">' + (w.rel ? '<span>' + esc(w.rel) + '</span>' : '') + (w.since ? '<small>SINCE ' + esc(w.since.replace(/-/g, '.')) + (dd ? ' · ' + dd : '') + '</small>' : '') + '</div>' : '') +
      (tags.length ? '<div class="ww-tags">' + tags.map(x => '<i>#' + esc(x) + '</i>').join('') + '</div>' : '') + '</div>';
  } else if (t === 'todo'){
    const items = (w.items || []).map((x, i) => ({ ...x, i })).filter(x => x.t && !(w.hideDone && x.done && !ctx.isOwner));
    el.innerHTML = L + '<ul class="ww-todo' + (ctx.isOwner ? ' mine' : '') + '">' + items.map(x => '<li data-ti="' + x.i + '"' + (x.done ? ' class="on"' : '') + '><i class="cb">' + (x.done ? '✓' : '') + '</i><span>' + esc(x.t) + '</span></li>').join('') + '</ul>';
    if (ctx.isOwner) el.querySelectorAll('[data-ti]').forEach(li => li.onclick = () => { const it = w.items[+li.dataset.ti]; it.done = !it.done; li.classList.toggle('on', it.done); $('.cb', li).textContent = it.done ? '✓' : ''; ctx.save(); });
  } else if (t === 'cal'){
    let cur = new Date(); cur.setDate(1);
    const draw = () => {
      const y = cur.getFullYear(), m = cur.getMonth(), st = +w.start || 0;
      const first = new Date(y, m, 1), off = (first.getDay() - st + 7) % 7, days = new Date(y, m + 1, 0).getDate(), today = ymd(new Date());
      const marks = Object.fromEntries((w.marks || []).filter(x => x.d).map(x => [x.d, x]));
      const cells = [];
      for (let i = 0; i < 42; i++){
        const d = new Date(y, m, 1 - off + i), k = ymd(d); if (i >= 35 && d.getMonth() !== m) break;
        const rg = (w.ranges || []).find(r => r.from && r.to && k >= r.from && k <= r.to), mk = marks[k];
        cells.push('<i data-d="' + k + '" class="' + (d.getMonth() !== m ? 'o ' : '') + (k === today ? 'td ' : '') + (rg ? 'rg' : '') + '"' + (rg && rg.c ? ' style="--rc:' + esc(rg.c) + '"' : '') + (mk && mk.note ? ' title="' + esc(mk.note) + '"' : '') + '>' + d.getDate() +
          (mk ? (mk.e ? '<em>' + esc(mk.e) + '</em>' : '<em class="dot"></em>') : '') + '</i>');
      }
      const hd = Array.from({ length: 7 }, (_, i) => '<span>' + WD[(i + st) % 7] + '</span>').join('');
      el.innerHTML = L + '<div class="ww-cal' + (ctx.isOwner ? ' mine' : '') + '"><div class="ch"><button type="button" data-mv="-1" aria-label="이전 달">‹</button><span>' + y + '. ' + pad(m + 1) + '</span><button type="button" data-mv="1" aria-label="다음 달">›</button></div><div class="g">' + hd + cells.join('') + '</div>' +
        ((w.ranges || []).some(r => r.n) ? '<div class="rl">' + w.ranges.filter(r => r.n).map(r => '<span><i style="--rc:' + esc(r.c || '') + '"></i>' + esc(r.n) + '</span>').join('') + '</div>' : '') + '<p class="memo"></p></div>';
      el.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { cur.setMonth(cur.getMonth() + +b.dataset.mv); draw(); });
      el.querySelectorAll('[data-d]').forEach(c => c.onclick = () => {
        const k = c.dataset.d, mk = (w.marks || []).find(x => x.d === k);
        $('.memo', el).textContent = mk && mk.note ? k.slice(5).replace('-', '/') + ' · ' + mk.note : '';
        if (!ctx.isOwner || c.classList.contains('o')) return;
        const v = prompt(k + ' — 표시할 이모지와 메모 (예: 🎂 생일). 비우면 표시를 지워요', mk ? ((mk.e || '') + ' ' + (mk.note || '')).trim() : '');
        if (v == null) return;
        w.marks = (w.marks || []).filter(x => x.d !== k);
        if (v.trim()){ const [first, ...rest] = v.trim().split(/\s+/); const isE = /\p{Extended_Pictographic}/u.test(first) && [...first].length <= 3; w.marks.push({ d: k, e: isE ? first : '', note: isE ? rest.join(' ') : v.trim() }); }
        ctx.save(); draw();
      });
    };
    draw();
  } else if (t === 'habit'){
    const n = +w.days || 7, ds = Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; });
    const fill = w.mode === 'emo' ? esc(w.emo || '💛') : w.mode === 'ci' ? '●' : '■';
    const hs = (w.habits || []).filter(h => h.n);
    el.innerHTML = L + '<div class="ww-hb ' + esc(w.mode || 'sq') + (ctx.isOwner ? ' mine' : '') + '"><div class="gr" style="grid-template-columns:minmax(60px,auto) repeat(' + n + ',1fr)"><span></span>' +
      ds.map(d => '<span class="hd">' + WD[d.getDay()] + '<i>' + d.getDate() + '</i></span>').join('') +
      hs.map((h, hi) => '<span class="hn">' + esc(h.n) + '</span>' + ds.map(d => { const k = ymd(d), on = h.m && h.m[k]; return '<span class="hc' + (on ? ' on' : '') + '" data-h="' + hi + '" data-k="' + k + '">' + (on ? fill : '') + '</span>'; }).join('')).join('') + '</div>' +
      (hs.length ? '<div class="rate">' + hs.map(h => esc(h.n) + ' ' + Math.round(ds.filter(d => h.m && h.m[ymd(d)]).length / n * 100) + '%').join(' · ') + '</div>' : '') + '</div>';
    if (ctx.isOwner) el.querySelectorAll('.hc').forEach(c => c.onclick = () => { const h = hs[+c.dataset.h]; h.m = h.m || {}; const k = c.dataset.k; if (h.m[k]) delete h.m[k]; else h.m[k] = 1; ctx.save(); render(w, el, ctx); });
  } else if (t === 'diary'){
    const es = (w.entries || []).filter(e => e.t).sort((a, b) => String(b.d).localeCompare(a.d)).slice(0, +w.n || 5);
    el.innerHTML = L + '<ul class="ww-dy">' + es.map(e => '<li><span class="d">' + esc(String(e.d || '').slice(5).replace('-', '.')) + '</span><span>' + esc(e.mood || '·') + '</span><span>' + esc(e.t) + '</span></li>').join('') + '</ul>' +
      (!es.length ? '<p class="mut" style="font-size:12px;margin:0">아직 일기가 없어요</p>' : '') +
      (ctx.isOwner ? '<div class="ww-dy-in"><input class="mo" placeholder="🙂" maxlength="4"><input class="tx" placeholder="오늘 한 줄" maxlength="80"><button type="button">쓰기</button></div>' : '');
    if (ctx.isOwner) $('.ww-dy-in button', el).onclick = () => {
      const tx = $('.ww-dy-in .tx', el).value.trim(); if (!tx) return;
      const today = ymd(new Date());
      w.entries = (w.entries || []).filter(e => e.d !== today); w.entries.push({ d: today, mood: $('.ww-dy-in .mo', el).value.trim(), t: tx });
      ctx.save(); render(w, el, ctx); ctx.toast('오늘 한 줄을 남겼어요');
    };
  } else if (t === 'prog'){
    el.innerHTML = L + (w.items || []).filter(x => x.title).map(x => {
      const tot = +x.total || 100, c = clamp(+x.cur || 0, 0, tot);
      return '<div class="ww-pg"><div class="cv">' + (x.img ? '<img class="ww-ph" src="' + esc(x.img) + '" alt="">' : '') + '</div><div class="in"><span class="k">' + esc(x.kind) + '</span><b>' + esc(x.title) + '</b>' +
        '<div class="ww-bar" style="margin:4px 0 0"><div class="h"><span></span><b>' + c + ' / ' + tot + ' · ' + Math.round(c / tot * 100) + '%</b></div><div class="t"><i style="width:' + (c / tot * 100).toFixed(1) + '%"></i></div></div></div></div>';
    }).join('');
  } else if (t === 'dday'){
    el.innerHTML = L + (w.items || []).filter(x => x.title || x.date).map(x => '<div class="ww-dd"><span>' + esc(x.title) + '<small>' + esc(x.date) + (x.yearly ? ' · 해마다' : '') + '</small></span><b>' + (dday(x.date, x.yearly) || '—') + '</b></div>').join('');
  } else if (t === 'clock'){
    el.innerHTML = L + '<div class="ww-clk ' + esc(w.style || 'digital') + '"></div>';
    const box = $('.ww-clk', el), st = w.style || 'digital';
    const hm = (d, s) => { let h = d.getHours(), ap = ''; if (w.h12){ ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; } return { h: pad(h), m: pad(d.getMinutes()), s: pad(d.getSeconds()), ap }; };
    const inTz = tz => { try{ return new Date(new Date().toLocaleString('en-US', { timeZone: tz })); }catch(e){ return new Date(); } };
    every(el, 1000, () => {
      const d = new Date(), x = hm(d);
      if (st === 'analog'){
        const a = (v, m) => v / m * 360, hA = a(d.getHours() % 12 + d.getMinutes() / 60, 12), mA = a(d.getMinutes() + d.getSeconds() / 60, 60), sA = a(d.getSeconds(), 60);
        const ticks = Array.from({ length: 12 }, (_, i) => '<line x1="50" y1="6" x2="50" y2="' + (i % 3 ? 10 : 13) + '" transform="rotate(' + i * 30 + ' 50 50)" stroke="currentColor" stroke-width="' + (i % 3 ? 1 : 2) + '"/>').join('');
        box.innerHTML = '<svg viewBox="0 0 100 100" style="color:var(--tx)"><circle cx="50" cy="50" r="47" fill="none" stroke="var(--line)" stroke-width="2"/>' + ticks +
          '<line x1="50" y1="50" x2="50" y2="27" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" transform="rotate(' + hA + ' 50 50)"/><line x1="50" y1="50" x2="50" y2="15" stroke="currentColor" stroke-width="2" stroke-linecap="round" transform="rotate(' + mA + ' 50 50)"/>' +
          (w.sec !== false ? '<line x1="50" y1="56" x2="50" y2="12" stroke="var(--pri)" stroke-width="1" transform="rotate(' + sA + ' 50 50)"/>' : '') + '<circle cx="50" cy="50" r="2.4" fill="var(--pri)"/></svg>';
      } else if (st === 'cities'){
        box.innerHTML = '<div class="cities">' + String(w.cities || '').split(',').map(s => s.trim()).filter(Boolean).map(s => { const [n, tz] = s.split('|'); const y = hm(inTz((tz || 'Asia/Seoul').trim())); return '<div><span>' + esc(n) + '</span><b>' + y.h + ':' + y.m + (y.ap ? ' ' + y.ap : '') + '</b></div>'; }).join('') + '</div>';
      } else if (st === 'flip'){
        const ds = (x.h + x.m + (w.sec !== false ? x.s : '')).split('');
        box.innerHTML = '<div class="flip">' + ds.map((c, i) => '<span>' + c + '</span>' + ((i === 1 || (i === 3 && ds.length > 4)) ? '<b style="font-size:30px;align-self:center">:</b>' : '')).join('') + '</div>' + (x.ap ? '<div class="d">' + x.ap + '</div>' : '');
      } else {
        box.innerHTML = '<div class="t">' + x.h + ':' + x.m + (w.sec !== false ? '<small>' + x.s + '</small>' : '') + (x.ap ? '<small>' + x.ap + '</small>' : '') + '</div>' +
          '<div class="d">' + d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()] + '</div>';
      }
    });
  } else if (t === 'weather'){
    el.innerHTML = L + '<div class="ww-wx"><p class="mut" style="font-size:12px;margin:0">날씨 불러오는 중…</p></div>';
    const box = $('.ww-wx', el), sk = w.skin || 'card';
    if (w.mode === 'mood'){
      box.innerHTML = sk === 'pill' ? '<div class="pill"><span>' + esc(w.mEmo) + '</span><b>' + esc(w.mTemp) + '</b><span>' + esc(w.mText) + '</span></div>'
        : '<div class="card"><span class="ic">' + esc(w.mEmo || '☁️') + '</span><div><div class="tp">' + esc(w.mTemp) + '</div><div class="k">' + esc(w.mText) + '</div></div></div>';
    } else {
      wxGet(w.lat ?? 37.57, w.lon ?? 126.98).then(d => {
        const c = d.current || {}, dy = d.daily || {}, [ic, k] = wxI(c.weather_code, c.is_day !== 0), T = v => Number.isFinite(+v) ? Math.round(+v) + '°' : '–';
        const card = '<div class="card"><span class="ic">' + ic + '</span><div><div class="tp">' + T(c.temperature_2m) + '</div><div class="k">' + esc(w.city) + ' · ' + k + '</div><div class="k">' + T((dy.temperature_2m_min || [])[0]) + ' / ' + T((dy.temperature_2m_max || [])[0]) + '</div></div></div>';
        if (sk === 'pill') box.innerHTML = '<div class="pill"><span>' + ic + '</span><b>' + T(c.temperature_2m) + '</b><span>' + k + '</span><span class="mut">' + esc(w.city) + '</span></div>';
        else if (sk === 'fc') box.innerHTML = card + '<div class="fc">' + (dy.time || []).slice(1, 5).map((tm, i) => '<div><span>' + WD[new Date(tm + 'T12:00').getDay()] + '</span><i>' + wxI((dy.weather_code || [])[i + 1])[0] + '</i>' + T((dy.temperature_2m_max || [])[i + 1]) + '</div>').join('') + '</div>';
        else box.innerHTML = card;
      }).catch(() => { box.innerHTML = '<p class="mut" style="font-size:12px;margin:0">날씨를 못 불러왔어요</p>'; });
    }
  } else if (t === 'ticker'){
    el.className += ' ww-tk';
    if (w.bg) el.style.setProperty('--tkb', w.bg); if (w.tc) el.style.setProperty('--tkc', w.tc);
    el.style.setProperty('--tks', clamp(+w.speed || 18, 3, 120) + 's');
    const one = '<span>' + esc(w.text) + '</span>';
    el.innerHTML = '<div class="run">' + one.repeat(4) + one.repeat(4) + '</div>';
  } else if (t === 'quote'){
    el.innerHTML = L + '<div class="ww-qt ' + esc(w.style || 'big') + '"><blockquote>' + br(w.text) + '</blockquote>' + (w.by ? '<cite>— ' + esc(w.by) + '</cite>' : '') + '</div>';
  } else if (t === 'img'){
    el.className += ' ww-im' + (w.fit === 'contain' ? ' contain' : '');
    const im = '<div class="fr' + (+w.h ? ' fx' : '') + '"' + (+w.h ? ' style="height:' + (+w.h) + 'px"' : '') + '>' + (w.img ? '<img src="' + esc(w.img) + '" alt="' + esc(w.title) + '" draggable="false">' : '<p class="mut" style="padding:30px;text-align:center;margin:0">이미지를 넣어 주세요</p>') + '</div>';
    el.innerHTML = L + (w.url ? '<a href="' + esc(w.url) + '" target="_blank" rel="noopener">' + im + '</a>' : im) + ((w.title || w.cap) ? '<div class="cp">' + (w.title ? '<b>' + esc(w.title) + '</b>' : '') + (w.cap ? '<span>' + esc(w.cap) + '</span>' : '') + '</div>' : '');
  } else if (t === 'nb'){
    el.innerHTML = L + '<div class="ww-nb">' + (w.items || []).filter(x => x.name || x.url).map(x => '<a href="' + esc(x.url || '#') + '" target="_blank" rel="noopener">' + av(x) + '<span>' + esc(x.name) + '</span></a>').join('') + '</div>';
  } else if (t === 'links'){
    el.innerHTML = L + '<ul class="ww-ln">' + (w.items || []).filter(x => x.url || x.name).map(x => '<li><a href="' + esc(x.url || '#') + '" target="_blank" rel="noopener">' + (x.ic ? '<span>' + esc(x.ic) + '</span>' : '') + '<span>' + esc(x.name || x.url) + '</span></a></li>').join('') + '</ul>';
  } else if (t === 'cnt'){
    const st = w.style || 'row';
    el.innerHTML = L + '<div class="ww-cn ' + st + '"><p class="mut" style="font-size:12px;margin:0">…</p></div>';
    countVisit(ctx.handle, ctx.isOwner).then(v => {
      const b = $('.ww-cn', el);
      b.innerHTML = st === 'big' ? '<span>TOTAL</span><b>' + v.total.toLocaleString() + '</b><span>TODAY ' + v.today + '</span>'
        : st === 'odo' ? String(v.total).padStart(6, '0').split('').map(c => '<i>' + c + '</i>').join('')
        : '<div><span>TODAY</span><b>' + v.today + '</b></div><div><span>TOTAL</span><b>' + v.total.toLocaleString() + '</b></div>';
    });
  } else if (t === 'stamp'){
    const kinds = String(w.kinds || '❤️,🐾,⭐,💧').split(',').map(s => s.trim()).filter(Boolean).slice(0, 4);
    const ref = doc(db(), 'homes', ctx.handle, 'stats', 'stamp_' + (w.id || 'x'));
    el.innerHTML = L + '<div class="ww-st">' + kinds.map((k, i) => '<button type="button" data-s="s' + i + '" title="도장 찍기">' + esc(k) + '<b>0</b></button>').join('') + '</div>';
    const paint = v => el.querySelectorAll('[data-s]').forEach(b => { $('b', b).textContent = (v && v[b.dataset.s]) || 0; b.classList.toggle('did', !!loc.get('lls-' + ctx.handle + '-' + w.id + '-' + b.dataset.s)); });
    let cur = {};
    getDoc(ref).then(s => { cur = s.exists() ? s.data() : {}; paint(cur); }).catch(() => {});
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      const k = b.dataset.s, key = 'lls-' + ctx.handle + '-' + w.id + '-' + k;
      if (loc.get(key)) return ctx.toast('이미 도장을 찍었어요');
      try{
        const s = await getDoc(ref);
        if (!s.exists()) await setDoc(ref, { [k]: 1 }); else await updateDoc(ref, { [k]: increment(1) });
        loc.set(key); cur[k] = (cur[k] || 0) + 1; paint(cur); ctx.toast('도장 쾅! ' + b.firstChild.textContent);
      }catch(e){ console.warn(e); ctx.toast('도장을 못 찍었어요'); }
    });
  } else if (t === 'text'){
    el.innerHTML = L + '<div class="ww-tx" style="text-align:' + esc(w.align || 'left') + '">' + (w.title ? '<h4>' + esc(w.title) + '</h4>' : '') + '<p>' + esc(w.body) + '</p></div>';
  } else return null;
  return el;
}

/* ───────── 설정 창 (칸 정의를 보고 자동으로 만들어요) ───────── */
const get = (o, p) => p.split('.').reduce((t, k) => t?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'); let t = o; ks.slice(0, -1).forEach(k => { t = t[k] = t[k] && typeof t[k] === 'object' ? t[k] : {}; }); t[ks.at(-1)] = v; };
function field(spec, v, path){
  const [k, label, type, opt] = spec, p = path + k;
  if (type === 'geo') return '<div class="wf-geo"><button type="button" class="own-btn" data-geo>⌕ 도시 찾기</button><span data-geo-out></span></div>';
  if (type === 'check') return '<label class="dx-chk"><input type="checkbox" data-wf="' + p + '"' + (v ? ' checked' : '') + '>' + label + '</label>';
  if (type === 'img') return '<div class="ll-f">' + label + '<span class="wf-img">' + (v ? '<img src="' + esc(v) + '" alt="">' : '') + '<label class="own-btn">올리기<input type="file" accept="image/*" hidden data-wfimg="' + p + '"></label>' +
    (v ? '<button type="button" class="own-btn" data-wfclr="' + p + '">빼기</button>' : '') + '<input type="hidden" data-wf="' + p + '" value="' + esc(v || '') + '"></span></div>';
  if (type === 'area') return '<label class="ll-f">' + label + '<textarea data-wf="' + p + '" style="min-height:90px;font:15px/1.6 \'Pretendard Variable\',sans-serif">' + esc(v || '') + '</textarea></label>';
  if (type === 'sel') return '<label class="ll-f">' + label + '<select data-wf="' + p + '">' + opt.map(([a, b]) => '<option value="' + a + '"' + (String(v ?? '') === String(a) ? ' selected' : '') + '>' + esc(b) + '</option>').join('') + '</select></label>';
  if (type === 'color') return '<label class="ll-f">' + label + '<span style="display:flex;gap:6px;align-items:center"><input type="color" data-wf="' + p + '" data-col value="' + esc(/^#[0-9a-f]{6}$/i.test(v || '') ? v : '#888888') + '"' + (v ? ' data-set="1"' : '') + ' style="width:44px;height:34px;padding:2px">' +
    '<button type="button" class="own-btn" data-wfclr="' + p + '" style="min-height:32px">' + (v ? '기본으로' : '기본') + '</button></span></label>';
  const it = type === 'num' ? 'number' : type === 'date' ? 'date' : 'text';
  return '<label class="ll-f">' + label + '<input type="' + it + '" data-wf="' + p + '" value="' + esc(v ?? '') + '"></label>';
}
function formHtml(specs, w){
  return specs.map(s => {
    if (s[2] !== 'list') return field(s, get(w, s[0]), '');
    const arr = get(w, s[0]) || [];
    return '<div class="dx-sec">' + esc(s[1]) + '</div><div class="wf-list" data-wl="' + s[0] + '">' + arr.map((row, i) =>
      '<div class="wf-row" data-ri="' + i + '">' + s[3].f.map(sub => field(sub, row[sub[0]], s[0] + '.' + i + '.')).join('') +
      '<button type="button" class="wf-x" data-rdel aria-label="빼기">✕</button>' + (i ? '<button type="button" class="wf-up" data-rup aria-label="위로">↑</button>' : '') + '</div>').join('') + '</div>' +
      '<button type="button" class="dc-add" data-radd="' + s[0] + '" style="height:40px;margin-bottom:14px">＋ ' + esc(s[3].add) + '</button>';
  }).join('');
}
// 창 안의 값을 w(복사본)에 담아요
function readForm(m, specs, w){
  m.querySelectorAll('[data-wf]').forEach(i => {
    const p = i.dataset.wf; let v;
    if (i.type === 'checkbox') v = i.checked;
    else if (i.dataset.col !== undefined) v = i.dataset.set ? i.value : '';
    else if (i.type === 'number') v = i.value === '' ? '' : +i.value;
    else v = i.value;
    set(w, p, v);
  });
}
// ctx: { upload(file), toast, modal(html), spot(cur) → html, done(w) }
export function settings(w0, ctx){
  const spec = DEF[w0.t]; if (!spec) return false;
  css();
  const w = JSON.parse(JSON.stringify(w0));
  const m = ctx.modal('<div class="wf-head"><button type="button" class="ll-cancel wf-close" aria-label="닫기">✕</button><span><b>' + esc(NAMES[w.t] || w.t) + '</b> 편집</span><button type="button" class="ll-save wf-ok">● 저장하고 닫기</button></div><div class="wf-body"></div>');
  m.classList.add('wf-modal');
  const body = $('.wf-body', m);
  const draw = () => { body.innerHTML = formHtml(spec.f, w) + (ctx.spot ? ctx.spot(w.area || '') : ''); };
  draw();
  body.addEventListener('input', e => { if (e.target.dataset.col !== undefined) e.target.dataset.set = '1'; });
  body.addEventListener('click', async e => {
    const t = e.target;
    const add = t.closest('[data-radd]');
    if (add){ readForm(m, spec.f, w); const s = spec.f.find(x => x[0] === add.dataset.radd); const arr = get(w, s[0]) || []; arr.push(Object.fromEntries(s[3].f.map(f => [f[0], f[2] === 'check' ? false : '']))); set(w, s[0], arr); draw(); return; }
    const row = t.closest('[data-ri]'), list = t.closest('[data-wl]');
    if (row && (t.closest('[data-rdel]') || t.closest('[data-rup]'))){
      readForm(m, spec.f, w); const arr = get(w, list.dataset.wl), i = +row.dataset.ri;
      if (t.closest('[data-rdel]')) arr.splice(i, 1); else [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      draw(); return;
    }
    const clr = t.closest('[data-wfclr]'); if (clr){ readForm(m, spec.f, w); set(w, clr.dataset.wfclr, ''); draw(); return; }
    if (t.closest('[data-geo]')){
      readForm(m, spec.f, w); const out = $('[data-geo-out]', body); out.textContent = '찾는 중…';
      try{
        const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ko&name=' + encodeURIComponent(w.city || '')).then(x => x.json());
        const g = (r.results || [])[0]; if (!g){ out.textContent = '못 찾았어요 — 영어 이름으로도 해 보세요 (예: Paris)'; return; }
        w.lat = g.latitude; w.lon = g.longitude; out.textContent = '✓ ' + g.name + (g.country ? ', ' + g.country : '') + ' 으로 맞췄어요';
      }catch(err){ out.textContent = '찾지 못했어요'; }
    }
  });
  body.addEventListener('change', async e => {
    const p = e.target.dataset.wfimg; if (!p) return;
    const f = e.target.files[0]; if (!f) return;
    readForm(m, spec.f, w); ctx.toast('올리는 중…');
    try{ set(w, p, await ctx.upload(f)); draw(); }catch(err){ ctx.toast('못 올렸어요'); }
  });
  $('.ll-cancel', m).onclick = () => m.remove();
  $('.ll-save', m).onclick = () => {
    readForm(m, spec.f, w);
    const sp = $('[data-k="area"]', m); if (sp) w.area = sp.value;
    m.remove(); ctx.done(w);
  };
  return true;
}
