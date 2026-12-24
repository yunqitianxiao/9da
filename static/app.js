"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const icons = {
  home: "M3 10 10.7 3.7a2 2 0 0 1 2.6 0L21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM9.5 16.8h5",
  users: "M2.3 20c0-3.6 2.7-5.5 6.7-5.5s6.7 1.9 6.7 5.5M9 11.1a3.9 3.9 0 1 0 0-7.8 3.9 3.9 0 1 0 0 7.8ZM16 4c4.6.3 4.7 6.7 0 7.1m1.8 3.6c2.5.6 3.9 2.3 3.9 5.3",
  plus: "M12 5v14M5 12h14",
  close: "m6 6 12 12M6 18 18 6",
  next: "m9 5 7 7-7 7",
  back: "m15 5-7 7 7 7",
  down: "m6 9 6 6 6-6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
  book: "M12 6C9 4 6 3.6 2.5 4.5V19c3.5-.9 6.5-.5 9.5 1.5 3-2 6-2.4 9.5-1.5V4.5C18 3.6 15 4 12 6Zm0 0v14.5",
  person: "M4.5 20.5c0-3.8 3-6.2 7.5-6.2s7.5 2.4 7.5 6.2M12 11.1a4 4 0 1 0 0-8 4 4 0 1 0 0 8Z",
  qr: "M3 8V5q0-2 2-2h3M16 3h3q2 0 2 2v3m0 8v3q0 2-2 2h-3m-8 0H5q-2 0-2-2v-3M7 7h3v3H7zM14 7h3v3h-3zM7 14h3v3H7zM14 14h.01M17 14v3h-3",
  spark: "M10 4c1.2 6 2.5 7 8 8-5.5 1-6.8 2-8 8-1.2-6-2.5-7-8-8 5.5-1 6.8-2 8-8ZM18.5 2v6m-3-3h6",
  pin: "M19.5 10c0 5-7.5 11-7.5 11S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0ZM12 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z",
  locate: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM2 12h2m16 0h2M12 2v2m0 16v2",
  calendar: "M4 6h16v15H4zM4 10h16M8 3v5m8-5v5",
  camera: "M4 6h4l2-2h4l2 2h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM12 16a3 3 0 1 0 0-6 3 3 0 1 0 0 6Z",
  chat: "M21.5 11.5c0 5-4.2 8.7-9.5 8.7q-2 0-3.8-.7L3 21l1.4-4.4a8 8 0 0 1-1.9-5.1c0-4.9 4.2-8.7 9.5-8.7s9.5 3.8 9.5 8.7ZM8 11.5h.1m3.9 0h.1m3.9 0h.1",
  shield: "M12 22s-8-3-8-10V5l8-3 8 3v7c0 7-8 10-8 10ZM8.8 11.5l2.3 2.4 4.4-4.6",
  network: "M14.5 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM7.5 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm14 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM10.6 7 6 15.2m7.4-8.2 4.6 8.2M7.5 17.5h9",
  mix: "M3 6h18l-9 10-9-10Zm4 4h10M12 16v5m-4 0h8m-5-11 5-8",
  map: "m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zm6-3v15m8-12v15",
  glasses: "m4 5 7 2.6-1.5 3.3a3.6 3.6 0 0 1-6.7-2.5ZM5 13l-2 6m-2-.8 4.5 1.6M20 5l-7 2.6 1.5 3.3a3.6 3.6 0 0 0 6.7-2.5ZM19 13l2 6m2-.8-4.5 1.6M12 2v1.7",
  heart: "M12 20 4.1 12.3C-.8 7 6.2.3 12 6.2c5.8-5.9 12.8.8 7.9 6.1L12 20Z",
  wine: "M7 3h10l1 6a6 6 0 1 1-12 0L7 3Zm-.8 5c4-2 7.7 2 11.5 0M12 15v6m-4 0h8",
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name] || icons.spark}"/></svg>`;
const art = id => `/static/${encodeURIComponent(id)}.webp`;
const inApp = navigator.userAgent.includes("JiudaApp") || window.navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
document.body.classList.toggle("in-app", inApp);

const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));

const PRESET_CITIES = ["成都", "青岛", "上海", "北京", "广州", "深圳", "杭州", "重庆", "长沙", "武汉", "西安", "南京", "苏州"];
const CITY_COORDS = [
  ["成都", 30.57, 104.06], ["青岛", 36.07, 120.38], ["上海", 31.23, 121.47], ["北京", 39.90, 116.40],
  ["广州", 23.13, 113.26], ["深圳", 22.54, 114.06], ["杭州", 30.27, 120.15], ["重庆", 29.56, 106.55],
  ["长沙", 28.23, 112.94], ["武汉", 30.59, 114.30], ["西安", 34.34, 108.94], ["南京", 32.06, 118.80],
  ["苏州", 31.30, 120.58],
];

const TRAVEL_VENUES = [
  {name:"成都 · 玉林餐酒巷", city:"成都", area:"玉林", venue:"玉林西路", style:"川味下酒菜 · 精酿 · 茶酒", lat:30.626, lng:104.071, guide:"适合晚餐后慢聊，公共交通便利。"},
  {name:"上海 · 黄浦葡萄酒路线", city:"上海", area:"黄浦", venue:"外滩—黄浦街区", style:"自然酒 · 葡萄酒吧 · 城市夜游", lat:31.230, lng:121.490, guide:"把外滩步行和小型酒吧串成一条夜游路线。"},
  {name:"东京 · 清酒藏巡礼", city:"东京", area:"东京", venue:"神田—新桥", style:"清酒 · 居酒屋 · 酒藏体验", lat:35.681, lng:139.767, guide:"适合先看酒藏展陈，再安排少量佐餐品饮。"},
  {name:"京都 · 伏见酒藏街", city:"京都", area:"伏见", venue:"伏见酒藏街", style:"清酒 · 水源 · 传统町家", lat:34.932, lng:135.763, guide:"以酒藏博物馆、伏见水源和街区步行为主。"},
  {name:"法国 · 勃艮第风土线", city:"法国", area:"勃艮第", venue:"第戎—博讷—夜丘", style:"葡萄酒 · Climats · 酒庄参观", lat:47.026, lng:4.838, guide:"适合预约酒庄，按地块和村镇理解风土差异。"},
  {name:"苏格兰 · 威士忌路线", city:"苏格兰", area:"斯佩塞", venue:"斯佩塞酒厂带", style:"单一麦芽 · 酒厂 · 橡木桶", lat:57.454, lng:-3.206, guide:"酒厂参观通常需要预约，注意驾驶与品饮安排。"},
  {name:"都柏林 · 黑啤城市线", city:"爱尔兰", area:"都柏林", venue:"圣詹姆斯门—利菲河", style:"世涛 · 啤酒厂参观 · 城市工业史", lat:53.341, lng:-6.286, guide:"把啤酒厂展陈和河岸城市步行安排在同一天。"},
  {name:"开普敦 · 葡萄园山海线", city:"南非", area:"开普酒乡", venue:"斯泰伦博斯—弗朗舒克", style:"葡萄酒 · 山地风土 · 餐酒", lat:-33.932, lng:18.860, guide:"适合包车或参加酒乡一日团，串联多个酒庄。"},
  {name:"门多萨 · 安第斯葡萄酒线", city:"阿根廷", area:"门多萨", venue:"Maipú—Luján de Cuyo", style:"马尔贝克 · 葡萄园 · 安第斯山景", lat:-32.890, lng:-68.845, guide:"可骑行或预约接驳，午餐与酒庄品鉴一起安排。"},
  {name:"圣地亚哥 · 迈坡谷路线", city:"智利", area:"圣地亚哥", venue:"迈坡谷", style:"葡萄酒 · 酒庄建筑 · 山景", lat:-33.650, lng:-70.700, guide:"从圣地亚哥出发，适合安排半日到一日酒庄路线。"},
  {name:"波特兰 · 酒花精酿线", city:"美国", area:"波特兰", venue:"Pearl District—东南区", style:"IPA · brewpub · 酒花", lat:45.523, lng:-122.676, guide:"适合按街区步行或骑行，尝试不同酒花风格。"},
  {name:"墨尔本 · 雅拉河谷线", city:"澳大利亚", area:"维多利亚", venue:"雅拉河谷", style:"黑皮诺 · 起泡酒 · 冷凉气候", lat:-37.651, lng:145.517, guide:"建议预约酒庄接送，秋季葡萄园色彩丰富。"},
  {name:"阿德莱德 · 巴罗萨谷线", city:"澳大利亚", area:"南澳", venue:"巴罗萨谷", style:"设拉子 · 老藤 · 酒庄餐桌", lat:-34.533, lng:138.955, guide:"适合安排酒庄午餐和老藤酒款对比。"},
  {name:"奥克兰 · 怀赫科岛线", city:"新西兰", area:"怀赫科岛", venue:"奥克兰—怀赫科岛", style:"海岛葡萄酒 · 霞多丽 · 海风", lat:-36.800, lng:175.100, guide:"乘船到岛后以接驳车串联酒庄和海岸风景。"},
  {name:"里斯本 · 杜罗河谷线", city:"葡萄牙", area:"杜罗河谷", venue:"波尔图—杜罗河谷", style:"波特酒 · 山谷梯田 · 河流", lat:41.190, lng:-7.550, guide:"建议住一晚，把河谷景观与酒庄参观结合。"},
];
let lbsPosition = null;

let currentCity = (localStorage.getItem("jiuda_city") || "成都").trim() || "成都";
let state, filter = "全部", cityScope = currentCity, route = "", toastTimer, bannerTimer, media, meditation, researchMeta, liveObserve = null;
const remoteEventCache = {};
const app = $("#app"), dialog = $("#modal");

function syncCityLabel() {
  const el = $("#city-label");
  if (el) el.textContent = currentCity;
  $("#city-trigger").setAttribute("aria-label", "切换城市，当前为" + currentCity);
}
syncCityLabel();

function setCity(next) {
  window.jiudaManualCity();
  const clean = String(next || "").trim().replace(/[·\s]+/g, "").slice(0, 16);
  if (!clean) { toast("请输入城市名称。"); return; }
  currentCity = clean;
  cityScope = currentCity;
  lbsPosition = null;
  localStorage.setItem("jiuda_city", currentCity);
  syncCityLabel();
  if (dialog.open) dialog.close();
  render();
  toast("城市已切换至" + currentCity);
}

function belongsToCity(text, targetCity) {
  return String(text || "").includes(targetCity);
}

const mine = (kind, status = "active") => state.mine.filter(row => row.kind === kind && (!status || row.status === status));
const has = (kind, target) => mine(kind).some(row => row.body.target === target);
const btn = (label, to, cls = "secondary") => '<button type="button" class="' + cls + '" data-go="' + esc(to) + '">' + esc(label) + '</button>';
const action = (label, name, target, cls = "btn") => '<button type="button" class="' + cls + '" data-action="' + esc(name) + '" data-target="' + esc(target) + '">' + esc(label) + '</button>';
const heading = (title, text, kicker, extra = "") => '<div class="pagehead"><div class="row"><div>' + (kicker ? '<div class="eyebrow">' + esc(kicker) + '</div>' : "") + '<h1>' + esc(title) + '</h1><p>' + esc(text) + '</p></div>' + extra + '</div></div>';
const block = (title, text, buttons = "") => '<article class="panel"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (buttons ? '<div class="button-row">' + buttons + '</div>' : "") + '</article>';
const head = (title, link = "") => '<div class="section-head"><h2>' + esc(title) + '</h2>' + link + '</div>';
const activeKinds = ["全部", "附近组局", "面对面组局", "音乐节", "会场匹配", "散场组局", "商家活动"];

function toast(text) {
  const feedback = dialog.open && $("#dialog-body .result");
  if (feedback) { feedback.textContent = text; return; }
  $("#toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("#toast").textContent = ""; }, 3500);
}

async function api(path, body, type = "json") {
  const response = await fetch(path, body === undefined ? {cache: "no-store", signal: AbortSignal.timeout?.(15000)} : {
    method: "POST", ...(type === "json" ? {headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)} : {body})
  });
  const result = await response.json().catch(() => ({}));
  if (response.status === 401 && !path.startsWith("/api/auth/")) {
    if (state) state.user = null;
    render();
  }
  if (!response.ok) throw new Error(result.error || "操作未完成，请重试。");
  return result;
}

async function reload() {
  state = await api("/api/state");
}
window.applyDeviceCity = (name, point) => {
  if (point) {
    lbsPosition = {lat: point.latitude, lng: point.longitude, accuracy: point.accuracy};
    if (!name) {
      let best = 0.5;
      for (const [label, lat, lon] of CITY_COORDS) {
        const dist = Math.hypot(point.latitude - lat, point.longitude - lon);
        if (dist < best) { best = dist; name = label; }
      }
    }
  }
  if (name && !point) lbsPosition = null;
  if (name && currentCity !== name) {
    currentCity = cityScope = name;
    localStorage.setItem("jiuda_city", name);
    syncCityLabel();
    pendingStateRender = true;
  }
  if (route === "map") pendingStateRender = true;
  paintState();
};
window.jiudaLocationResult = (name, error, point) => {
  if (error && !point) toast(error);
  else window.jiudaAutoCity(name, point);
};
function go(next) { if (location.hash === "#" + next) render(); else location.hash = next; }
function form(name, fields, label = "保存") { return '<form data-form="' + name + '">' + fields + '<button class="btn" type="submit">' + esc(label) + '</button><div class="result" role="status"></div></form>'; }
const input = (label, name, extras = "", value = "") => '<label class="field">' + esc(label) + '<input name="' + name + '" value="' + esc(value) + '" ' + extras + ' required></label>';
const select = (label, name, options, current) => '<label class="field">' + esc(label) + '<select name="' + name + '">' + options.map(value => '<option' + (value === current ? " selected" : "") + '>' + esc(value) + '</option>').join("") + '</select></label>';
const textarea = (label, name, maximum = 500) => '<label class="field">' + esc(label) + '<textarea name="' + name + '" maxlength="' + maximum + '" required></textarea></label>';

function openCityPicker() {
  const allCities = [...new Set([currentCity, ...PRESET_CITIES])];
  showDialog("切换城市", `
    <button type="button" class="geo-btn" data-geo-city>${icon("locate")}使用设备定位</button>
    <div class="city-list">
      ${allCities.map(name => `<button type="button" aria-pressed="${name === currentCity}" class="tag ${name === currentCity ? "active" : ""}" data-set-city="${esc(name)}">${esc(name)}</button>`).join("")}
    </div>
    <form data-form="city-custom">
      <label class="field">其他城市<input name="custom_city" maxlength="16" placeholder="输入城市名，如大理" required></label>
      <button class="btn" type="submit">确认切换</button><div class="result" role="status"></div>
    </form>`);
}

function locateByDevice(button) {
  if (navigator.userAgent.includes("JiudaApp")) {
    location.assign("/__jiuda_android_location");
    return;
  }
  if (!navigator.geolocation) {
    toast("当前环境不支持定位，请直接选择或输入城市。");
    return;
  }
  button.disabled = true;
  button.textContent = "正在获取定位…";
  navigator.geolocation.getCurrentPosition(pos => {
    const {latitude, longitude} = pos.coords;
    let nearest = PRESET_CITIES[0], best = Infinity;
    for (const [name, lat, lon] of CITY_COORDS) {
      const dist = Math.hypot(latitude - lat, longitude - lon);
      if (dist < best) { best = dist; nearest = name; }
    }
    button.disabled = false;
    setCity(nearest);
  }, () => {
    button.disabled = false;
    button.innerHTML = icon("locate") + "使用设备定位";
    toast("无法读取设备定位，请直接点击或输入目标城市。");
  }, {timeout: 6000});
}

const eventArt = event => (event.kind === "音乐节" || event.kind === "散场组局" || Number(String(event.id || "").replace(/\D/g, "")) % 2 === 0)
  ? "/static/event-terrace.webp"
  : "/static/event-lounge.webp";

function eventCard(event) {
  const joined = state.totals[event.id] || 0;
  return `<article class="card event-card">
    <img class="cover" alt="" loading="lazy" src="${eventArt(event)}">
    <span class="chip">${esc(event.kind)}</span>
    <h3>${esc(event.title)}</h3>
    <p>${icon("pin")}${esc(event.location)}</p>
    <p>${icon("calendar")}${esc(event.when)}</p>
    <div class="button-row"><small>已报名 ${joined} / ${event.seats} 人</small>${btn("查看组局", "event/" + event.id)}</div>
  </article>`;
}

function personCard(person) {
  const isFriend = state.friend_ids?.includes(person.id) || has("follow", person.id);
  const pending = state.outgoing_friend_requests?.some(row => row.body?.target === person.id);
  const realUser = /^[a-f\d]{20}$/.test(person.id);
  return '<article class="card"><div class="person"><span class="avatar">' + esc(person.initial) +
    '</span><div><h3>' + esc(person.name) + '</h3><p>' + esc(person.area) + ' · ' + esc(person.vibe) + ' · ' + esc(person.flavor) +
    '</p></div></div><div class="stats"><span>信誉分 <strong>' + esc(person.score ?? "—") +
    '</strong></span><span>酒品分 <strong>' + esc(person.manners ?? "—") + '</strong></span><span>好评 <strong>' +
    person.positive + '</strong></span></div><p>相处提示 · ' + esc(person.improve) + '</p><div class="button-row">' +
    action(isFriend ? "移除好友" : pending ? "等待同意" : "添加好友", isFriend ? "friend_remove" : pending ? "noop" : "friend_request", person.id, isFriend ? "secondary" : "btn") +
    (realUser ? action("搭友邀约", "match", person.id, "secondary") + btn("写评价", "review/" + person.id) : '<span class="chip">认证搭友</span>') + '</div></article>';
}

function drinkCard(drink, food) {
  return `<article class="drink-card">
    <button type="button" class="drink-main" data-go="drink/${esc(drink.id)}">
      <img src="${art(drink.id)}" loading="lazy" alt="">
      <span class="drink-label">${esc(drink.kind)}</span>
      <strong>${esc(drink.name)}</strong>
      <small>${esc(food ? drink.food : drink.place + " · " + drink.flavor)}</small>
    </button>
    <div class="drink-links">
      <span>参考 ¥${esc(drink.price)}</span>
      <button class="plain" type="button" data-go="graph/${esc(drink.id)}" aria-label="在图谱中查看${esc(drink.name)}">${icon("network")}图谱</button>
    </div>
  </article>`;
}

function sortedByCity(items, keyFn) {
  return [...items].sort((a, b) => Number(belongsToCity(keyFn(b), currentCity)) - Number(belongsToCity(keyFn(a), currentCity)));
}

function cityEvents(targetCity) {
  return state.events.filter(e => belongsToCity(e.city || e.location, targetCity));
}

function cityPeople(targetCity) {
  if (!targetCity || targetCity === "全部城市") return state.people;
  return state.people.filter(p => p.area === "同城" || belongsToCity(p.city || p.area, targetCity));
}

function home() {
  const topEvents = cityEvents(currentCity).slice(0, 3);
  const utilities = [
    ["面对面", "扫码组局", "face", "glasses"],
    ["酒水地图", "发现附近小馆", "map", "map"],
    ["风味图谱", `探索 ${state.drinks.length} 款饮品`, "graph", "network"],
    ["特调工坊", "无酒精配方", "mix", "mix"],
    ["安全守护", "平安提醒与应急", "safety", "shield"],
  ];
  const picks = ["redwine", "spritz", "whisky", "sake"]
    .map(id => state.drinks.find(drink => drink.id === id)).filter(Boolean);
  const more = (label, to) => `<button type="button" class="plain" data-go="${to}">${label}${icon("next")}</button>`;
  return `<section class="hero">
      <div class="hero-content">
        <div class="hero-kicker">DEEPDRINK SOCIAL</div>
        <h1>好酒有风土，<br>知己共微醺。</h1>
        <div class="button-row">
          <button type="button" class="btn" data-go="match">${icon("users")}找酒搭</button>
          <button type="button" class="secondary" data-go="create">${icon("plus")}发起组局</button>
        </div>
      </div>
      <button type="button" class="hero-caption" data-go="drink/whisky">${icon("wine")}苏格兰威士忌${icon("next")}</button>
    </section>
    <nav class="utilities" aria-label="常用工具">
      ${utilities.map(([title, text, to, symbol]) =>
        `<button type="button" data-go="${to}" class="utility-card">
          <span class="utility-icon">${icon(symbol)}</span>
          <span><strong>${title}</strong><small>${text}</small></span>
        </button>`).join("")}
    </nav>
    <section class="section assistants">
      ${head("酒搭助手")}
      <div class="feature-grid">
        <button type="button" class="feature scan" data-go="observe">
          <img src="/static/guide-scan.webp" alt="">
          <strong>rPPG 醉酒检测</strong>
          <span>${state.pulse ? "摄像头实时检测" : "视频分析暂未启用"}</span>
        </button>
        <button type="button" class="feature choose-wine" data-go="recommend/single">
          <img src="/static/guide-wine.webp" alt="">
          <strong>单智能体推荐</strong>
          <span>按口味和预算排序</span>
        </button>
        <button type="button" class="feature choose-wine" data-go="recommend/multi">
          <img src="/static/guide-wine.webp" alt="">
          <strong>多智能体博弈</strong>
          <span>四位顾问讨论投票</span>
        </button>
      </div>
    </section>
    <section class="section">
      ${head("同城组局", more("查看全部", "events"))}
      ${topEvents.length ? `<div class="grid events">${topEvents.map(eventCard).join("")}</div>` :
        `<article class="meet-invite">
          <img src="/static/event-lounge.webp" alt="" loading="lazy">
          <div><h3>${esc(currentCity)}还没有组局</h3><p>约上搭友，发起一场轻松的小聚吧。</p></div>
          ${btn("发起组局", "create", "secondary")}
        </article>`}
    </section>
    <section class="section">
      ${head("风味精选", more("全部酒饮", "culture"))}
      <div class="picks">${picks.map(drink => `<button type="button" data-go="drink/${esc(drink.id)}">
        <img loading="lazy" src="${art(drink.id)}" alt=""><strong>${esc(drink.name)}</strong>
        <small>${esc(drink.place)} · ${esc(drink.flavor)}</small></button>`).join("")}
      </div>
    </section>
    ${inApp ? "" : `<footer class="download-row"><a href="/download/jiuda.apk" download="jiuda.apk">${icon("download")}下载酒搭 Android 客户端</a></footer>`}`;
}

function emptyState(symbol, title, text, buttons) {
  return `<div class="empty"><span class="utility-icon">${icon(symbol)}</span>
    <h3>${esc(title)}</h3><p>${esc(text)}</p><div class="button-row">${buttons}</div></div>`;
}

function socialHeader(title, text, eyebrow, buttons) {
  return `<header class="social-header">
    <div class="eyebrow">${esc(eyebrow)}</div>
    <h1>${esc(title)}</h1><p>${esc(text)}</p>
    <div class="button-row">${buttons}</div>
  </header>`;
}

function events(kind) {
  const actual = kind || filter;
  const local = cityEvents(currentCity);
  const list = sortedByCity(state.events, event => event.city || event.location)
    .filter(event => actual === "全部" || event.kind === actual);
  const isFace = route === "face";
  const intro = isFace
    ? socialHeader("面对面组局", "把组局二维码分享给身边的朋友。", "FACE TO FACE",
        btn("创建面对面组局", "create/face", "btn") + btn("扫码邀请", "invite"))
    : socialHeader("同城组局", local.length ? `${currentCity}有 ${local.length} 场组局` : `在${currentCity}，约朋友聚一聚。`, "SOCIAL TABLES",
        `<button type="button" class="btn" data-go="create">${icon("plus")}发起组局</button>` + btn("面对面组局", "face"));
  const codeBox = `<form class="code-lookup" data-form="event-code">
    <input name="code" inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="输入 6 位私密局码" aria-label="6 位私密局数字码" required>
    <button type="submit" class="secondary">进入私密局</button>
    <div class="result" role="status"></div>
  </form>`;
  const options = activeKinds.map(name => `<button type="button" class="tag ${name === actual ? "active" : ""}"
      aria-pressed="${name === actual}" data-filter="${name}">${name}</button>`).join("");
  const empty = emptyState("glasses", actual === "全部" ? "还没有公开组局" : "这个分类下还没有组局",
    "先去认识搭友，或找一家喜欢的小馆。", btn("找酒搭", "match", "btn") + btn("逛逛酒水地图", "map"));
  return `${intro}${codeBox}<div class="tabbar" role="group" aria-label="按组局形式筛选">${options}</div>` +
    (list.length ? `<div class="grid events">${list.map(eventCard).join("")}</div>` : empty);
}

async function fetchRemoteEvent(id) {
  try {
    const res = await api("/api/events/" + encodeURIComponent(id));
    if (res.event) {
      remoteEventCache[id] = res.event;
      if (res.members) {
        state.event_members = state.event_members || {};
        state.event_members[id] = res.members;
      }
      if (route === "event") render();
    }
  } catch {
    remoteEventCache[id] = null;
  }
}

async function loadEventMessages(id) {
  const box = $("#event-chat-list");
  if (!box) return;
  try {
    const res = await api("/api/events/" + encodeURIComponent(id) + "/messages");
    if ($("#event-chat-list") !== box) return;
    const list = res.messages || [];
    const latest = list.at(-1)?.id || "";
    if (box.dataset.latest === latest) return;
    box.dataset.latest = latest;
    box.innerHTML = list.length
      ? list.map(m => `<div class="chat-msg ${m.is_self ? "self" : ""}"><span class="avatar">${esc(m.initial)}</span><div><strong>${esc(m.sender)}</strong><p>${esc(m.text)}</p></div></div>`).join("")
      : '<p class="muted">还没有人发言，发一条集合提醒或打个招呼吧。</p>';
    box.scrollTop = box.scrollHeight;
  } catch { /* Non-members cannot view event chat. */ }
}

function openEditEventDialog(id) {
  const ev = state.events.find(r => r.id === id) || remoteEventCache[id];
  if (!ev) return;
  showDialog("编辑组局", form("event-update",
    `<input type="hidden" name="target" value="${esc(id)}">` +
    input("组局名称", "title", 'maxlength="60"', ev.title) +
    `<label class="field">城市与集合地点<textarea name="location" rows="2" maxlength="70" required>${esc(ev.location)}</textarea></label>` +
    input("时间", "when", 'maxlength="45"', ev.when) +
    select("组局形式", "kind", activeKinds.slice(1), ev.kind) +
    `<label class="field">组局可见性<select name="visibility"><option value="public"${ev.visibility !== "private" ? " selected" : ""}>公开组局</option><option value="private"${ev.visibility === "private" ? " selected" : ""}>私密组局</option></select></label>` +
    `<label class="field">加入方式<select name="approval"><option value="open"${ev.approval !== "review" ? " selected" : ""}>都可加入</option><option value="review"${ev.approval === "review" ? " selected" : ""}>需我审核</option></select></label>` +
    input("人数上限", "seats", 'type="number" min="2" max="80"', ev.seats) +
    `<label class="field">组局说明<textarea name="detail" maxlength="500" required>${esc(ev.detail)}</textarea></label>`,
    "保存修改"));
}

function eventDetail(id) {
  let event = state.events.find(row => row.id === id) || remoteEventCache[id];
  if (event === undefined && !(id in remoteEventCache)) {
    remoteEventCache[id] = false;
    fetchRemoteEvent(id);
    return block("正在加载组局…", "请稍候，正在获取组局详情。");
  }
  if (!event) return block("组局未找到", "这个链接对应的组局可能已经下架。", btn("查看其他组局", "events"));
  const joined = state.totals[id] || 0;
  const registered = has("join", id);
  const myApp = (state.outgoing_event_apps || []).find(a => a.body?.target === id);
  const isPending = myApp?.status === "pending";
  const isRejected = myApp?.status === "rejected";
  const needReview = event.approval === "review" && !event.is_host;
  const hasProfile = mine("profile").length > 0;
  const isPrivate = event.visibility === "private";
  const pendingApps = event.is_host ? (state.incoming_event_apps || []).filter(a => a.event_id === id) : [];
  const members = state.event_members?.[id] || [];

  const rejectHint = !registered && !isPending && isRejected
    ? `<div class="alert-note">你上次的入局申请未通过，可修改附言后重新提交。</div>`
    : "";
  const profileHint = !registered && !isPending && needReview && !hasProfile
    ? `<div class="alert-note">该组局需要发起人审核名片，请先发布你的搭友名片。 <button type="button" class="plain" data-go="mine">去发布名片${icon("next")}</button></div>`
    : "";

  const joinControls = registered
    ? action("取消报名", "join", id, "secondary")
    : isPending
      ? `<button type="button" class="secondary" disabled>已提交申请 · 等待发起人审核</button>`
      : needReview
        ? (hasProfile
            ? `<form class="code-lookup" data-form="event-apply">
                <input type="hidden" name="target" value="${esc(id)}">
                <input name="note" maxlength="120" placeholder="给发起人留一句话（选填）">
                <button type="submit" class="btn">${isRejected ? "重新申请加入" : "申请加入（需审核名片）"}</button>
                <div class="result" role="status"></div>
              </form>`
            : btn("先发布搭友名片", "mine", "btn"))
        : action("报名加入", "join", id, "btn");

  const hostPasscodeBox = event.is_host && isPrivate && event.passcode
    ? `<div class="passcode-box">
        <div><small class="muted">私密局 6 位数字码（仅发起人可见，分享时默认不附带）</small><br><strong>${esc(event.passcode)}</strong></div>
        <div class="button-row">
          <button type="button" class="secondary" data-copy="${esc(event.passcode)}">复制数字码</button>
          ${action("重置数字码", "event_reset_code", id, "secondary")}
        </div>
      </div>`
    : "";

  const hostManageBar = event.is_host
    ? `<div class="host-manage">
        <button type="button" class="secondary" data-edit-event="${esc(id)}">编辑组局</button>
        <button type="button" class="secondary" data-cancel-event="${esc(id)}">取消组局</button>
      </div>`
    : "";

  const membersHtml = members.length
    ? `<div class="member-list">${members.map(m =>
        `<span class="member-chip"><span class="avatar">${esc(m.initial)}</span><span>${esc(m.name)}${m.is_host ? " · 发起人" : ""}</span>${event.is_host && !m.is_host && m.join_id ? `<button type="button" class="member-kick" data-action="event_kick" data-target="${esc(m.join_id)}">移出</button>` : ""}</span>`).join("")}</div>`
    : "";

  const hostReviewHtml = event.is_host && pendingApps.length
    ? `<section class="panel"><h3>待审核入局申请（${pendingApps.length}）</h3><div class="review-list">${pendingApps.map(appRow => {
        const p = appRow.profile;
        return `<article class="review-card">
          <div class="person"><span class="avatar">${esc(p.initial)}</span>
            <div><strong>${esc(p.name)}</strong><p class="muted">${esc(p.area)} · ${esc(p.vibe)} · ${esc(p.flavor)}</p></div>
          </div>
          <div class="stats">
            <span>信誉分 <strong>${esc(p.score ?? "—")}</strong></span>
            <span>酒品分 <strong>${esc(p.manners ?? "—")}</strong></span>
            <span>好评 <strong>${p.positive ?? 0}</strong></span>
          </div>
          <p class="muted">相处提示 · ${esc(p.improve || "暂无")}${appRow.note ? ` ｜ 申请附言：${esc(appRow.note)}` : ""}</p>
          <div class="button-row">
            ${action("通过入局", "event_approve", appRow.id, "btn")}
            ${action("婉拒", "event_reject", appRow.id, "secondary")}
          </div>
        </article>`;
      }).join("")}</div></section>`
    : "";

  const chatHtml = (event.is_host || registered) && !String(id).startsWith("e")
    ? `<section class="panel event-chat">
        <h3>局内留言板</h3>
        <div id="event-chat-list" class="chat-list"><p class="muted">正在加载留言…</p></div>
        <form class="code-lookup" data-form="event-message">
          <input type="hidden" name="target" value="${esc(id)}">
          <input name="detail" maxlength="300" placeholder="沟通集合时间、位置或饮品偏好…" required>
          <button type="submit" class="btn">发送</button>
          <div class="result" role="status"></div>
        </form>
      </section>`
    : "";

  return `<button type="button" class="plain return" data-go="events">${icon("back")}返回组局</button>
    <article class="card event-detail">
      <img class="cover" src="${eventArt(event)}" alt="">
      <div class="button-row">
        <span class="chip">${esc(event.kind)}</span>
        <span class="chip">${isPrivate ? "私密组局" : "公开组局"}</span>
        <span class="chip">${event.approval === "review" ? "需审核名片" : "都可加入"}</span>
      </div>
      <h1>${esc(event.title)}</h1>
      <p>${icon("pin")}${esc(event.location)}</p>
      <p>${icon("calendar")}${esc(event.when)}</p>
      <p>${icon("users")}已报名 ${joined} / ${event.seats} 人</p>
      ${membersHtml}
      ${hostPasscodeBox}
      <div class="event-description">${esc(event.detail)}</div>
      ${rejectHint}${profileHint}
      <div class="button-row">
        ${joinControls}
        <button type="button" class="secondary" data-share-event="${esc(id)}">分享组局</button>
        ${btn("面对面二维码", "invite/" + encodeURIComponent(id), "secondary")}
        ${event.kind === "音乐节" ? btn("找酒搭", "match") + btn("散场组局", "after") + btn("会场应急", "emergency") : ""}
      </div>
      ${hostManageBar}
    </article>${hostReviewHtml}${chatHtml}`;
}

function createEvent(kind = "附近组局") {
  return heading("发起组局 · " + currentCity, "写清时间、集合地点与氛围偏好，欢迎无酒精与以茶代酒。", "HOST A TABLE") + '<div class="panel">' +
    form("event", input("组局名称", "title", 'maxlength="60" placeholder="例如：周五晚风精酿清谈局"') +
      `<label class="field">城市与集合地点<textarea name="location" rows="2" maxlength="70" required>${esc(currentCity)} · </textarea></label>` +
      input("时间", "when", 'maxlength="45" placeholder="例如：周五 19:30"') +
      select("组局形式", "kind", activeKinds.slice(1), kind) +
      `<label class="field">组局可见性<select name="visibility"><option value="public">公开组局（同城列表可见）</option><option value="private">私密组局（隐藏列表，自动生成 6 位数字码）</option></select></label>` +
      `<label class="field">加入方式<select name="approval"><option value="open">都可加入（直接报名）</option><option value="review">需我审核（查看申请人名片后通过）</option></select></label>` +
      input("人数上限", "seats", 'type="number" min="2" max="80"', "6") +
      textarea("组局说明", "detail"), "发布组局") + '</div>';
}

function match() {
  const profile = mine("profile")[0]?.body;
  const cityChoices = [...new Set([currentCity, "全部城市", ...PRESET_CITIES])];
  const filtered = [...cityPeople(cityScope)].sort((a, b) => {
    const localDiff = Number(belongsToCity(b.city || b.area, currentCity)) - Number(belongsToCity(a.city || a.area, currentCity));
    return localDiff || (profile ? matchScore(b, profile) - matchScore(a, profile) : 0);
  });
  const intro = socialHeader("找酒搭", "看看谁和你口味相近，聊得来。", "FIND YOUR BUDDY",
    btn("我的好友 (" + (state.friend_ids?.length || mine("follow").length) + ")", "following", "btn") + btn("我的名片", "mine"));
  const options = cityChoices.map(name => `<button type="button" class="tag ${name === cityScope ? "active" : ""}"
    aria-pressed="${name === cityScope}" data-city-scope="${esc(name)}">${esc(name)}</button>`).join("");
  return `${intro}<div class="tabbar" role="group" aria-label="筛选搭友城市">${options}</div>` +
    (filtered.length ? `<div class="grid">${filtered.map(personCard).join("")}</div>` :
      emptyState("users", "暂时没有推荐搭友", cityScope === "全部城市" ? "还没有其他人公开搭友名片。" : `还没有其他人在${cityScope}公开搭友名片。`,
        btn(profile ? "编辑我的名片" : "发布我的名片", "mine", "btn") +
        (cityScope === "全部城市" ? "" : '<button class="secondary" type="button" data-city-scope="全部城市">看看全部城市</button>')));
}

function matchScore(person, profile) {
  return 2 * Number(belongsToCity(person.area, profile.area)) + Number(person.vibe === profile.vibe) + Number(person.flavor === profile.flavor);
}

const cultureRegions = [
  {
    id: "china", name: "中国", label: "川黔 · 江南 · 东南", x: 66, y: 54,
    places: ["四川", "贵州", "浙江", "苏州", "成都", "福建"],
    intro: "酒在这里既是农时与节庆的滋味，也是地方技艺和待客礼俗的载体。循着稻米、曲药、窖池与水土，读懂中国酒从日常酿造到地方名酒的多重脉络。",
    categories: [
      {id: "early", label: "远古发酵"},
      {id: "rice", label: "米酿与黄酒"},
      {id: "baijiu", label: "川黔白酒"},
    ],
    notes: [
      {category:"early", era:"约距今1万—9千年", title:"上山：稻米进入发酵", text:"浙江浦江上山遗址的陶器残留研究发现稻米、曲霉与酵母相关微体证据，研究者据此提出当地人可能已用稻米酿制发酵饮品。它让我们看到，酒的早期历史与稻作、陶器和聚落生活相伴而生。", source:"PNAS · 上山遗址研究", href:"https://www.pnas.org/doi/10.1073/pnas.2412274121"},
      {category:"early", era:"约距今9千年", title:"贾湖：谷物、蜂蜜与果实", text:"河南贾湖陶器中的化学残留显示，当时已有以稻米、蜂蜜和水果混合发酵的饮品。发酵不仅带来滋味，也将谷物储存、季节采集与群体宴饮联系起来。", source:"宾夕法尼亚大学博物馆 · 考古化学研究", href:"https://penntoday.upenn.edu/news/penn-museum-archaeochemist-and-international-scholars-confirm-9000-year-history-chinese-ferment"},
      {category:"early", era:"商代至西周 · 约公元前1250—1000年", title:"商周酒礼：酒进入祭祀与礼制", text:"商代青铜酒器常用于祭祖和宴飨；对殷墟等地青铜容器残留的分析，还发现稻米、黍类酒液和植物香料。酒在此既是供献之物，也参与维系宗族记忆与社会礼序，器物成为理解古人信仰和生活的线索。", source:"宾夕法尼亚大学博物馆 · 青铜器残留分析", href:"https://penntoday.upenn.edu/news/penn-museum-archaeochemist-and-international-scholars-confirm-9000-year-history-chinese-ferment"},
      {category:"rice", era:"春秋至明清", title:"绍兴黄酒：跟着节令酿一坛酒", text:"绍兴黄酒的文字记载可追溯春秋战国。传统酿造顺应当地四季：农历七月制酒药、九月制麦曲，大雪前后开酿，到立春结束；糯米、麦曲与鉴湖水经历发酵、压榨和煎酒，再入坛陈酿。农时、手艺与地方生活由此沉淀进酒里。", source:"中国非物质文化遗产网 · 绍兴黄酒酿制技艺", href:"https://www.ihchina.cn/art/detail/id/14368.html"},
      {category:"rice", era:"2006 · 活态传承", title:"黄酒工艺成为国家级非遗", text:"绍兴黄酒酿制技艺列入首批国家级非物质文化遗产代表性项目。被记录和保护的不只是配方，也包括地方流派、时令判断、器具使用与师徒经验，让一门长周期技艺能在当代继续传承。", source:"中国非物质文化遗产网 · 项目档案", href:"https://www.ihchina.cn/art/detail/id/14368.html"},
      {category:"baijiu", era:"秦汉至明清", title:"泸州：窖池与浓香技艺共同生长", text:"官方非遗档案记载，泸州酿酒始于秦汉、兴于唐宋、盛于明清；泥窖维护、大曲制作、摘酒和原酒陈酿，逐步发展为浓香型白酒的地方技艺。窖池不只是生产工具，也是手艺连续传承的物证。", source:"中国非物质文化遗产网 · 泸州老窖酒传统酿制技艺", href:"https://www.ihchina.cn/art/detail/id/14366.html"},
      {category:"baijiu", era:"2006 · 赤水河畔", title:"茅台镇：时令写进酱香工艺", text:"茅台酒产于贵州赤水河畔的茅台镇。传统生产依时令展开：端午制曲、重阳投料，全年经历多次蒸煮、发酵与取酒。2006年，茅台酒酿制技艺列入首批国家级非遗，产地经验与传承脉络由此有了正式记录。", source:"中国非物质文化遗产网 · 茅台酒酿制技艺", href:"https://www.ihchina.cn/art/detail/id/14365.html"},
    ],
  },
  {
    id: "japan", name: "日本", label: "米酿 · 青梅", x: 78, y: 61,
    places: ["日本"],
    intro: "清酒把米、水、曲与酿造者的判断连成一门协作技艺；梅酒则将青梅收成与家庭保存传统留在杯中。两者都把季节、地方原料和共享时刻带上餐桌。",
    categories: [
      {id: "sake", label: "清酒与曲"},
      {id: "ume", label: "青梅与梅酒"},
    ],
    notes: [
      {category:"sake", era:"2024 · 列入UNESCO非遗名录", title:"清酒技艺：米、曲与社区协作", text:"麴霉把谷物淀粉转化为糖，酿造者通过温度、湿度和发酵管理决定酒体。日本文化厅介绍，这门技艺传承逾五百年，杜氏与藏人通过学徒制和地方组织延续经验；清酒也参与祭典、婚礼和人生仪礼，联结酿酒师、农户与社区。", source:"UNESCO · 日本麴菌清酒传统知识与技艺", href:"https://ich.unesco.org/en/RL/traditional-knowledge-and-skills-of-making-sake-with-koji-mold-in-japan-01977"},
      {category:"sake", era:"五百年以上的技艺传承", title:"酒藏经验随气候与土地变化", text:"麴菌酿造技艺随日本各地的气候、原料与水源发展出不同做法，并延伸到清酒、烧酎、泡盛和味醂等酒类。传统不是固定配方，而是在酿造师实践、地方组织和新一代传承者之间不断校准的知识。", source:"日本国税厅 · 日本传统酿造技艺", href:"https://www.nta.go.jp/traditional_sake_making/english/index.htm"},
      {category:"ume", era:"江户时代至今", title:"和歌山：青梅收成与乡土保存", text:"和歌山县南部田边、南部一带的梅树栽培可追溯江户时代。青梅收成后浸渍成梅酒，既延长了季节果实的风味，也把梅产地、农家经验与家常饮用连在一起。", source:"和歌山县 · 梅酒与梅产地", href:"https://www.pref.wakayama.lg.jp/prefg/071700/d00220179.html"},
      {category:"ume", era:"1834 · 和歌山南部町", title:"地方梅酒作坊延续近两百年", text:"和歌山县地方档案记录，南部町东农园创立于1834年，持续围绕当地南高梅发展梅酒。酒款风格会随成熟度、浸渍方式和配方改变，映照同一产地如何把农作物转化为地方风味。", source:"和歌山县一番星 · 原酒梅酒产地档案", href:"https://ichibanboshi.pref.wakayama.lg.jp/en/product/02/"},
    ],
  },
  {
    id: "europe", name: "欧洲", label: "葡萄 · 谷物 · 植物香", x: 48, y: 42,
    places: ["苏格兰", "英国", "法国", "爱尔兰"],
    intro: "欧洲酒史既写在葡萄园地块与修院记录里，也写在蒸馏账册、港口贸易和城市啤酒厂中。每种酒背后，都是人与风土、技术和市场长期磨合的结果。",
    categories: [
      {id: "wine", label: "葡萄酒与风土"},
      {id: "whisky", label: "苏格兰威士忌"},
      {id: "gin-beer", label: "金酒与黑啤"},
    ],
    notes: [
      {category:"wine", era:"中世纪至今 · 勃艮第", title:"一块地，也能拥有自己的名字", text:"勃艮第的“Climats”是界线清晰的葡萄园地块。UNESCO记载，本笃会和熙笃会修士及勃艮第公爵自中世纪持续辨识、耕作并区分地块风土，让葡萄酒的风味与出产地点紧密相连，也形成独特的地方知识体系。", source:"UNESCO世界遗产 · 勃艮第葡萄园气候地块", href:"https://whc.unesco.org/en/list/1425/"},
      {category:"wine", era:"17世纪至今 · 香槟区", title:"气泡成为一项区域技艺", text:"香槟风格依靠瓶中二次发酵形成气泡，随后通过熟成、转瓶和除渣等工序调整酒体。葡萄来源、混酿判断和酒窖时间共同构成当地的专业体系；“香槟”也逐渐成为需要产区和规范共同维护的名称。", source:"Comité Champagne · 香槟酿造与产区", href:"https://www.champagne.fr/en/about-champagne/how-champagne-is-made"},
      {category:"whisky", era:"1494 · 苏格兰", title:"蒸馏首次见于王室账册", text:"苏格兰财政账册记载，1494年曾拨付麦芽给修士 John Cor 制作 aqua vitae（生命之水）。这条记录只是目前可查的早期书面证据，不代表蒸馏技艺始于该年；它让后来威士忌的谷物、蒸馏和熟成传统有了可追溯的历史坐标。", source:"苏格兰国家档案馆 · Exchequer Rolls", href:"https://www.nrscotland.gov.uk/learning-and-events/research-guides/exchequer-records/"},
      {category:"gin-beer", era:"工艺说明 · London Dry", title:"“伦敦干金酒”是风格，不是产地保证", text:"欧盟烈酒法规将 London gin 定义为一类按规定蒸馏和调味的金酒，并允许产品在其他地点生产。因此图鉴中的“伦敦干金酒”应理解为工艺风格名称；杜松子与植物香料才是辨认它的主要风味线索。", source:"欧盟法规 2019/787 · London gin定义", href:"https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019R0787"},
      {category:"gin-beer", era:"1759—1770年代 · 都柏林", title:"从圣詹姆斯门的啤酒厂开始", text:"Arthur Guinness于1759年在都柏林圣詹姆斯门签下啤酒厂租约，最初酿造麦芽啤酒；1770年代开始酿造porter。此后技艺和企业跨代延续，啤酒厂成为城市劳动、贸易与集体记忆的一部分；图鉴中的世涛黑啤可由此认识其都柏林脉络。", source:"Guinness Storehouse · 都柏林圣詹姆斯门", href:"https://www.guinness-storehouse.com/en/discover/story-of-guinness"},
    ],
  },
  {
    id: "north-america", name: "北美", label: "酒花 · 精酿", x: 20, y: 46,
    places: ["美国"],
    intro: "北美精酿文化把原料试验、地方酿造和社区酒吧重新连在一起。图鉴以波特兰 IPA 为入口，呈现酒花风味如何成为现代城市酒饮的一种表达。",
    categories: [
      {id: "brew", label: "地方酿造与精酿"},
      {id: "ipa", label: "IPA与酒花"},
    ],
    notes: [
      {category:"brew", era:"1854 · 波特兰", title:"商业啤酒融入港口城市生活", text:"俄勒冈州可核实的早期商业啤酒厂记录，见于1854年《Weekly Oregonian》的波特兰啤酒厂广告。后来移民、河运、铁路与本地农业共同塑造地区酿造业，啤酒逐渐成为工人社区、旅店与城市贸易的一部分。", source:"Oregon Encyclopedia · 俄勒冈酿造业", href:"https://www.oregonencyclopedia.org/articles/brewing-industry-in-oregon/"},
      {category:"brew", era:"1980 · 波特兰", title:"小型酿酒重新回到城市", text:"Cartwright Brewing于1980年开业，是俄勒冈微型酿造复兴的重要节点。小批量试酿让酿酒师重新尝试麦芽、酒花与不同风格，也让城市酒吧成为交流新风味的社区空间。", source:"Oregon Encyclopedia · 俄勒冈酿造业", href:"https://www.oregonencyclopedia.org/articles/brewing-industry-in-oregon/"},
      {category:"ipa", era:"1984 · 波特兰", title:"本地IPA与精酿酒吧兴起", text:"1984年，波特兰BridgePort推出IPA，Widmer Brothers和Portland Brewing也相继成立。地方酿酒与酒吧文化交织，鼓励人们按酒花香气、麦芽结构和个人口味探索风格，IPA逐渐成为这段城市精酿故事的代表。", source:"Oregon Encyclopedia · 俄勒冈酿造业", href:"https://www.oregonencyclopedia.org/articles/brewing-industry-in-oregon/"},
      {category:"brew", era:"1985 · 俄勒冈州", title:"法规为酒厂直售打开空间", text:"州档案记录，俄勒冈SB 813允许产量低于规定上限的酿酒厂在生产地点零售啤酒。酿酒师因此能在酒厂直接面对饮客，让品饮、反馈和社区聚会进入本地酿造文化。", source:"俄勒冈州档案馆 · 1985 Brewpub Bill", href:"https://sos.oregon.gov/archives/records/pages/brew-pub.aspx"},
      {category:"ipa", era:"当代 · 酒花表达", title:"IPA把香气推到前景", text:"图鉴中的波特兰 IPA以酒花带出柑橘、热带水果和松针气息。它适合搭配辛辣菜肴或汉堡；这种组合不只谈苦味平衡，也体现了精酿文化鼓励个人偏好和地方创作的特点。", source:"酒搭饮品图鉴 · 精酿IPA产地与风味档案", href:""},
    ],
  },
  {
    id: "africa", name: "非洲", label: "葡萄 · 谷物 · 蜂蜜", x: 43, y: 70,
    places: ["南非"],
    intro: "从开普葡萄园的山海风土，到蜂蜜酒和谷物发酵的地方传统，非洲酒文化展现了气候、作物与社群生活的多样联系。",
    categories: [{id:"wine", label:"开普葡萄酒"}, {id:"honey", label:"蜂蜜与谷物酒"}],
    notes: [
      {category:"wine", era:"1659 · 开普殖民地", title:"第一批葡萄酒写下开普风土", text:"开普地区的葡萄种植与酿酒在17世纪逐渐形成，山地、海风和地中海气候共同塑造葡萄成熟节奏。今天的酒乡路线把葡萄园、餐桌与景观旅行连接起来。", source:"South African Wine Industry Information & Systems · 产区资料", href:"https://www.sawis.co.za/"},
      {category:"wine", era:"当代 · 斯泰伦博斯—弗朗舒克", title:"葡萄园成为地方文化景观", text:"开普酒乡以山地葡萄园、庄园建筑和本地餐饮共同构成旅行体验。品酒不只围绕酒款，也让人理解水源、坡向、殖民贸易与当代社区之间的复杂关系。", source:"South African Tourism · Cape Winelands", href:"https://www.southafrica.net/"},
      {category:"honey", era:"地方传统 · 代际传承", title:"蜂蜜酒与谷物发酵", text:"非洲多地保留蜂蜜酒和谷物发酵饮品传统，常与婚礼、收获和社群聚会相关。不同地区原料和仪式差异很大，图鉴将其作为“地方发酵知识”入口，而不把一种做法概括成整个大陆。", source:"酒搭文化资料 · 地方发酵知识综述", href:""},
    ],
  },
  {
    id: "south-america", name: "南美洲", label: "马尔贝克 · 皮斯科 · 热带发酵", x: 28, y: 73,
    places: ["阿根廷", "智利"],
    intro: "安第斯山脉、太平洋海岸和高原气候，让南美洲形成葡萄酒、皮斯科与热带发酵饮品交错的风味版图。",
    categories: [{id:"wine", label:"安第斯葡萄酒"}, {id:"pisco", label:"皮斯科与蒸馏"}, {id:"ferment", label:"热带发酵"}],
    notes: [
      {category:"wine", era:"16世纪以来 · 安第斯山麓", title:"葡萄沿山脉找到新家", text:"西班牙殖民时期葡萄随航线进入南美，之后在安第斯山麓发展出适应高日照、昼夜温差和灌溉条件的葡萄园。门多萨与迈坡谷的酒旅路线，正是这种风土适应的现代延伸。", source:"Wines of Argentina · Mendoza wine region", href:"https://www.winesofargentina.org/"},
      {category:"wine", era:"19世纪至今 · 马尔贝克", title:"一个品种成为地方名片", text:"马尔贝克在门多萨形成鲜明的地方表达：高海拔、干燥气候和灌溉系统影响成熟度与结构。酒款介绍仍需回到具体产区与酒庄，避免把国家标签当作单一风味。", source:"Wines of Argentina · Malbec", href:"https://www.winesofargentina.org/"},
      {category:"pisco", era:"殖民时期至今 · 智利与秘鲁", title:"葡萄蒸馏连接海岸与高地", text:"皮斯科以葡萄为原料蒸馏，不同国家和产区对品种、蒸馏与陈年有各自规范。它既是餐饮文化的一部分，也提醒我们：同名酒种背后常有跨边界的历史与身份讨论。", source:"UNESCO · Pisco相关文化遗产资料", href:"https://ich.unesco.org/"},
    ],
  },
  {
    id: "oceania", name: "大洋洲", label: "凉爽葡萄园 · 海岛发酵", x: 82, y: 78,
    places: ["澳大利亚", "新西兰"],
    intro: "大洋洲的酒文化将南半球季节、海岛气候、移民农业与现代酒庄旅游结合起来，形成适合探索风土差异的酒旅线路。",
    categories: [{id:"australia", label:"澳洲酒乡"}, {id:"new-zealand", label:"新西兰海岛"}, {id:"beer", label:"精酿与苹果酒"}],
    notes: [
      {category:"australia", era:"19世纪至今 · 南澳", title:"巴罗萨：老藤与酒庄餐桌", text:"巴罗萨谷以老藤设拉子、酒庄餐桌和谷地景观建立起鲜明的酒旅形象。这里的文化价值不只在于酒款，也在于移民家庭、农业劳动与地方社区长期共同维护的产区身份。", source:"South Australian Tourism Commission · Barossa", href:"https://southaustralia.com/places-to-go/barossa"},
      {category:"australia", era:"当代 · 维多利亚", title:"雅拉河谷：冷凉气候的细腻表达", text:"雅拉河谷适合黑皮诺和起泡酒等冷凉气候风格，酒庄常把葡萄园、餐饮和自然景观结合。适合用“气候—品种—酒体”的方式理解，而不是只记住产区名称。", source:"Visit Victoria · Yarra Valley", href:"https://www.visitvictoria.com/regions/yarra-valley"},
      {category:"new-zealand", era:"当代 · 怀赫科岛", title:"海岛风土与城市酒旅", text:"怀赫科岛从奥克兰出发可达，葡萄园与海岸景观紧密相连。海风、坡地和岛屿交通共同构成酒旅体验，也让酒成为城市周末文化的一部分。", source:"Tourism New Zealand · Waiheke Island", href:"https://www.newzealand.com/"},
    ],
  },
];
let cultureRegion = "china";
let cultureCategory = "all";
let catalogFilter = "全部";

function cultureRegionForDrink(drink) {
  const place = String(drink.place || "");
  return cultureRegions.find(region => region.places.some(name => place.includes(name)))?.id || "china";
}

function cultureHistory() {
  const region = cultureRegions.find(item => item.id === cultureRegion) || cultureRegions[0];
  const drinks = state.drinks.filter(drink => cultureRegionForDrink(drink) === region.id);
  const featured = drinks.slice(0, 4);
  const notes = cultureCategory === "all"
    ? region.notes
    : region.notes.filter(note => note.category === cultureCategory);
  const categories = [
    {id:"all", label:"全部脉络"},
    ...region.categories.filter(category => region.notes.some(note => note.category === category.id)),
  ];
  const visibleNotes = notes.length ? notes : region.notes;
  return `<section class="heritage-head">
      <div>
        <div class="eyebrow">PLACE · CRAFT · TABLE</div>
        <h1>酒，从风土走来</h1>
        <p>沿着产地与酿造线索，读一段酒文化的地域故事。</p>
      </div>
      <div class="button-row">
        <button type="button" data-go="graph" class="btn">${icon("network")}探索风味星图</button>
        ${btn("酒款图鉴", "catalog", "secondary")}
        ${btn("AI 酒饮推荐", "recommend", "secondary")}
      </div>
    </section>
    <section class="heritage-explorer">
      <div class="heritage-map-panel">
        <div class="heritage-panel-head">
          <div><div class="eyebrow">ORIGIN MAP</div><h2>从哪里开始认识一杯酒</h2></div>
          <span class="heritage-count">${state.drinks.length} 款酒饮</span>
        </div>
        <div class="heritage-map" role="group" aria-label="选择酒文化地域">
          <svg viewBox="0 0 800 350" preserveAspectRatio="none" aria-hidden="true">
            <path class="map-land" d="M78 74 116 54 159 65 180 88 169 111 190 129 173 151 184 181 160 205 149 245 122 272 99 244 105 214 82 198 76 164 58 147 72 118 54 94Z"/>
            <path class="map-land" d="m326 88 26-20 34 8 16 23-10 20 20 13-9 29-24 13-10 32-26 13-9 42-19 29-16-26 8-34-20-23 13-24-9-25 16-21-10-23 16-26Z"/>
            <path class="map-land" d="m386 94 29-23 45 8 21-21 61 15 33 24 53 4 31 25-13 31-34 11-9 30-34 11-24 33-47-7-18 24-33-16-5-31-31-16 12-23-25-16 18-25-34-15 4-24-35-5Z"/>
            <path class="map-land map-island" d="m646 178 19 11-7 29-13 14-10-19Z"/>
            <path class="map-land map-island" d="m589 218 20 11 6 28-16 24-14-22-12-15Z"/>
            <path class="map-route" d="M160 136 C260 62 340 72 421 125 S574 154 622 147"/>
            <circle class="map-star" cx="421" cy="125" r="5"/><circle class="map-star" cx="622" cy="147" r="5"/>
          </svg>
          ${cultureRegions.map(item => {
            const noteCount = item.notes.length;
            return `<button type="button" class="culture-region ${region.id === item.id ? "active" : ""}"
              data-culture-region="${item.id}" aria-pressed="${region.id === item.id}"
              style="--pin-x:${item.x}%;--pin-y:${item.y}%">
              <i aria-hidden="true"></i><span>${esc(item.name)}</span><small>${noteCount}篇</small>
            </button>`;
          }).join("")}
          <div class="map-caption">产地分布示意 · 选择地域查看文化脉络</div>
        </div>
        <div class="region-switch" role="group" aria-label="按地域浏览">
          ${cultureRegions.map(item => `<button type="button" class="tag ${region.id === item.id ? "active" : ""}"
            data-culture-region="${item.id}" aria-pressed="${region.id === item.id}">${esc(item.name)}</button>`).join("")}
        </div>
      </div>
      <article class="heritage-story" aria-live="polite">
        <header class="heritage-story-head">
          <div class="eyebrow">${esc(region.label)}</div>
          <h2>${esc(region.name)} · 风土与酒史</h2>
          <p>${esc(region.intro)}</p>
        </header>
        <div class="heritage-categories" role="group" aria-label="按酒类文化脉络筛选">
          ${categories.map(category => `<button type="button" class="heritage-category ${cultureCategory === category.id ? "active" : ""}"
            data-history-category="${category.id}" aria-pressed="${cultureCategory === category.id}">${esc(category.label)}</button>`).join("")}
        </div>
        <div class="heritage-timeline" id="culture-history-timeline" aria-live="polite">
          ${visibleNotes.map((note, index) => `<article class="heritage-moment" id="heritage-moment-${index}" data-history-moment="${index}" style="--history-index:${index}">
            <button type="button" class="heritage-step" data-history-step="${index}" aria-label="定位第 ${index + 1} 段：${esc(note.title)}">
              <span>${String(index + 1).padStart(2, "0")}</span>
            </button>
            <div class="heritage-moment-copy">
              <small>${esc(note.era)}</small><h3>${esc(note.title)}</h3><p>${esc(note.text)}</p>
              ${note.href
                ? `<a class="heritage-citation" href="${esc(note.href)}" target="_blank" rel="noopener noreferrer">${esc(note.source)} ↗</a>`
                : `<span class="heritage-citation">${esc(note.source)}</span>`}
            </div>
          </article>`).join("")}
        </div>
        <p class="heritage-source-note">按产地与酒种整理；考古证据、史料记载和当代法规分别标明，不将推测写成定论。</p>
      </article>
    </section>
    <section class="section heritage-featured">
      ${head(region.name + " · 代表酒款", `<span class="heritage-count">${drinks.length} 款相关酒饮</span>`)}
      <div class="heritage-drink-grid">
        ${featured.map(drink => `<article class="heritage-drink">
          <button type="button" class="heritage-drink-image" data-go="drink/${esc(drink.id)}" aria-label="查看${esc(drink.name)}">
            <img src="${art(drink.id)}" alt="" loading="lazy">
          </button>
          <div class="heritage-drink-copy">
            <small>${esc(drink.place)} · ${esc(drink.kind)}</small>
            <h3>${esc(drink.name)}</h3>
            <p>${esc(drink.story)}</p>
            <button type="button" class="plain" data-go="drink/${esc(drink.id)}">读产地故事${icon("next")}</button>
          </div>
        </article>`).join("")}
      </div>
      ${drinks.length > featured.length ? `<div class="heritage-more">${btn("查看该地域全部酒款", "catalog", "secondary")}</div>` : ""}
    </section>`;
}

function focusHistoryMoment(index) {
  const target = $(`#heritage-moment-${Number(index)}`);
  if (!target) return;
  document.querySelectorAll(".heritage-moment.is-highlighted").forEach(item => item.classList.remove("is-highlighted"));
  target.classList.add("is-highlighted");
  target.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    block: "nearest",
  });
}

function culture(food = false, catalog = false) {
  if (!food && !catalog) return cultureHistory();
  const source = catalog
    ? state.drinks.filter(drink => cultureRegionForDrink(drink) === cultureRegion)
    : state.drinks;
  const kinds = ["全部", ...new Set(source.map(drink => drink.kind))];
  const list = source.filter(drink => catalogFilter === "全部" || drink.kind === catalogFilter);
  return `<section class="culture-cover">

      <h1>${food ? "餐酒风味搭配" : catalog ? cultureRegions.find(region => region.id === cultureRegion)?.name + "酒款图鉴" : "饮品图鉴"}</h1>
      <p>${food ? "从一道菜开始，挑一杯合适的饮品。" : `从 ${source.length} 款饮品出发，了解产地、酿造工艺、风味与搭餐。`}</p>
      <div class="button-row">
        <button type="button" data-go="graph" class="btn">${icon("network")}风味知识图谱</button>
        ${btn(food ? "返回酒文化" : "返回历史地图", "culture", "secondary")}
      </div>
    </section>
    <section class="section">
      ${head(food ? "搭餐建议" : "全部酒款", `<button type="button" class="plain" data-go="${food ? "catalog" : "food"}">${food ? "返回图鉴" : "餐酒搭配"}${icon("next")}</button>`)}
      <div class="tabbar" role="group" aria-label="按工艺筛选">
        ${kinds.map(kind => `<button type="button" class="tag ${kind === catalogFilter ? "active" : ""}" aria-pressed="${kind === catalogFilter}" data-kind="${esc(kind)}">${esc(kind)}</button>`).join("")}
      </div>
      <div class="knowledge-grid">${list.map(drink => `<article class="knowledge-card">
        <img src="${art(drink.id)}" alt="${esc(drink.name)}" loading="lazy">
        <div class="knowledge-copy">
          <small>${esc(drink.kind)} · ${esc(drink.place)}</small>
          <h3>${esc(drink.name)}</h3>
          <p class="knowledge-flavor">${esc(drink.flavor)}</p>
          <p class="knowledge-note">${esc(food ? drink.food : drink.story)}</p>
          <button class="plain" type="button" data-go="drink/${esc(drink.id)}">查看详情${icon("next")}</button>
        </div>
      </article>`).join("")}</div>
    </section>`;
}

function drinkDetail(id) {
  const drink = state.drinks.find(row => row.id === id);
  if (!drink) return culture();
  const posted = mine("tasting", null).some(row => row.body.target === id);
  return `<button type="button" class="plain return" data-go="culture">${icon("back")}返回酒文化</button>
    <article class="panel drink-detail">
      <img src="${art(id)}" alt="${esc(drink.name)}">
      <div>
        <div class="eyebrow">TASTING NOTES</div>
        <h1>${esc(drink.name)}</h1>
        <p>${esc(drink.place)} · ${esc(drink.kind)} · ${esc(drink.flavor)} · 参考 ¥${esc(drink.price)}</p>
        <h3>风土故事</h3><p>${esc(drink.story)}</p>
        <h3>餐酒搭配</h3><p>${esc(drink.food)}</p>
        <div class="button-row">${btn("在图谱中查看", "graph/" + id, "btn") + btn("AI 酒饮推荐", "recommend")}</div>
      </div>
    </article>
    <section class="section panel tasting-panel">
      <h2>品鉴评论</h2>
      <div id="tasting-comments" data-drink="${esc(id)}" aria-live="polite"><p class="muted">正在读取评论…</p></div>
      ${posted ? '<p class="muted">你已发表品鉴评论。</p>' : form("tasting",
        '<input type="hidden" name="target" value="' + esc(id) + '">' +
        input("公开昵称", "name", 'maxlength="22"') +
        '<label class="field">品鉴感受<textarea name="detail" required maxlength="500" rows="3"></textarea></label>' +
        '<label class="tasting-confirm"><input type="checkbox" name="tasted" value="1" required> 我喝过这款饮品</label>',
        "发表评论")}
    </section>`;
}

async function loadDrinkComments() {
  const list = $("#tasting-comments", app);
  if (!list) return;
  try {
    const {comments} = await api("/api/drinks/" + encodeURIComponent(list.dataset.drink) + "/comments");
    list.innerHTML = comments.map(({body, created}) => `<article class="tasting-comment">
      <header><strong>${esc(body.name)}</strong> <small>${esc(new Date(created * 1000).toLocaleDateString("zh-CN"))}</small></header>
      <p>${esc(body.detail)}</p>
    </article>`).join("") || '<p class="muted">还没有品鉴评论。</p>';
  } catch {
    list.textContent = "暂时无法读取评论，请刷新后重试。";
  }
}

function recommend(agentMode) {
  const multi = "多智能体 · 分歧与投票";
  const single = "单智能体 · 偏好排序";
  return heading("AI 酒饮推荐", "告诉我们你的口味和预算。可以按偏好排序，或让风味、搭餐、预算和风土四位顾问一起选。", "TASTE MATCH") +
    '<div class="panel">' + form("recommend",
      '<input type="hidden" name="city" value="' + esc(currentCity) + '">' +
      select("推荐方式", "mode", [multi, single], agentMode === "single" ? single : multi) +
      select("偏好的主风味", "flavor", ["果香", "醇厚", "清爽"]) +
      select("工艺类型偏好", "kind", ["都可以", "发酵", "蒸馏", "无酒精"]) +
      input("单杯/单份预算（元）", "budget", 'type="number" min="1" max="3000"', 80) +
      select("饮用场景", "context", ["配晚餐", "聊天", "风味探索"]), "为我推荐") + '</div>';
}

function recResult(result) {
  if (!result.ranking.length) return "没有符合当前预算和工艺偏好的饮品，试试调整预算或工艺。";
  const lookup = id => state.drinks.find(drink => drink.id === id);
  const ranking = result.ranking.map(({id, score, votes}, index) => {
    const drink = lookup(id);
    const metric = result.agents.length ?
      `初选 ${score} 分${votes == null ? "" : ` · 决选 ${votes} 票`}` : `综合匹配 ${score} / 100`;
    return `<li>
      <button type="button" class="rec-drink" data-go="drink/${esc(id)}">
        <img src="${art(id)}" alt="">
        <span>
          <strong>${index + 1}. ${esc(drink.name)}</strong>
          <small>${esc(drink.place)} · ${esc(drink.kind)} · 参考 ¥${esc(drink.price)}</small>
          <small>${esc(metric)}</small>
          <small>搭餐 · ${esc(drink.food)}</small>
        </span>
        ${icon("next")}
      </button>
    </li>`;
  }).join("");
  const agents = result.agents.map(agent => `<details class="rec-agent">
    <summary>${esc(agent.name)}首选 ${esc(lookup(agent.first).name)}</summary>
    <p>${esc(agent.reason)}</p>
    <p>决选投票（${esc(agent.runoff.map(id => lookup(id).name).join(" / "))}）${esc(agent.runoff_reason)}</p>
  </details>`).join("");
  return `${result.engine ? `<span class="chip">${esc(result.engine)}</span>` : ""}
    <p><strong>推荐理由</strong>　${esc(result.reason)}</p>
    <ol class="rec-ranking">${ranking}</ol>${agents}`;
}

function mix() {
  return heading("手工特调工坊", "利用手边鲜果与茶底，调制一杯清爽零酒精特调。", "MIXING STUDIO") + '<div class="panel">' +
    form("mix", select("主风味鲜果", "fruit", ["柚子", "莱姆", "青梅", "莓果"]) + select("茶与气泡基底", "base", ["苏打水", "冷泡乌龙", "气泡茶"]) +
      select("酸甜平衡", "taste", ["偏酸", "清爽", "偏甜"]), "生成特调配方") + '</div>';
}

function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const q = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q));
}

function requestLbs(button) {
  if (navigator.userAgent.includes("JiudaApp")) {
    location.assign("/__jiuda_android_location");
    return;
  }
  if (!navigator.geolocation) { toast("当前浏览器不支持定位，请先选择城市。"); return; }
  button.disabled = true;
  button.textContent = "正在定位…";
  navigator.geolocation.getCurrentPosition(pos => {
    lbsPosition = {lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy || 0)};
    render();
    toast("已按当前位置更新酒水地图。");
  }, error => {
    button.disabled = false;
    button.textContent = "使用当前位置";
    toast(error.code === 1 ? "定位权限未开启，请选择城市继续。" : "暂时无法获取位置，请选择城市继续。");
  }, {enableHighAccuracy: true, timeout: 8000, maximumAge: 300000});
}

function mapPage() {
  const cityCoord = CITY_COORDS.find(([name]) => name === currentCity);
  const anchor = lbsPosition || (cityCoord ? {lat: cityCoord[1], lng: cityCoord[2]} : null);
  const allVenues = [...TRAVEL_VENUES, ...state.venues];
  const localVenues = allVenues.filter(v => belongsToCity(v.city || v.area, currentCity));
  const pool = lbsPosition
    ? allVenues.filter(v => v.lat && distanceKm(anchor, v) <= 120)
    : localVenues;
  const ranked = pool
    .map((venue, index) => ({...venue, _index: index, distance: anchor && venue.lat ? distanceKm(anchor, venue) : null}))
    .sort((a, b) => (a.distance ?? 99999) - (b.distance ?? 99999) || a._index - b._index);
  const displayVenues = ranked.slice(0, 10);
  const coords = [[28, 62], [68, 28], [50, 48], [35, 30], [74, 66]];
  const locationLabel = lbsPosition ? "当前位置附近" : currentCity;
  const cards = displayVenues.map(v => venueCard(v, v.city || currentCity)).join("") ||
    '<p class="map-empty">当前区域暂时没有收录推荐。可以切换城市，或使用当前位置重新搜索。</p>';
  const candidates = (state.candidate_venues || []).filter(v => belongsToCity(v.city || v.area, currentCity) || !lbsPosition);
  const candidateCards = candidates.map(v => venueCard(v, v.city || currentCity)).join("") ||
    '<p class="map-empty">暂无待选宝藏店铺，快来推荐你心仪的小馆吧。</p>';
  const nominateFields = input("店铺名称", "name", 'maxlength="40" placeholder="例如：胡同口小酒馆"') +
    input("所在城市", "city", 'maxlength="16"', currentCity) +
    input("片区 / 商圈", "area", 'maxlength="24" placeholder="例如：玉林 / 静安"') +
    input("详细地址", "venue", 'maxlength="80" placeholder="例如：玉林西路 88 号"') +
    input("风格特色", "style", 'maxlength="60" placeholder="例如：精酿 · 慢聊清吧"') +
    textarea("推荐理由", "guide", 200);
  return heading("酒水地图 · " + locationLabel, "按当前位置或城市浏览酒馆、酒庄与酒旅路线；点击卡片可打开地图导航。", "LBS WINE MAP",
      '<div class="button-row"><button type="button" class="btn" data-lbs>使用当前位置</button><button type="button" class="secondary" data-pick-city>切换城市</button></div>') +
    '<div class="map-shell"><div class="map-toolbar"><span class="map-status">' + (lbsPosition ? "已启用 LBS · 仅显示 120 km 内推荐" : "城市模式 · 仅显示当前城市") + '</span><span class="map-status">' + displayVenues.length + ' 条推荐</span></div><div class="map">' + displayVenues.slice(0, 5).map((v, i) =>
      '<button type="button" class="map-pin" data-venue-name="' + esc(v.name) + '" data-venue-city="' + esc(v.city || currentCity) + '" data-venue-addr="' + esc(v.venue) + '" data-venue-style="' + esc(v.style) + '" style="left:' + coords[i][0] + '%;top:' + coords[i][1] + '%">' + icon("pin") + '<span>' + esc(v.area) + '</span></button>'
    ).join("") + '<div class="map-center" aria-hidden="true"></div></div></div><p class="muted map-note">推荐包含本地小馆、酒庄路线和城市酒旅攻略；推荐店铺 7 天内反对 ≥ 5 且多于赞同将降级为待选。</p><div class="grid map-results">' +
    cards + '</div>' +
    '<section class="section">' + head("用户共创 · 待选宝藏店铺", `<small>${candidates.length} 家待选</small>`) +
      '<p class="muted map-note">待选店铺 30 天内赞同 ≥ 5 且净赞同 ≥ 4 将永久加入推荐；欢迎投票评级。</p>' +
      '<div class="grid map-results">' + candidateCards + '</div>' +
      '<details class="panel map-nominate"><summary>推荐我心中的宝藏店铺（进入待选）' + icon("down") + '</summary>' +
        form("nominate-venue", nominateFields, "提交推荐到待选") +
      '</details>' +
    '</section>';
}

function venueCard(venue, cityName = currentCity) {
  const query = (venue.city || cityName) + " " + (venue.venue || venue.name);
  const distance = venue.distance == null ? "" : '<span class="map-distance">' + (venue.distance < 1 ? Math.round(venue.distance * 1000) + " m" : venue.distance.toFixed(1) + " km") + '</span>';
  const stageChip = venue.stage === "candidate"
    ? '<span class="chip" data-state="candidate">待选</span>'
    : (venue.co_created ? '<span class="chip" data-state="recommended">共创推荐</span>' : '');
  const voteBar = venue.id
    ? `<button type="button" class="secondary vote-btn ${venue.my_vote === 1 ? "active" : ""}" data-venue-vote="${esc(venue.id)}" data-vote="1">赞同 ${venue.up_count ?? 0}</button>` +
      `<button type="button" class="secondary vote-btn ${venue.my_vote === -1 ? "active" : ""}" data-venue-vote="${esc(venue.id)}" data-vote="-1">反对 ${venue.down_count ?? 0}</button>`
    : "";
  return '<article class="card map-card"><div class="map-card-meta"><span class="chip">' + esc(venue.city || cityName) + '</span>' + stageChip + distance + '</div><h3>' + esc(venue.name) + '</h3><p>' + esc(venue.venue) + '</p><p>' + esc(venue.style || venue.detail || "合作微醺空间") + '</p>' + (venue.guide ? '<p class="map-guide">' + esc(venue.guide) + '</p>' : '') + '<div class="button-row"><a class="secondary" href="https://uri.amap.com/search?keyword=' + encodeURIComponent(query) + '" target="_blank" rel="noopener noreferrer">打开地图导航 ↗</a>' + voteBar + '</div></article>';
}

function squarePage() {
  const soberDays = mine("sober").length;
  const posts = state.posts.map(row => block(row.title, row.body.detail)).join("");
  return `<header class="square-head row">
      <div><div class="eyebrow">COMMUNITY</div><h1>酒搭广场</h1></div>
      <button type="button" class="secondary" data-go="match">${icon("users")}找酒搭</button>
    </header>
    <section class="grid-2 community">
      <article class="card">
        <h3>${icon("heart")}戒酒打卡社区</h3>
        <p>你已累计清醒打卡 <strong>${soberDays}</strong> 天。和同伴聊聊今天的感受。</p>
        <div class="button-row">
          ${action("今日打卡", "sober", "today")}${btn("互助社区", "sober")}${btn("一分钟冥想", "meditate")}
        </div>
      </article>
      <article class="card">
        <h3>${icon("shield")}酒搭护卫队</h3>
        <p>遇到强行劝酒可以在这里反馈，也欢迎你加入志愿护卫队。</p>
        <div class="button-row">
          ${btn("进入护卫队", "guard", "btn")}${btn("现场应急", "emergency")}${btn("体验反馈", "feedback")}
        </div>
      </article>
    </section>
    <div class="square-content">
      <section class="section">
        ${head("发布动态")}
        <div class="panel">${form("post", input("标题", "title", 'maxlength="60" placeholder="分享一次小聚或同城见闻"') +
          textarea("内容", "detail"), "发布到广场")}</div>
      </section>
      <section class="section">
        ${head("最新动态", `<small>共 ${state.posts.length} 条</small>`)}
        <div class="stack">${posts || emptyState("chat", "还没有公开动态", "来分享第一条见闻吧。", "")}</div>
      </section>
    </div>`;
}

function soberCommunity() {
  const items = state.sober;
  return heading("戒酒打卡社区", "记录每一天的清醒与克制，也可以向同伴倾诉与互助。", "ONE DAY AT A TIME", btn("返回广场", "square")) +
    '<div class="panel"><h3>已累计清醒打卡 ' + mine("sober").length + ' 天</h3><p>每一次主动选择清醒，都值得被认真记录。</p><div class="button-row">' +
      action("今日打卡", "sober", "today", "btn") + btn("一分钟冥想", "meditate") + btn("优势发现记录", "strength") + '</div></div>' +
    '<div class="panel"><h3>发布互助留言</h3>' +
      form("support", input("留言标题", "title", 'maxlength="60"') + textarea("分享你的经验或需要的支持", "detail"), "发布互助留言") + '</div>' +
    '<section class="section">' + head("同伴互助留言") + '<div class="stack">' +
      (items.length ? items.map(row => block(row.title, row.body.detail)).join("") : block("暂无公开互助留言", "写下第一条鼓励彼此的话吧。")) + '</div></section>';
}

function guardPage() {
  return heading("酒搭护卫队", "记录不当劝酒与现场秩序问题，或申请成为社区志愿护卫。", "COMMUNITY GUARD", btn("返回广场", "square")) +
    '<div class="split">' +
      '<div class="panel"><h3>提交护卫记录 / 志愿申请</h3>' +
        form("guard", input("事件或申请标题", "title", 'maxlength="60" placeholder="例如：现场秩序反馈 / 申请加入护卫队"') + textarea("详细情况说明", "detail"), "提交至管理端") +
      '</div>' +
      '<div class="stack">' +
        block("护卫队公约", "坚持自愿饮用与以茶代酒原则，反对任何形式的强行劝酒；线下聚会优先选择明亮公共场所。", btn("打开会场应急卡", "emergency", "btn") + btn("开启酒蒙子宿醉保护", "protection")) +
      '</div>' +
    '</div>';
}

let authMode = "login";

function authCard() {
  const isReg = authMode === "register";
  const fields = input("账号（用户名 / 手机号）", "username", 'maxlength="24" autocomplete="username" placeholder="2–24 个字符"') +
    (isReg ? input("邮箱地址（需验证后注册）", "email", 'type="email" maxlength="100" autocomplete="email" placeholder="例如：name@qq.com"') +
      '<div class="button-row"><button type="button" class="secondary" data-send-register-code>发送注册验证码</button></div>' +
      input("6 位邮箱验证码", "code", 'inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="输入邮箱收到的 6 位验证码"') : "") +
    input("密码", "password", `type="password" maxlength="64" autocomplete="${isReg ? "new-password" : "current-password"}" placeholder="至少 6 位"`) +
    (isReg ? input("确认密码", "confirm", 'type="password" maxlength="64" autocomplete="new-password" placeholder="再次输入密码"') : "");
  return `<section class="panel auth-card">
    <div class="auth-tabs" role="tablist" aria-label="登录或注册">
      <button type="button" role="tab" data-auth-tab="login" aria-selected="${!isReg}">登录</button>
      <button type="button" role="tab" data-auth-tab="register" aria-selected="${isReg}">注册</button>
    </div>
    <p class="status-text">${isReg ? "需通过真实邮箱验证码验证后完成注册。" : "登录你的酒搭账号，进入应用并同步个人名片、好友与饮酒记录。"}</p>
    ${form(isReg ? "auth-register" : "auth-login", fields, isReg ? "注册并登录" : "登录")}
  </section>`;
}

function authScreen() {
  return `<div class="auth-gate">
    ${heading("欢迎来到酒搭", "请先登录或注册账号后再进入应用；新用户将拥有全新的个人空间与记录。", "DEEPDRINK · ACCOUNT")}
    ${authCard()}
  </div>`;
}

function privatePage() {
  const profile = mine("profile")[0];
  const stats = state.self_stats;
  const user = state.user;
  const fields = input("我的昵称", "title", 'maxlength="22" placeholder="希望大家怎么称呼你？"', profile?.title || "") +
    input("常驻城市与商圈", "area", 'maxlength="22" placeholder="例如：' + esc(currentCity) + ' · 核心商圈"', profile?.body.area || (currentCity + " · ")) +
    select("组局偏好", "vibe", ["聊天", "音乐", "品鉴"], profile?.body.vibe) +
    select("喜欢的风味", "flavor", ["清爽", "果香", "醇厚"], profile?.body.flavor);
  const shortcut = (label, to, symbol) => `<button type="button" data-go="${to}">${icon(symbol)}${label}</button>`;
  const inbox = state.incoming.length ? `${state.incoming.map(row => row.body.sender).join("、")} 向你发送了搭友邀约。` : "还没有收到搭友邀约。";
  const friendNotice = state.friend_requests?.length ? `有 ${state.friend_requests.length} 条好友申请待处理。` : "没有待处理的好友申请。";
  return `<div class="account">
    <div class="stack">
      ${user ? "" : authCard()}
      <section class="profile-card panel">
        <header class="profile-banner">
          <div class="person">
            <span class="avatar">${profile ? esc([...profile.title][0]) : (user ? esc([...user.username][0]) : icon("person"))}</span>
            <div><h1>${esc(profile?.title || user?.username || "我的酒搭")}</h1>
              <p>${user ? `<span class="auth-badge">已登录：${esc(user.username)}</span> ` : ""}${user?.email_verified ? `<span class="auth-badge">已验证邮箱：${esc(user.email)}</span> ` : ""}${profile ? esc(profile.body.area + " · " + profile.body.vibe + " · " + profile.body.flavor) : "公开名片，让同城搭友认识你。"}</p>
            </div>
          </div>
          <div class="rating">
            <span><strong>${esc(stats.score ?? "—")}</strong>信誉分</span>
            <span><strong>${esc(stats.manners ?? "—")}</strong>酒品分</span>
            <span><strong>${stats.positive}</strong>好评</span>
          </div>
        </header>
        <details ${profile ? "" : "open"}>
          <summary>${profile ? "编辑搭友名片" : "创建搭友名片"}${icon("down")}</summary>
          ${form("profile", fields, profile ? "更新公开名片" : "保存并公开搭友名片")}
        </details>
        ${profile ? `<p class="profile-feedback">评价反馈 · ${esc(stats.improve)}</p>` : ""}
        ${user ? `<details ${user.email_verified ? "" : "open"}>
          <summary>${user.email_verified ? `邮箱已验证（${esc(user.email)}）` : "绑定并验证邮箱"}${icon("down")}</summary>
          <form data-form="verify-email">
            ${input("邮箱地址", "email", 'type="email" maxlength="100" placeholder="例如：name@example.com"', user.email || "")}
            <div class="button-row">
              <button type="button" class="secondary" data-send-email-code>发送验证码</button>
            </div>
            ${input("6 位数字验证码", "code", 'inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="输入 6 位验证码"')}
            <button class="btn" type="submit">${user.email_verified ? "更换并验证邮箱" : "验证邮箱"}</button>
            <div class="result" role="status"></div>
          </form>
        </details>` : ""}
        ${user ? `<div class="profile-logout"><button type="button" class="secondary logout-btn" data-logout>退出登录</button></div>` : ""}
      </section>
      <article class="panel inbox"><h3>${icon("chat")}搭友邀约</h3><p>${esc(inbox)}</p><p>${esc(friendNotice)}</p><div class="button-row">${btn("查看通知", "notifications")}${btn("处理好友申请", "following")}</div></article>
    </div>
    <div class="stack">
      <section class="panel account-tools">
        <h3>好友与组局</h3>
        <p>好友 ${state.friend_ids?.length || mine("follow").length} 人 · 已报名 ${mine("join").length} 场</p>
        <div class="shortcuts">
          ${shortcut("我的好友", "following", "users")}${shortcut("找酒搭", "match", "glasses")}
          ${shortcut("扫一扫", "scan", "qr")}${shortcut("建议反馈", "feedback", "spark")}
        </div>
      </section>
      <section class="panel account-tools">
        <div class="row"><h3>安全与记录</h3>${btn("安全守护", "safety", "plain")}</div>
        <div class="shortcuts">
          ${shortcut("微醺检测", "observe", "camera")}${shortcut("宿醉保护", "protection", "shield")}
          ${shortcut("饮酒记录", "checkin", "wine")}${shortcut("酒量拟合", "estimate", "network")}
        </div>
      </section>
      <section class="panel account-links">
        <h3>会员与服务</h3>
        ${[["会员中心","vip"],["充值中心","recharge"],["礼券中心","coupons"],["合作商家","shops"],["电脑管理端","/admin"]]
          .map(([label,to]) => `<button type="button" data-go="${to}">${label}${icon("next")}</button>`).join("")}
        ${inApp ? "" : `<a href="/download/jiuda.apk" download="jiuda.apk">下载酒搭 Android 客户端${icon("download")}</a>`}
      </section>
    </div>
  </div>`;
}

window.addEventListener("pagehide", () => stopQrScan());

function safety() {
  return heading("安全与酒量守护", "从喝前状态评估到回家平安确认，重要工具集中于此。", "SAFETY & CARE") +
    '<div class="grid-2">' +
      block("微醺检测", state.pulse ? "15 秒视频分析面部脉搏信号，结果仅供研究参考。" : "视频分析暂未启用。", btn(state.pulse ? "查看检测" : "查看说明", "observe", "btn")) +
      block("宿醉保护（酒蒙子模式）", "设定平安确认截止时间；到期未取消时由联系服务自动发出提醒。", btn("设置宿醉保护", "protection")) +
      block("会场紧急协助", "一键拨打 120 或紧急联系人，查看急性酒精中毒应急指引。", btn("打开应急卡", "emergency")) +
      block("历史酒量记录与拟合", "记录每次饮用克数与时长，基于 XGBoost 拟合个人历史摄入参考。", btn("酒量记录与估计", "estimate")) +
    '</div>';
}

function formatObserveCard(title, item) {
  const bpmText = item.bpm != null ? item.bpm + " 次/分" : "0（未测得）";
  const shareText = item.pulse_peak_share != null ? (item.pulse_peak_share * 100).toFixed(1) + "%" : "—";
  const lines = [
    "<strong>" + esc(title) + " · " + esc(item.label) + "</strong>",
    "<p>模型：" + esc(item.model_name || "GBDT") + "（" + esc(item.mode || "FacePhys rPPG + GBDT") + "）</p>",
    "<p>醉酒倾向分：" + esc(item.score) + "（阈值 " + esc(item.threshold) + "） · 估计心率：" + esc(bpmText) + " · 脉搏频谱峰占比：" + esc(shareText) + "</p>",
  ];
  if (item.pulse_quality) lines.push("<p>rPPG 信号状态：" + esc(item.pulse_quality) + "</p>");
  if (item.true_label) lines.push("<p>数据集标注：" + esc(item.true_label) + "（划分：" + esc(item.partition) + "）</p>");
  return '<div class="panel">' + lines.join("") + "</div>";
}

function observeOverviewHtml(meta) {
  if (!meta) return '<p class="status-text">正在加载模型与特征库信息…</p>';
  const archNames = Object.entries(meta.archives || {}).filter(([, ok]) => ok).map(([name]) => name);
  const feats = meta.fusion_model?.feature_sizes || {};
  const featText = Object.entries(feats).map(([k, v]) => k + " (" + v + ")").join(" + ");
  const sourceOptions = (meta.sources || []).map(item =>
    '<option value="' + esc(item.source_id) + '">' + esc(item.source_id) + " · " + esc(item.partition) + " · " + esc(item.true_label) + (item.has_video ? " [含原视频]" : "") + "</option>"
  ).join("");
  return '<div class="panel"><h3>已接入基座与多模态特征</h3>' +
    "<p>rPPG 基座：" + esc(meta.rppg_backbone) + "</p>" +
    "<p>摄像头分类器：" + esc(meta.camera_model?.name) + "（" + esc(meta.camera_model?.features) + " 维：45 维 RGB + 6 维 FacePhys）</p>" +
    "<p>多模态融合分类器：" + esc(meta.fusion_model?.name) + "（" + esc(meta.fusion_model?.features) + " 维，" + esc(meta.fusion_model?.joined_sources) + " 个源视频，" + esc(meta.fusion_model?.rgb_videos) + " 条 RGB 提取）</p>" +
    (featText ? "<p>特征构成：" + esc(featText) + "</p>" : "") +
    "<p>已挂载数据集归档（" + archNames.length + "）：" + esc(archNames.join("、")) + "</p></div>" +
    (sourceOptions ? '<div class="panel"><h3>DIF 数据集样本交叉验证</h3><p>选择已提取的多模态样本，同时运行 Fusion GBDT（含 open_chunks / open_chunks2 / opensmile / vgg_face7 / rgb / rPPG）与原视频 FacePhys + Camera GBDT。</p>' +
      '<form data-form="observe-source"><label class="field">选择数据集视频 ID<select name="source_id">' + sourceOptions + "</select></label>" +
      '<button class="secondary" type="submit">验证该样本</button><div class="result" role="status"></div></form></div>' : "");
}

async function ensureResearchMeta() {
  if (researchMeta || !state?.pulse) return;
  try {
    researchMeta = await api("/api/research/overview");
    const box = $("#observe-meta");
    if (box) box.innerHTML = observeOverviewHtml(researchMeta);
  } catch { /* Keep main upload flow usable. */ }
}

function observe() {
  if (!state.pulse) return heading("微醺检测", "脉搏信号和面部画面共同参与研究分类。", "rPPG · LIVE CHECK") +
    block("此入口暂未启用完整分类", "启用脉搏分析后才能开启实时微醺检测。");
  setTimeout(ensureResearchMeta, 0);
  const canLive = Boolean(navigator.mediaDevices?.getUserMedia);
  const httpWarn = !canLive && location.protocol === "http:" && !["localhost", "127.0.0.1"].includes(location.hostname);
  return heading("实时微醺检测", "打开前置摄像头实时流式提取 rPPG 脉搏与 RGB 特征，采集完成后显示检测结果。结果仅供研究参考，不能用来判断能否驾驶。", "rPPG · LIVE STREAM") +
    '<div class="panel">' +
      '<div class="call-stage">' +
        '<div class="call-hud">' +
          '<span id="call-status" class="call-pill">待接通</span>' +
          '<span id="call-timer" class="call-pill">0% · 0/12s</span>' +
        '</div>' +
        '<div class="call-guide" aria-hidden="true"></div>' +
        '<video id="preview" autoplay playsinline muted hidden></video>' +
        '<div id="call-placeholder" class="call-placeholder"><strong>前置摄像头实时待命</strong><br>点击下方「开始实时微醺检测」，正对镜头保持光线均匀，无需录完再等上传</div>' +
      '</div>' +
      '<div class="call-controls">' +
        '<label class="field check"><input id="call-consent" type="checkbox">我自愿开启摄像头实时采集本人面部画面用于本次 rPPG 分析（帧数据仅在内存中计算，不落盘保存）</label>' +
        '<div class="button-row">' +
          '<button type="button" class="btn" data-record>开始实时微醺检测</button>' +
          (httpWarn ? (isIOS
            ? '<a class="secondary" href="https://101.37.210.254/#observe">在 HTTPS 网页使用实时检测</a>'
            : '<a class="secondary" href="/download/jiuda.apk" download="jiuda.apk">下载 Android App（支持实时摄像头）</a>') : '') +
        '</div>' +
        '<div id="camera-note" class="status-text">' + (httpWarn ? '实时检测需要通过证书有效的 HTTPS 页面访问，并允许使用摄像头。' : '') + '</div>' +
        '<div id="call-result" class="result" role="status"></div>' +
      '</div>' +
    '</div>' +
    '<details id="upload-fallback" class="panel"' + '><summary style="cursor:pointer;font-weight:700">或拍摄/上传视频文件分析（最大 256 MB）</summary>' +
      '<form data-form="observe" style="margin-top:12px"><label class="field">选择或拍摄视频<input id="clip" name="video" type="file" accept="video/*" capture="user"></label>' +
      '<label class="field check"><input id="clip-consent" type="checkbox" name="consent" value="1" required>我自愿提交本人视频供本次分析</label>' +
      '<button class="secondary" type="submit">分析所选视频</button><div class="result" role="status"></div></form>' +
    '</details>' +
    '<div id="observe-meta" class="stack" style="margin-top:14px">' + observeOverviewHtml(researchMeta) + "</div>";
}

function protection() {
  const contact = mine("contact")[0]?.body;
  const records = mine("protection", null);
  const record = records[0];
  const status = {active: record?.body.attempts ? "等待重试" : record?.body.deadline * 1000 <= Date.now() ? "已到期，等待提交" : "计时中", sending: "联系服务处理中", submitted: "已提交联系服务", failed: "联系失败", cancelled: "已取消"};
  return heading("酒蒙子模式 · 宿醉保护", "设置紧急联系人和回家平安确认时间。", "HANGOVER PROTECTION") + '<div class="split"><div class="panel"><h3>紧急联系人</h3>' +
    form("contact", input("联系人姓名", "name", 'maxlength="40"', contact?.name) + input("电话号码", "phone", 'type="tel" maxlength="25"', contact?.phone), "保存联系人") +
    '</div><div class="panel"><h3>宿醉保护计时</h3>' + (record ? '<p>' + esc(status[record.status]) + ' · ' + esc(new Date(record.body.deadline * 1000).toLocaleString("zh-CN")) + '</p>' : '') +
    (state.delivery ? (record?.status === "active" || record?.status === "sending" ?
      (record.status === "active" && record.body.attempts === 0 && record.body.deadline * 1000 > Date.now() ?
        action("确认平安，取消保护", "cancel", "now") : "") :
      form("protection", input("多久后需要确认（分钟）", "minutes", 'type="number" min="1" max="720"', 60), "开启保护")) :
      '<p>自动通知服务尚未配置。需要联系时可打开应急卡，直接拨打联系人电话。</p><div class="button-row">' + btn("打开应急卡", "emergency") + '</div>') + '</div></div>';
}

function emergency() {
  const contact = mine("contact")[0]?.body;
  return heading("会场应急协助", "先联系现场医务或安保，清楚说明所在位置。", "VENUE HELP") +
    '<div class="panel"><h3>紧急医疗协助</h3><p>若有人叫不醒、呼吸异常或抽搐，在中国大陆请立即拨打 120。</p><div class="button-row"><a href="tel:120" class="btn">拨打 120</a>' +
    (contact ? '<a class="secondary" href="tel:' + esc(contact.phone) + '">联系 ' + esc(contact.name) + '</a>' : btn("设置紧急联系人", "protection")) +
    '</div><p style="margin-top:10px"><a href="https://www.niaaa.nih.gov/publications/brochures-and-fact-sheets/understanding-dangers-of-alcohol-overdose" target="_blank" rel="noopener noreferrer">酒精中毒征象参考 ↗</a></p></div>' +
    block("酒搭护卫队", "可登记会场秩序问题或不当劝酒行为。紧急情况请优先联系现场人员。", btn("进入酒搭护卫队", "guard"));
}

function checkin() {
  const count = mine("drink").length;
  return heading("饮酒打卡记录", "如实记录已发生的饮用，用于个人历史回顾与模型拟合。", "DRINK JOURNAL") +
    '<div class="panel"><p>已记录 ' + count + ' 次。填写纯酒精克数（可通过 饮品体积 ml × 酒精度 × 0.789 换算）。</p>' +
    form("drink", input("当次纯酒精（克）", "grams", 'type="number" min="0" max="300" step="0.1"') +
    input("当次持续时间（分钟）", "duration", 'type="number" min="10" max="720"') +
    select("是否同餐（1 是，0 否）", "meal", ["1", "0"]), "保存记录") + '</div>' +
    '<section class="section stack">' + mine("drink").slice(0, 7).map(row => block(row.body.day, row.body.grams + " 克 · " + row.body.duration + " 分钟")).join("") + '</section>';
}

function estimate() {
  return heading("历史酒量估计", "仅拟合你以往记录的摄入量，结果不能当作安全饮用量或目标。", "HISTORY MODEL") +
    '<div class="split"><div class="panel"><h3>手动基准记录</h3>' + form("amount", input("历史纯酒精量（克）", "grams", 'type="number" min="0" max="300" step="0.1"', mine("amount")[0]?.body.grams), "保存历史量") +
    '</div><div class="panel"><h3>XGBoost 历史摄入拟合</h3><p>完整饮酒记录 ' + mine("drink").length + ' / 12 条。拟合使用历史时长和是否同餐。</p>' +
    form("estimate", input("要对照的时长（分钟）", "duration", 'type="number" min="10" max="720"', 60) + select("是否同餐（1 是，0 否）", "meal", ["1", "0"]), "拟合历史摄入") +
    '<div class="button-row">' + btn("添加完整饮酒记录", "checkin") + '</div></div></div>';
}

function merchant() {
  const list = sortedByCity([...state.venues, ...state.merchants], v => v.city || v.venue);
  return heading("合作商家与空间", "浏览各地已入驻微醺空间与餐酒活动，或提交商户入驻申请。", "VENUE PARTNERS") +
    '<div class="button-row" style="margin-bottom:16px">' + btn("商家主题活动", "business", "btn") + btn("申请商户入驻", "merchant") + '</div>' +
    '<div class="grid">' + list.map(v => venueCard(v, v.city || currentCity)).join("") + '</div>';
}

function invite(id) {
  const ownProfile = mine("profile")[0];
  const friendId = ownProfile?.id || "";
  const link = id ? state.share + "/#event/" + encodeURIComponent(id) : friendId ? state.share + "/?friend=" + friendId : state.share + "/?invite=" + state.invite;
  const qrKey = id ? "event-" + id : friendId || state.invite;
  return heading("扫码加酒搭", "面对面扫码即可打开同一组局或好友入口。", "INVITE A FRIEND", btn("去扫一扫", "scan", "secondary")) +
    '<div class="panel" style="text-align:center"><img class="qr" src="/qr.png?' + (id ? "invite=" : friendId ? "friend=" : "invite=") + encodeURIComponent(qrKey) + '" alt="酒搭二维码">' +
    '<div><button type="button" class="secondary" data-save-qr>保存二维码</button></div>' +
    (friendId && !id ? '<p>好友码 <code>' + esc(friendId) + '</code></p>' : '') +
    '<p class="mono">' + esc(link) + '</p><div class="button-row" style="justify-content:center"><button type="button" class="btn" data-copy="' + esc(link) + '">复制邀请链接</button></div>' +
    (!id && !friendId ? '<p class="muted">提示：先在「我的」发布搭友资料后，这里会自动生成你的专属好友链接。</p><div class="button-row" style="justify-content:center">' + btn("去发布资料", "mine", "secondary") + '</div>' : '') +
    (state.share.includes("127.0.0.1") || state.share.includes("localhost") ? '<p>当前是本机链接。手机扫码需要局域网地址或已部署的 HTTPS 入口。</p>' : '') + '</div>';
}

function scanPage() {
  return heading("扫一扫", "扫描酒搭二维码，加入组局或发送好友申请。也可以输入 6 位私密局码或粘贴链接。", "SCAN & CONNECT", btn("打开我的二维码", "invite", "secondary")) +
    '<section class="panel scan-panel"><div class="scan-stage"><video id="qr-video" playsinline muted hidden></video><div class="scan-frame" aria-hidden="true"></div><p id="scan-status">正在启动摄像头…</p></div>' +
    '<div class="button-row"><button type="button" class="btn" data-scan-start>开始扫描</button><label class="secondary scan-file">从相册选择<input type="file" accept="image/*" data-scan-file hidden></label></div>' +
    '<form class="code-lookup" data-form="event-code"><input name="code" inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="6 位私密局数字码" required><button class="secondary" type="submit">加入私密局</button><div class="result" role="status"></div></form>' +
    '<form data-form="scan-link"><label class="field">酒搭链接或好友码<input name="link" placeholder="粘贴邀请链接或输入好友码" required></label><button class="secondary" type="submit">识别</button><div class="result" role="status"></div></form></section>';
}

function notificationStatusBar() {
  if (window.JiudaNotify) {
    return `<div class="notify-bar"><span>手机通知栏提醒已接入酒搭客户端</span><button type="button" class="secondary" data-enable-notify>检查权限</button></div>`;
  }
  if (!("Notification" in window)) return "";
  const perm = Notification.permission;
  if (perm === "granted") return `<div class="notify-bar"><span>通知权限已开启，页面保留在后台时仍会检查新消息</span></div>`;
  if (perm === "denied") return `<div class="notify-bar"><span>通知权限已被浏览器拦截，请在系统设置中开启通知。</span></div>`;
  return `<div class="notify-bar"><span>酒搭页面打开时，可在后台接收通知。</span><button type="button" class="btn" data-enable-notify>开启通知提醒</button></div>`;
}

function notificationsPage() {
  const eventNotices = state.events.filter(event => belongsToCity(event.city || event.location, currentCity)).slice(0, 8);
  const appNotices = (state.incoming_event_apps || []).map(row =>
    `<article class="notification-item"><span class="notification-dot"></span><div><strong>入局审核申请</strong><p>${esc(row.profile?.name || "搭友")} 申请加入「${esc(row.event_title)}」</p><button class="plain" data-go="event/${esc(row.event_id)}">查看名片并审核${icon("next")}</button></div></article>`).join("");
  const friendNotices = (state.friend_requests || []).map(row =>
    `<article class="notification-item"><span class="notification-dot"></span><div><strong>新的好友申请</strong><p>${esc(row.body.sender || "搭友")} 想添加你为好友。</p><button class="plain" data-go="following">去处理${icon("next")}</button></div></article>`).join("");
  const eventRows = eventNotices.map(event =>
    `<article class="notification-item"><span class="notification-dot event"></span><div><strong>${esc(currentCity)}有新的酒局</strong><p>${esc(event.title)} · ${esc(event.when)}</p><button class="plain" data-go="event/${esc(event.id)}">查看组局${icon("next")}</button></div></article>`).join("");
  const saved = (state.notifications || []).map(row =>
    `<article class="notification-item"><span class="notification-dot"></span><div><strong>${esc(row.title)}</strong><p>${esc(row.body?.reply || (row.body?.event_title ? `「${row.body.event_title}」` : row.body?.sender || "消息状态有更新。"))}</p>${row.body?.type === "feedback_reply" ? `<button class="plain" data-go="feedback">查看反馈${icon("next")}</button>` : ""}</div></article>`).join("");
  const unreadCount = (state.notifications || []).length;
  const headerExtras = (unreadCount ? `<button type="button" class="secondary" data-mark-read>全部标为已读</button>` : "") + btn("返回我的", "mine", "secondary");
  return heading("消息通知", "入局审核、好友申请和附近新组局都会出现在这里。", "NOTIFICATIONS", headerExtras) +
    notificationStatusBar() +
    `<section class="panel notification-list">${appNotices}${friendNotices}${saved}${eventRows || '<p class="muted">暂时没有新的附近组局。</p>'}</section>`;
}

let qrStream = null;
let qrDetector = null;
let qrTimer = null;
let qrBusy = false;
let lastScannedValue = "";
let lastScannedAt = 0;
let scanGeneration = 0;
const qrCanvas = document.createElement("canvas");

function makeQrDetector() {
  try {
    return typeof window.BarcodeDetector === "function" ? new BarcodeDetector({formats: ["qr_code"]}) : null;
  } catch {
    return null;
  }
}

async function readQr(source, detector) {
  if (detector) {
    try {
      return (await detector.detect(source))[0]?.rawValue || "";
    } catch {
      // Use the bundled decoder if the platform detector cannot read this source.
    }
  }
  if (typeof window.jsQR !== "function") return "";
  const width = source.videoWidth || source.naturalWidth;
  const height = source.videoHeight || source.naturalHeight;
  if (!width || !height) return "";
  const scale = Math.min(1, 1280 / Math.max(width, height));
  qrCanvas.width = Math.max(1, Math.round(width * scale));
  qrCanvas.height = Math.max(1, Math.round(height * scale));
  const ctx = qrCanvas.getContext("2d", {willReadFrequently: true});
  ctx.drawImage(source, 0, 0, qrCanvas.width, qrCanvas.height);
  const pixels = ctx.getImageData(0, 0, qrCanvas.width, qrCanvas.height);
  return window.jsQR(pixels.data, pixels.width, pixels.height)?.data || "";
}

function stopQrScan() {
  scanGeneration++;
  clearInterval(qrTimer);
  qrTimer = null;
  qrBusy = false;
  qrStream?.getTracks().forEach(track => track.stop());
  qrStream = null;
}

async function parseScanValue(value, result) {
  let url;
  try {
    const input = String(value || "").trim();
    url = new URL(/^[a-f0-9]{20}$/i.test(input) ? "/?friend=" + input.toLowerCase() : input, location.origin);
  } catch {
    result.textContent = "链接格式无法识别。";
    return;
  }
  const friend = url.searchParams.get("friend");
  const inviteParam = url.searchParams.get("invite");
  const hash = url.hash || "";
  if (friend) {
    if (mine("profile")[0]?.id === friend) {
      result.textContent = "这是你自己的好友二维码。";
      return;
    }
    result.textContent = "正在发送好友申请…";
    try {
      const answer = await api("/api/action/friend_request", {target: friend});
      await reload();
      result.textContent = answer.message;
      toast(answer.message);
    } catch (error) {
      result.textContent = error.message;
    }
    return;
  }
  if (hash.startsWith("#event/")) {
    go(hash.slice(1));
    return;
  }
  if (inviteParam?.startsWith("event-") && /^event-[A-Za-z0-9]+$/.test(inviteParam)) {
    go("event/" + inviteParam.slice(6));
    return;
  }
  if (inviteParam) {
    go("invite");
    result.textContent = "已识别邀请链接，请从邀请页继续。";
    return;
  }
  result.textContent = "已识别，但不是酒搭可用链接。";
}

async function startQrScan(button) {
  const video = $("#qr-video"), status = $("#scan-status");
  if (!video || !status) return;
  stopQrScan();
  const generation = scanGeneration;
  qrDetector = makeQrDetector();
  if (!navigator.mediaDevices?.getUserMedia || (!qrDetector && typeof window.jsQR !== "function")) {
    status.textContent = "摄像头扫描不可用。你可以从相册选择二维码，或输入好友码、组局码。";
    if (button) { button.disabled = false; button.textContent = "开始扫描"; }
    return;
  }
  if (button) { button.textContent = "启动中…"; button.disabled = true; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: "environment"}}});
    if (generation !== scanGeneration || $("#qr-video") !== video) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    qrStream = stream;
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    if (generation !== scanGeneration) return;
    status.textContent = "请将二维码放入框内。";
    if (button) button.textContent = "持续扫描中…";
    lastScannedValue = "";
    lastScannedAt = 0;
    qrTimer = setInterval(async () => {
      if (qrBusy || !video.videoWidth || generation !== scanGeneration) return;
      qrBusy = true;
      try {
        const raw = await readQr(video, qrDetector);
        if (!raw || generation !== scanGeneration) return;
        const now = Date.now();
        if (raw !== lastScannedValue || now - lastScannedAt > 2500) {
          lastScannedValue = raw;
          lastScannedAt = now;
          await parseScanValue(raw, status);
        }
      } catch { /* Keep scanning the next frame. */ }
      finally { if (generation === scanGeneration) qrBusy = false; }
    }, 250);
  } catch {
    if (generation !== scanGeneration) return;
    stopQrScan();
    video.hidden = true;
    status.textContent = "无法开启摄像头，请检查浏览器权限，或从相册选择二维码。";
    if (button) { button.disabled = false; button.textContent = "重新扫描"; }
  }
}

const views = {
  home,
  events: () => events(),
  near: () => events("附近组局"),
  after: () => events("散场组局"),
  business: () => events("商家活动"),
  match,
  face: () => events("面对面组局"),
  create: id => createEvent(id === "face" ? "面对面组局" : "附近组局"),
  event: eventDetail,
  mix,
  map: mapPage,
  culture,
  food: () => culture(true),
  catalog: () => culture(false, true),
  drink: drinkDetail,
  graph,
  recommend,
  review: id => {
    const person = state.people.find(row => row.id === id);
    if (!person) return match();
    return heading("评价 " + person.name, "请描述实际同局体验，审核通过后计入公开信誉与酒品分。", "COMMUNITY FEEDBACK") +
      '<div class="panel">' + form("review", '<input type="hidden" name="target" value="' + esc(id) + '">' +
      select("信誉守时（1–5）", "reliability", ["5", "4", "3", "2", "1"]) + select("酒品风度（1–5）", "manners", ["5", "4", "3", "2", "1"]) +
      textarea("具体评价", "detail", 180), "提交评价") + '</div>';
  },
  square: squarePage,
  sober: soberCommunity,
  support: soberCommunity,
  guard: guardPage,
  mine: privatePage,
  auth: () => heading("登录 / 注册", "在同一个界面登录已有账号或注册新账号。", "ACCOUNT · AUTH") + authCard(),
  login: () => views.auth(),
  safety,
  observe,
  protection,
  emergency,
  estimate,
  checkin,
  shops: merchant,
  invite,
  scan: scanPage,
  notifications: notificationsPage,
  following: () => heading("我的好友", "好友申请需要双方同意；通过后双方都能在这里看到彼此。", "MY FRIENDS", btn("继续找酒搭", "match", "btn")) +
    (state.friend_requests?.length ? `<section class="panel friend-requests"><h3>待处理好友申请</h3>${state.friend_requests.map(row =>
      `<div class="friend-request"><div><strong>${esc(row.body.sender || "搭友")}</strong><small>想添加你为好友</small></div>
        <div class="button-row">${action("同意", "friend_accept", row.id, "btn")}${action("拒绝", "friend_reject", row.id, "secondary")}</div></div>`).join("")}</section>` : "") +
    (state.friend_ids?.length
      ? '<div class="grid">' + state.people.filter(person => state.friend_ids.includes(person.id)).map(personCard).join("") + '</div>'
      : block("还没有已确认的好友", "前往「找酒搭」发送好友申请，等对方同意后会出现在这里。", btn("去添加好友", "match", "btn"))),
  merchant: () => heading("申请商户入驻", "提交后经管理端审核，即可展示在合作商家与城市地图中。", "PARTNER APPLICATION") +
    '<div class="panel">' + form("merchant", input("商户名称", "title", 'maxlength="60"') + input("所在城市与详细地址", "venue", 'maxlength="100"', currentCity + " · ") +
    input("联系方式", "contact", 'maxlength="80"') + textarea("空间特色与无酒精选项介绍", "detail", 400), "提交入驻审核") + '</div>' +
    '<section class="section stack">' + mine("merchant", null).map(row => block(row.title, ({pending: "审核中", approved: "已通过", rejected: "未通过"}[row.status]))).join("") + '</section>',
  strength: () => heading("优势发现", "记录一件你最近克制、妥善处理的小事。", "POSITIVE PSYCHOLOGY", btn("返回戒酒社区", "sober")) +
    '<div class="panel">' + form("strength", input("我展现的一个优势", "title", 'maxlength="60"') + textarea("当时我做了什么？下次如何继续用上它？", "detail"), "保存到私人记录") + '</div>' +
    '<section class="section stack">' + mine("strength").map(row => block(row.title, row.body.detail)).join("") + '</section>',
  meditate: () => heading("一分钟正念呼吸", "找个舒服的位置，把注意力温和地带回呼吸。", "MINDFUL MINUTE", btn("返回广场", "square")) +
    '<div class="panel"><h3 id="meditation-text">准备好后，开始 60 秒呼吸练习。</h3><div class="button-row"><button type="button" class="btn" data-meditate>开始 60 秒练习</button></div></div>',
  vip: () => heading("会员中心", "月度会员 · ¥28 / 月", "DEEPDRINK MEMBERSHIP") +
    block("酒搭月度会员", "当前为演示登记环境，不会产生实际扣款。", action("登记会员意向", "vip", "month")) +
    (mine("vip", null).length ? block("已登记意向", "当前没有扣款或付费记录。") : ""),
  recharge: () => heading("充值中心", "当前为演示环境，不会实际收款。", "WALLET") +
    '<div class="panel">' + form("recharge", input("充值金额（元）", "yuan", 'type="number" min="1" max="1000"', 28), "登记演示订单") + '</div>' +
    '<section class="section stack">' + mine("recharge", null).map(row => block("¥" + row.body.yuan, "演示订单 · 未支付")).join("") + '</section>',
  coupons: () => heading("礼券中心", "领取餐酒搭配体验券并查看状态。", "BENEFITS") +
    block("风土餐酒搭配体验券", "示例礼券仅用于体验领券流程。", action(has("coupon", "food") ? "已领取" : "领取体验券", "coupon", "food")),
  feedback: () => {
    const statusText = {pending: "待处理", resolved: "已采纳处理", rejected: "暂未采纳"};
    const history = mine("feedback", null);
    return heading("产品建议与反馈", "向开发团队提交功能建议、问题反馈或体验改进意见，处理进度与回复会实时同步到这里。", "DEVELOPER FEEDBACK", btn("返回我的", "mine", "secondary")) +
      '<div class="panel">' + form("feedback",
        select("反馈类型", "category", ["功能建议", "Bug 反馈", "界面体验", "其他建议"]) +
        input("建议主题", "title", 'maxlength="60" placeholder="例如：希望增加组局时间筛选"') +
        textarea("详细描述", "detail", 500) +
        '<label class="field">联系方式（选填，方便回访）<input name="contact" maxlength="80" placeholder="微信号 / 邮箱 / 手机号（选填）"></label>',
        "提交给开发者") + '</div>' +
      (history.length ? `<section class="section stack"><h3>我的反馈记录（${history.length}）</h3>${history.map(row =>
        `<article class="panel"><div class="row"><strong>${esc(row.title)}</strong><span class="chip">${esc(row.body?.category || "建议")} · ${esc(statusText[row.status] || row.status)}</span></div><p>${esc(row.body?.detail)}</p>${row.body?.reply ? `<div class="alert-note" style="background:#f5f0e8;border-color:#d8cbb8;color:#301f23"><strong>开发者回复：</strong>${esc(row.body.reply)}</div>` : ""}</article>`).join("")}</section>` : "");
  },
};

function render() {
  if (!state) return;
  if (!state.user) {
    stopLiveObserve();
    stopQrScan();
    if (media) { media.getTracks().forEach(track => track.stop()); media = null; }
    document.body.classList.add("logged-out");
    document.body.dataset.page = "auth";
    route = "auth";
    app.innerHTML = authScreen();
    return;
  }
  document.body.classList.remove("logged-out");
  syncCityLabel();
  syncNotificationBadge();
  const previous = route;
  if (previous === "auth") window.jiudaRefreshCity();
  let [page, id] = (location.hash.slice(1) || "home").split("/");
  if (!Object.prototype.hasOwnProperty.call(views, page)) page = "home";
  route = page;
  if (previous !== page) {
    window.scrollTo(0, 0);
    clearInterval(meditation); meditation = null;
  }
  stopLiveObserve();
  stopQrScan();
  if (media) { media.getTracks().forEach(track => track.stop()); media = null; }
  document.body.dataset.page = page;
  app.innerHTML = views[page](id);
  if (previous && previous !== page && app.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    app.animate(
      [{opacity: 0, transform: "translateY(8px)"}, {opacity: 1, transform: "translateY(0)"}],
      {duration: 220, easing: "cubic-bezier(.2,.65,.3,1)"}
    );
  }
  if (page === "graph") updateAtlas();
  if (page === "drink") loadDrinkComments();
  if (page === "event" && id) loadEventMessages(id);
  if (page === "scan") startQrScan($("[data-scan-start]"));

  const activeTag = $(".tabbar .active", app);
  if (activeTag && activeTag.parentElement.scrollWidth > activeTag.parentElement.clientWidth) {
    const bar = activeTag.parentElement;
    bar.scrollLeft = activeTag.offsetLeft - bar.offsetLeft - (bar.clientWidth - activeTag.offsetWidth) / 2;
  }
  const parent = {
    near: "events", after: "events", business: "events", face: "events", event: "events", create: "events", map: "culture",
    sober: "square", support: "square", guard: "square", meditate: "square", strength: "square", feedback: "square",
    graph: "culture", food: "culture", catalog: "culture", drink: "culture", recommend: "culture", mix: "culture",
    following: "mine", safety: "mine", protection: "mine", emergency: "mine", estimate: "mine", checkin: "mine",
    shops: "mine", merchant: "mine", vip: "mine", recharge: "mine", coupons: "mine", invite: "mine", review: "mine",
    match: "home", observe: "home",
  };
  const active = parent[page] || page;
  const links = [
    ["home", "首页", "home"],
    ["events", "组局", "users"],
    ["square", "广场", "chat"],
    ["culture", "酒文化", "book"],
    ["mine", "我的", "person"],
  ];
  $("#dock").innerHTML = links.map(([to, label, name]) =>
    '<button type="button" class="navbtn ' + (active === to ? "active" : "") + '" data-go="' + to + '"' + (active === to ? ' aria-current="page"' : "") + '>' + icon(name) + label + '</button>'
  ).join("");
}

function showDialog(title, body) {
  $("#dialog-title").textContent = title;
  $("#dialog-body").innerHTML = body;
  if (!dialog.open) dialog.showModal();
}

function stopLiveObserve(keepResult = true) {
  if (!liveObserve) return;
  const current = liveObserve;
  liveObserve = null;
  current.stopped = true;
  clearInterval(current.captureTimer);
  clearInterval(current.flushTimer);
  current.stream?.getTracks().forEach(track => track.stop());
  if (media === current.stream) media = null;
  if (current.sessionId) {
    fetch("/api/research/stream/stop", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({session_id: current.sessionId}),
    }).catch(() => {});
  }
  const preview = $("#preview"), placeholder = $("#call-placeholder"), statusEl = $("#call-status"), btnEl = $("[data-record]");
  if (preview) { preview.srcObject = null; preview.hidden = true; }
  if (placeholder) {
    placeholder.hidden = false;
    placeholder.innerHTML = keepResult && $("#call-result")?.innerHTML
      ? "实时检测已停止，可再次点击下方按钮重新监测"
      : "<strong>前置摄像头实时待命</strong><br>点击下方「开始实时微醺检测」，正对镜头保持光线均匀";
  }
  if (statusEl) { statusEl.textContent = keepResult && $("#call-result")?.innerHTML ? "已停止" : "待接通"; statusEl.classList.remove("live"); }
  if (btnEl) { btnEl.disabled = false; btnEl.textContent = "开始实时微醺检测"; }
}

async function record(button) {
  if (liveObserve) {
    stopLiveObserve(true);
    const note = $("#camera-note");
    if (note) note.textContent = "已停止实时监测。";
    return;
  }
  const note = $("#camera-note"), preview = $("#preview"), statusEl = $("#call-status"), timerEl = $("#call-timer"), placeholder = $("#call-placeholder"), callResult = $("#call-result");
  if (!navigator.mediaDevices?.getUserMedia) {
    note.textContent = "此页面无法使用实时摄像头。请通过证书有效的 HTTPS 地址打开酒搭，再允许相机权限。";
    return;
  }
  if (!$("#call-consent")?.checked) {
    note.textContent = "请先勾选同意开启摄像头实时采集。";
    return;
  }
  button.disabled = true;
  button.textContent = "正在开启摄像头…";
  if (callResult) callResult.innerHTML = "";
  if (timerEl) timerEl.textContent = "0% · 0/12s";

  let stream, sessionId;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {facingMode: "user", width: {ideal: 480}, height: {ideal: 360}, frameRate: {ideal: 15}},
    });
    if (!button.isConnected) {
      stream.getTracks().forEach(t => t.stop());
      return;
    }
    media = stream;
    preview.srcObject = stream;
    preview.hidden = false;
    await preview.play().catch(() => {});
    if (placeholder) placeholder.hidden = true;
    if (statusEl) { statusEl.textContent = "初始化模型…"; statusEl.classList.add("live"); }

    const initResp = await api("/api/research/stream/start", {consent: 1});
    sessionId = initResp.session_id;
    if (!button.isConnected || media !== stream) {
      stream.getTracks().forEach(track => track.stop());
      api("/api/research/stream/stop", {session_id: sessionId}).catch(() => {});
      return;
    }
    const targetFrames = initResp.target_frames || 180;
    const fps = initResp.fps || 15;

    const offscreen = document.createElement("canvas");
    offscreen.width = 320;
    const octx = offscreen.getContext("2d");

    const ctxState = {
      stopped: false,
      stream,
      sessionId,
      queue: [],
      sending: false,
      captureTimer: null,
      flushTimer: null,
    };
    liveObserve = ctxState;

    button.disabled = false;
    button.textContent = "停止实时检测";
    if (statusEl) statusEl.textContent = "实时检测中";
    note.textContent = "已开启实时流式检测：请保持正脸，采集完成后显示结果…";

    let lastVideoTime = -1;
    ctxState.captureTimer = setInterval(() => {
      if (ctxState.stopped || !preview.videoWidth) return;
      if (preview.currentTime === lastVideoTime) return;
      lastVideoTime = preview.currentTime;
      const captureHeight = Math.max(1, Math.round(offscreen.width * preview.videoHeight / preview.videoWidth));
      if (offscreen.height !== captureHeight) offscreen.height = captureHeight;
      if (ctxState.queue.length >= 90) ctxState.queue.shift();
      const timestamp = Math.round(lastVideoTime * 1000);
      octx.drawImage(preview, 0, 0, offscreen.width, offscreen.height);
      offscreen.toBlob(blob => {
        if (blob && !ctxState.stopped) {
          if (ctxState.queue.length >= 90) ctxState.queue.shift();
          ctxState.queue.push({blob, timestamp});
        }
      }, "image/jpeg", 0.90);
    }, Math.round(1000 / fps));

    const flush = async () => {
      if (ctxState.stopped || ctxState.sending || ctxState.queue.length < 6) return;
      ctxState.sending = true;
      const batch = ctxState.queue.splice(0, 30);
      try {
        const fd = new FormData();
        fd.append("session_id", sessionId);
        batch.sort((a, b) => a.timestamp - b.timestamp);
        batch.forEach(({blob, timestamp}) => fd.append("frames", blob, `t${timestamp}.jpg`));
        const resp = await api("/api/research/stream/push", fd, "file");
        if (ctxState.stopped) return;
        const targetSec = resp.target_seconds ?? Math.round(targetFrames / fps);
        const elapsed = Math.min(targetSec, resp.tracked_seconds ?? resp.frames / fps);
        if (timerEl) timerEl.textContent = `${resp.progress}% · ${elapsed.toFixed(1)}/${targetSec}s`;
        if (statusEl) statusEl.textContent = resp.face_detected ? "已锁定正脸" : "请正对镜头";
        if (note) note.textContent = resp.message || "";
        if (resp.result) {
          const bpm = resp.result.bpm;
          const displayBpm = bpm == null ? null : Math.round(bpm * 10) / 10;
          if (callResult) callResult.innerHTML = formatObserveCard("微醺检测结果", {...resp.result, bpm: displayBpm});
          stopLiveObserve();
          if (statusEl) statusEl.textContent = "检测完成";
          if (placeholder) placeholder.textContent = "检测完成";
        }
      } catch (err) {
        if (!ctxState.stopped && note) note.textContent = err?.message || "实时帧上传波动，正在自动重连…";
      } finally {
        ctxState.sending = false;
      }
    };

    ctxState.flushTimer = setInterval(flush, 400);
  } catch (error) {
    stream?.getTracks().forEach(track => track.stop());
    if (media === stream) media = null;
    if (preview) { preview.srcObject = null; preview.hidden = true; }
    if (statusEl) { statusEl.textContent = "未接通"; statusEl.classList.remove("live"); }
    if (placeholder) placeholder.hidden = false;
    button.disabled = false;
    button.textContent = "开始实时微醺检测";
    note.textContent = error?.message || "无法开启前置摄像头，请确认已授予相机权限并通过 HTTPS / 客户端访问。";
  }
}

document.addEventListener("pointerover", event => {
  const step = event.target.closest("[data-history-step]");
  if (step && !step.contains(event.relatedTarget)) focusHistoryMoment(step.dataset.historyStep);
});
document.addEventListener("focusin", event => {
  const step = event.target.closest("[data-history-step]");
  if (step) focusHistoryMoment(step.dataset.historyStep);
});

document.addEventListener("change", event => {
  if (!event.target.matches("[data-atlas-select]")) return;
  atlasSelection = event.target.value;
  updateAtlas();
});

document.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const d = button.dataset;
  if ("retry" in d) { button.disabled = true; await start(); }
  else if ("pickCity" in d) { openCityPicker(); }
  else if (d.setCity) { setCity(d.setCity); }
  else if ("geoCity" in d) { locateByDevice(button); }
  else if ("lbs" in d) { requestLbs(button); }
  else if ("scanStart" in d) { startQrScan(button); }
  else if ("bannerClose" in d) { const b = $("#notify-banner"); if (b) b.hidden = true; clearTimeout(bannerTimer); }
  else if ("enableNotify" in d) { await requestNotifyPermission(); }
  else if ("sendRegisterCode" in d || "sendEmailCode" in d) {
    const emailForm = button.closest("form");
    const emailInput = emailForm?.querySelector('input[name="email"]');
    const resultEl = emailForm?.querySelector(".result");
    const emailVal = emailInput?.value?.trim() || "";
    const endpoint = "sendRegisterCode" in d ? "/api/auth/register/send" : "/api/auth/email/send";
    const resetLabel = "sendRegisterCode" in d ? "发送注册验证码" : "发送验证码";
    if (!emailVal) { if (resultEl) resultEl.textContent = "请先输入邮箱地址。"; return; }
    button.disabled = true;
    try {
      const res = await api(endpoint, {email: emailVal});
      if (resultEl) resultEl.textContent = res.message;
      toast(res.message);
      let left = 60;
      const timer = setInterval(() => {
        if (!document.body.contains(button) || --left <= 0) {
          clearInterval(timer);
          button.disabled = false;
          button.textContent = resetLabel;
        } else {
          button.textContent = `重新发送 (${left}s)`;
        }
      }, 1000);
    } catch (error) {
      if (resultEl) resultEl.textContent = error.message;
      button.disabled = false;
    }
  }
  else if ("markRead" in d) {
    button.disabled = true;
    try { await api("/api/notifications/read", {}); await reload(); render(); toast("已全部标为已读。"); }
    catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  } else if (d.editEvent) { openEditEventDialog(d.editEvent); }
  else if (d.cancelEvent) {
    if (!confirm("确定要取消这场组局吗？取消后已报名成员会收到通知。")) return;
    button.disabled = true;
    try {
      const res = await api("/api/action/event_cancel", {target: d.cancelEvent});
      await reload(); go("events"); toast(res.message);
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  }
  else if (d.shareEvent) { await shareEvent(d.shareEvent); }
  else if (d.go) {
    if (dialog.open) dialog.close();
    const b = $("#notify-banner"); if (b) b.hidden = true;
    if (d.go.startsWith("/")) { location.href = d.go; return; }
    go(d.go);
  } else if (d.filter) { filter = d.filter; go("events"); }
  else if (d.cultureRegion) { cultureRegion = d.cultureRegion; cultureCategory = "all"; catalogFilter = "全部"; render(); }
  else if (d.historyCategory) { cultureCategory = d.historyCategory; render(); }
  else if (d.historyStep) { focusHistoryMoment(d.historyStep); }
  else if (d.cityScope) { cityScope = d.cityScope; render(); }
  else if (d.kind) { catalogFilter = d.kind; render(); }
  else if (d.atlasNode || d.atlasFilter || d.atlasLayout) {
    if (d.atlasNode) atlasSelection = d.atlasNode;
    if (d.atlasFilter) atlasFilter = d.atlasFilter;
    if (d.atlasLayout) atlasLayout = d.atlasLayout;
    updateAtlas();
    if (button.matches(".atlas-link")) $('.atlas-node[aria-pressed="true"]')?.focus({preventScroll: true});
  } else if (d.venueName) {
    showDialog(d.venueName, venueCard({name: d.venueName, city: d.venueCity, venue: d.venueAddr, style: d.venueStyle}, d.venueCity));
  } else if (d.copy) {
    try { await navigator.clipboard.writeText(d.copy); toast("已复制链接。"); }
    catch { showDialog("复制邀请链接", '<p class="mono">' + esc(d.copy) + '</p>'); }
  } else if ("record" in d) { await record(button); }
  else if ("meditate" in d) {
    clearInterval(meditation); meditation = null;
    const line = $("#meditation-text");
    let remaining = 60;
    const tick = () => {
      line.textContent = remaining > 0 ? (remaining % 8 > 4 ? "自然吸气" : "缓缓呼气") + " · " + remaining + " 秒" : "练习完成，慢慢把注意力带回周围。";
      if (remaining-- <= 0) { clearInterval(meditation); meditation = null; }
    };
    tick();
    meditation = setInterval(tick, 1000);
  } else if (d.venueVote) {
    button.disabled = true;
    try {
      const res = await api("/api/venues/vote", {venue_id: d.venueVote, vote: Number(d.vote)});
      await reload(); render(); toast(res.message);
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  } else if (d.authTab) {
    authMode = d.authTab === "register" ? "register" : "login";
    render();
  } else if ("logout" in d) {
    button.disabled = true;
    try {
      const result = await api("/api/auth/logout", {});
      await reload(); render(); toast(result.message);
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  } else if (d.action === "noop") {
    toast("好友申请已发送，等待对方同意。");
  } else if (d.action) {
    button.disabled = true;
    try {
      const result = await api("/api/action/" + d.action, {target: d.target});
      await reload(); render(); toast(result.message);
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  }
});

document.addEventListener("submit", async event => {
  const source = event.target;
  if (!(source instanceof HTMLFormElement) || !source.dataset.form) return;
  event.preventDefault();
  const kind = source.dataset.form;
  if (kind === "city-custom") {
    const val = new FormData(source).get("custom_city");
    setCity(val);
    return;
  }
  const button = $("button[type=submit]", source), result = $(".result", source);
  const fields = new FormData(source);
  const data = Object.fromEntries(fields);
  if (result) result.textContent = "";
  if (button) button.disabled = true;
  try {
    if (kind === "recommend") {
      result.textContent = "正在对照酒单，挑选适合你的饮品…";
      result.innerHTML = recResult(await api("/api/recommend", data));
      result.scrollIntoView({block: "nearest"});
    } else if (kind === "mix") {
      const sweet = data.taste === "偏甜" ? "加入少量糖浆" : data.taste === "偏酸" ? "挤入少量莱姆汁" : "保留果汁原味";
      result.innerHTML = "<strong>" + esc(data.fruit + data.base) + "特调</strong><p>杯中加冰和 30 ml " + esc(data.fruit) + "果汁，倒入 120 ml " + esc(data.base) + "，" + sweet + "，轻轻搅拌。</p>";
    } else if (kind === "estimate") {
      const est = await api("/api/history-estimate", data);
      result.textContent = "相似时长和同餐条件下，模型拟合的历史摄入约 " + est.grams + " 克（基于 " + est.samples + " 条记录）。";
    } else if (kind === "observe") {
      if (!data.video?.size) throw new Error("请先选择或拍摄视频。");
      result.textContent = "正在提取 rPPG 与 RGB 特征并运行 GBDT…";
      const answer = await api("/api/research", fields, "file");
      result.innerHTML = formatObserveCard("视频检测结果", answer) + (answer.fusion ? formatObserveCard("匹配多模态融合模型", answer.fusion) : "");
    } else if (kind === "observe-source") {
      result.textContent = "正在运行多模态融合 GBDT 与原视频 rPPG 分析…";
      const answer = await api("/api/research/source", data);
      result.innerHTML = (answer.fusion ? formatObserveCard("Fusion GBDT 多模态结果", answer.fusion) : "") + (answer.camera ? formatObserveCard("Camera GBDT 原视频结果", answer.camera) : "") +
        (answer.camera_error ? `<p class="muted">原视频分析：${esc(answer.camera_error)}</p>` : "");
    } else if (kind === "nominate-venue") {
      const res = await api("/api/venues/nominate", data);
      await reload(); render(); toast(res.message);
    } else if (kind === "scan-link") {
      await parseScanValue(data.link, result);
    } else if (kind === "event-code") {
      const res = await api("/api/events/code", {code: data.code});
      remoteEventCache[res.event.id] = res.event;
      go("event/" + res.event.id);
    } else if (kind === "event-apply") {
      const res = await api("/api/action/join", data);
      await reload();
      render();
      toast(res.message);
    } else if (kind === "event-update") {
      const res = await api("/api/action/event_update", data);
      delete remoteEventCache[data.target];
      if (dialog.open) dialog.close();
      await reload();
      render();
      toast(res.message);
    } else if (kind === "verify-email") {
      const res = await api("/api/auth/email/verify", {email: data.email, code: data.code});
      await reload();
      render();
      toast(res.message);
    } else if (kind === "event-message") {
      const res = await api("/api/action/event_message", data);
      source.reset();
      await loadEventMessages(data.target);
      toast(res.message);
    } else if (kind === "auth-login" || kind === "auth-register") {
      const endpoint = kind === "auth-register" ? "/api/auth/register" : "/api/auth/login";
      const payload = kind === "auth-register" ? {...data, city: currentCity} : data;
      const res = await api(endpoint, payload);
      await reload();
      if (route === "auth" || route === "login") go("home");
      else render();
      toast(res.message);
      await handlePendingFriendQuery();
    } else {
      const saved = await api("/api/action/" + kind, data);
      await reload();
      if (kind === "event") {
        go("event/" + saved.item.id);
        toast(saved.item.body?.passcode ? `私密组局已创建，6 位数字码：${saved.item.body.passcode}` : saved.message);
      } else {
        render();
        toast(saved.message);
      }
    }
  } catch (error) { if (result) result.textContent = error.message; }
  finally { if (button) button.disabled = false; }
});

document.addEventListener("change", async event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.matches("[data-scan-file]") || !input.files?.[0]) return;
  const result = $("#scan-status");
  const imageUrl = URL.createObjectURL(input.files[0]);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = imageUrl;
    });
    const raw = await readQr(image, makeQrDetector());
    if ($("#scan-status") !== result) return;
    if (raw) await parseScanValue(raw, result);
    else result.textContent = "没有识别到二维码，请重新选择清晰图片。";
  } catch {
    if ($("#scan-status") === result) result.textContent = "图片二维码识别失败，请输入好友码或粘贴链接。";
  } finally {
    URL.revokeObjectURL(imageUrl);
    input.value = "";
  }
});

async function shareEvent(id) {
  const ev = state.events.find(r => r.id === id) || remoteEventCache[id];
  if (!ev) return;
  const shareUrl = state.share + "/#event/" + encodeURIComponent(id);
  const shareText = `【酒搭组局】${ev.title}\n时间：${ev.when}\n地点：${ev.location}\n点击链接查看详情：${shareUrl}`;
  if (navigator.share) {
    try {
      await navigator.share({title: ev.title, text: `${ev.when} · ${ev.location}`, url: shareUrl});
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }
  showDialog("分享组局", `<div class="stack" style="text-align:center">
    <img class="qr" src="/qr.png?invite=${encodeURIComponent("event-" + id)}" alt="组局二维码">
    <button type="button" class="secondary" data-save-qr>保存二维码</button>
    <p class="muted">${esc(ev.title)} · ${esc(ev.when)}</p>
    <p class="mono">${esc(shareUrl)}</p>
    <div class="button-row" style="justify-content:center">
      <button type="button" class="btn" data-copy="${esc(shareText)}">复制分享文案</button>
      <button type="button" class="secondary" data-copy="${esc(shareUrl)}">仅复制链接</button>
    </div>
  </div>`);
}

async function requestNotifyPermission() {
  if (window.JiudaNotify?.requestPermission) {
    window.JiudaNotify.requestPermission();
    toast("请在系统弹窗中允许通知权限。");
    return;
  }
  if (!("Notification" in window)) {
    toast("当前浏览器不支持系统通知栏提醒。");
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === "granted" && "serviceWorker" in navigator) {
    notificationWorker ||= navigator.serviceWorker.register("/static/notification-worker.js");
    notificationWorker.catch(() => { notificationWorker = null; });
  }
  render();
  toast(perm === "granted" ? "已开启手机/浏览器通知栏提醒。" : "未开启通知权限，将使用页内横幅提醒。");
}

let notificationWorker;

async function sendSystemNotification(title, body, targetRoute) {
  if (window.JiudaNotify?.notify) {
    try {
      window.JiudaNotify.notify(String(title || "酒搭"), String(body || ""), String(targetRoute || ""));
      return;
    } catch { /* Fallback to Web Notification API. */ }
  }
  if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
    const message = String(title || "酒搭");
    const options = {body: String(body || ""), icon: "/static/jiuda-192.png", tag: targetRoute || "jiuda",
      data: {route: targetRoute || "notifications"}};
    if ("serviceWorker" in navigator) {
      try {
        notificationWorker ||= navigator.serviceWorker.register("/static/notification-worker.js");
        const registration = await notificationWorker;
        if (registration.active) {
          await registration.showNotification(message, options);
          return;
        }
      } catch {
        notificationWorker = null;
      }
    }
    try {
      const notification = new Notification(message, options);
      notification.onclick = () => {
        window.focus();
        go(options.data.route);
        notification.close();
      };
    } catch { /* Use the page banner when system notifications are unavailable. */ }
  }
}

function showNoticeBanner({title, body, to, label = "查看"}) {
  const banner = $("#notify-banner");
  if (!banner) { toast(`${title}：${body}`); return; }
  banner.innerHTML = `<div class="notify-banner-head">
      <div><strong>${esc(title)}</strong><p>${esc(body)}</p></div>
      <button type="button" class="notify-banner-close" data-banner-close aria-label="关闭提醒">${icon("close")}</button>
    </div>
    ${to ? `<div class="notify-banner-actions"><button type="button" class="btn" data-go="${esc(to)}">${esc(label)}</button></div>` : ""}`;
  banner.hidden = false;
  if (!document.hidden) navigator.vibrate?.([70, 40, 70]);
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { banner.hidden = true; }, 8000);
}

function syncNotificationBadge() {
  const btnEl = $('.top-actions [data-go="notifications"]');
  if (!btnEl || !state?.user) return;
  const unread = Boolean(state.friend_requests?.length || state.notifications?.length || state.incoming_event_apps?.length);
  btnEl.classList.toggle("has-badge", unread);
}

function stateSignature(s) {
  if (!s?.user) return "";
  return JSON.stringify({
    events: s.events,
    totals: s.totals,
    members: s.event_members,
    friends: s.friend_ids || [],
    reqs: (s.friend_requests || []).map(r => r.id),
    out: (s.outgoing_friend_requests || []).map(r => [r.id, r.status]),
    evIn: (s.incoming_event_apps || []).map(a => a.id),
    evOut: (s.outgoing_event_apps || []).map(a => [a.id, a.status]),
    notifs: s.notifications,
    incoming: (s.incoming || []).map(i => i.id),
    mine: (s.mine || []).map(m => [m.id, m.status]),
    posts: s.posts,
    sober: (s.sober || []).length,
    venues: (s.venues || []).length,
    cand: (s.candidate_venues || []).length,
  });
}

function notifyStateUpdates(prev, next) {
  if (!prev?.user?.id || !next?.user?.id || prev.user.id !== next.user.id) return;
  const prevReqIds = new Set((prev.friend_requests || []).map(r => r.id));
  const newReqs = (next.friend_requests || []).filter(r => !prevReqIds.has(r.id));
  const prevEvAppIds = new Set((prev.incoming_event_apps || []).map(a => a.id));
  const newEvApps = (next.incoming_event_apps || []).filter(a => !prevEvAppIds.has(a.id));
  const prevEventIds = new Set((prev.events || []).map(e => e.id));
  const newEvents = (next.events || []).filter(e => !prevEventIds.has(e.id));
  const prevNotifIds = new Set((prev.notifications || []).map(n => n.id));
  const newNotifs = (next.notifications || []).filter(n => !prevNotifIds.has(n.id));

  const alerts = [];
  for (const appItem of newEvApps) {
    const body = `${appItem.profile?.name || "搭友"} 申请加入「${appItem.event_title}」`;
    alerts.push({title: "新的入局审核申请", body, to: "event/" + appItem.event_id, label: "审核名片"});
    sendSystemNotification("新的入局审核申请", body, "event/" + appItem.event_id);
  }
  for (const req of newReqs) {
    const sender = req.body?.sender || "搭友";
    const body = `${sender} 想添加你为好友`;
    alerts.push({title: "收到新的好友申请", body, to: "following", label: "去处理"});
    sendSystemNotification("收到新的好友申请", body, "following");
  }
  for (const ev of newEvents) {
    const body = `${ev.title}（${ev.location} · ${ev.when}）`;
    alerts.push({title: "有新的酒局", body, to: "event/" + ev.id, label: "查看组局"});
    sendSystemNotification("有新的酒局", body, "event/" + ev.id);
  }
  for (const n of newNotifs) {
    const targetRoute = n.body?.type === "feedback_reply" ? "feedback" : (n.body?.event_id ? "event/" + n.body.event_id : "following");
    const body = n.body?.reply ? `开发者回复：${n.body.reply}` : (n.body?.event_title ? `组局「${n.body.event_title}」：${n.title}` : (n.body?.sender ? `${n.body.sender} 已同意你的好友申请` : "消息状态有更新"));
    alerts.push({title: n.title || "新消息", body, to: targetRoute, label: "查看"});
    sendSystemNotification(n.title || "新消息", body, targetRoute);
  }
  if (alerts.length === 1) {
    showNoticeBanner(alerts[0]);
  } else if (alerts.length > 1) {
    showNoticeBanner({
      title: `收到 ${alerts.length} 条新动态`,
      body: alerts.slice(0, 2).map(a => a.body).join("；"),
      to: "notifications",
      label: "查看全部",
    });
  }
}

let syncingState = false;
let pendingStateRender = false;
async function syncState() {
  if (syncingState || !state?.user) return;
  if (document.hidden && !window.JiudaNotify?.notify &&
      (!("Notification" in window) || Notification.permission !== "granted")) return;
  syncingState = true;
  try {
    const prev = state;
    const next = await api("/api/state");
    if (state !== prev) return;
    if (!next.user) {
      state = next;
      render();
      return;
    }
    pendingStateRender ||= stateSignature(prev) !== stateSignature(next);
    state = next;
    syncNotificationBadge();
    if (prev.user.id === next.user.id) notifyStateUpdates(prev, next);
    if (document.hidden) return;
    if (!paintState() && route === "event") {
      const evId = location.hash.slice(1).split("/")[1];
      if (evId) loadEventMessages(evId);
    }
  } catch { /* Keep the page usable during transient connectivity issues. */ }
  finally { syncingState = false; }
}

function paintState() {
  if (!pendingStateRender || !state?.user || document.hidden || dialog.open ||
      qrStream || liveObserve || meditation || media ||
      app.querySelector("input:focus, textarea:focus, select:focus") ||
      [...app.querySelectorAll("textarea, input")].some(el => el.value !== el.defaultValue)) return false;
  pendingStateRender = false;
  render();
  return true;
}

setInterval(syncState, 3000);
window.addEventListener("jiuda-resume", () => {
  if (state?.user) window.jiudaRefreshCity();
  syncState();
});
window.addEventListener("online", syncState);
window.addEventListener("pageshow", syncState);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state?.user) window.jiudaRefreshCity();
});
window.addEventListener("pageshow", () => { if (state?.user) window.jiudaRefreshCity(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncState(); });
window.addEventListener("focus", syncState);

window.addEventListener("hashchange", render);
window.addEventListener("pagehide", () => { stopLiveObserve(); stopQrScan(); });
document.querySelectorAll("[data-icon]").forEach(button => { button.innerHTML = icon(button.dataset.icon); });
const invitation = new URLSearchParams(location.search).get("invite");
if (!location.hash && invitation?.startsWith("event-") && /^event-[A-Za-z0-9]+$/.test(invitation)) {
  location.hash = "event/" + invitation.slice(6);
}
async function handlePendingFriendQuery() {
  const friendParam = new URLSearchParams(location.search).get("friend");
  if (!friendParam || !state?.user) return;
  const cleanUrl = new URL(location.href);
  cleanUrl.searchParams.delete("friend");
  history.replaceState(null, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  if (mine("profile")[0]?.id === friendParam) {
    toast("这是你自己的好友链接。");
    return;
  }
  try {
    const answer = await api("/api/action/friend_request", {target: friendParam});
    await reload();
    render();
    showDialog("好友申请", `<div class="stack"><p>${esc(answer.message)}</p><div class="button-row">${btn("查看我的好友", "following", "btn")}</div></div>`);
  } catch (error) {
    toast(error.message);
  }
}
function showAppDownloads() {
  const android = '<a class="btn" href="/download/jiuda.apk" download="jiuda.apk">下载 Android APK</a>';
  const androidDevice = /Android/i.test(navigator.userAgent);
  showDialog(androidDevice ? "下载酒搭 Android 版" : "下载酒搭客户端", `
    <div class="stack">
      ${android}
      ${androidDevice ? "" : '<p class="status-text">iOS 设备请直接在 Safari 网页端使用，无需下载安装包。</p>'}
    </div>
  `);
}

function setupAppDownloads() {
  const link = $(".top-actions a.download");
  if (link) {
    if (isIOS) {
      link.hidden = true;
    } else if (!link.dataset.ready) {
      link.dataset.ready = "true";
      link.removeAttribute("download");
      link.setAttribute("aria-label", "下载酒搭客户端");
      link.onclick = event => {
        event.preventDefault();
        showAppDownloads();
      };
    }
  }
  if (window.JiudaApkDownload?.shouldPrompt()) showAppDownloads();
}

async function start() {
  try {
    await reload();
    render();
    if (state.user) window.jiudaRefreshCity();
    setupAppDownloads();
    await handlePendingFriendQuery();
  } catch (error) {
    app.innerHTML = `<div class="splash"><img src="/static/jiuda.svg" width="72" height="72" alt="">
      <h2>暂时连不上酒搭</h2><p>请检查网络连接，稍后再试。</p>
      <button class="btn" type="button" data-retry>重试连接</button></div>`;
  }
}
start();
