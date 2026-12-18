// Love Lap 설정 — 주소(도메인)별로 어떤 홈을 보여줄지 정해요.
window.LL_CONFIG = {
  firebase: {
    apiKey: "AIzaSyA9f9XRarD9-W90o6lnZBWxxwSfFRCf0sY",
    authDomain: "lovelap.firebaseapp.com",
    projectId: "lovelap",
    storageBucket: "lovelap.firebasestorage.app",
    messagingSenderId: "711572971696",
    appId: "1:711572971696:web:8946dca9cdff577cecdb75"
  },
  // 도메인 → 홈 이름
  homes: {
    "yvan.love": "yvanstadel",
    "www.yvan.love": "yvanstadel",
    "hanya.me": "hanya",
    "www.hanya.me": "hanya",
    "demonricci.me": "demon",
    "www.demonricci.me": "demon"
  },
  // 주소 뒤에 홈 이름을 붙여 여는 곳 (예: blog.luvlap.me/burning)
  pathHosts: ["blog.luvlap.me"],
  // 위에 없는 주소로 열었을 때 보여줄 홈 (주소 뒤에 ?h=홈이름 을 붙이면 그 홈이 열려요)
  defaultHandle: "yvanstadel"
};
