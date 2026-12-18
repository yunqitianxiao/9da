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

let currentCity = (localStorage.getItem("jiuda_city") || "成都").trim() || "成都";
let state, filter = "全部", cityScope = currentCity, route = "", toastTimer, media, meditation, researchMeta, liveObserve = null;
const app = $("#app"), dialog = $("#modal");

function syncCityLabel() {
  const el = $("#city-label");
  if (el) el.textContent = currentCity;
  $("#city-trigger").setAttribute("aria-label", "切换城市，当前为" + currentCity);
}
syncCityLabel();

function setCity(next) {
  const clean = String(next || "").trim().replace(/[·\s]+/g, "").slice(0, 16);
  if (!clean) { toast("请输入城市名称。"); return; }
  currentCity = clean;
  cityScope = currentCity;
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
  const response = await fetch(path, body === undefined ? {} : {
    method: "POST", ...(type === "json" ? {headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)} : {body})
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "操作未完成，请重试。");
  return result;
}

async function reload() { state = await api("/api/state"); }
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
  const isFriend = has("follow", person.id);
  const realUser = /^[a-f\d]{20}$/.test(person.id);
  return '<article class="card"><div class="person"><span class="avatar">' + esc(person.initial) +
    '</span><div><h3>' + esc(person.name) + '</h3><p>' + esc(person.area) + ' · ' + esc(person.vibe) + ' · ' + esc(person.flavor) +
    '</p></div></div><div class="stats"><span>信誉分 <strong>' + esc(person.score ?? "—") +
    '</strong></span><span>酒品分 <strong>' + esc(person.manners ?? "—") + '</strong></span><span>好评 <strong>' +
    person.positive + '</strong></span></div><p>相处提示 · ' + esc(person.improve) + '</p><div class="button-row">' +
    action(isFriend ? "移除好友" : "添加好友", "follow", person.id, isFriend ? "secondary" : "btn") +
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
  if (targetCity === "全部城市") return state.people;
  return state.people.filter(p => belongsToCity(p.city || p.area, targetCity));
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
        <button type="button" class="feature choose-wine" data-go="recommend">
          <img src="/static/guide-wine.webp" alt="">
          <strong>AI 酒饮推荐</strong>
          <span>按口味和预算选酒</span>
          <b>去选酒${icon("arrow")}</b>
        </button>
        <button type="button" class="feature scan" data-go="observe">
          <img src="/static/guide-scan.webp" alt="">
          <strong>微醺检测</strong>
          <span>${state.pulse ? "15 秒 · 仅供研究" : "视频分析暂未启用"}</span>
          <b>${state.pulse ? "去检测" : "看说明"}${icon("arrow")}</b>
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
  const options = activeKinds.map(name => `<button type="button" class="tag ${name === actual ? "active" : ""}"
      aria-pressed="${name === actual}" data-filter="${name}">${name}</button>`).join("");
  const empty = emptyState("glasses", actual === "全部" ? "还没有公开组局" : "这个分类下还没有组局",
    "先去认识搭友，或找一家喜欢的小馆。", btn("找酒搭", "match", "btn") + btn("逛逛酒水地图", "map"));
  return `${intro}<div class="tabbar" role="group" aria-label="按组局形式筛选">${options}</div>` +
    (list.length ? `<div class="grid events">${list.map(eventCard).join("")}</div>` : empty);
}

function eventDetail(id) {
  const event = state.events.find(row => row.id === id);
  if (!event) return block("组局未找到", "这个链接对应的组局可能已经下架。", btn("查看其他组局", "events"));
  const joined = state.totals[id] || 0;
  const registered = has("join", id);
  return `<button type="button" class="plain return" data-go="events">${icon("back")}返回组局</button>
    <article class="card event-detail">
      <img class="cover" src="${eventArt(event)}" alt="">
      <span class="chip">${esc(event.kind)}</span>
      <h1>${esc(event.title)}</h1>
      <p>${icon("pin")}${esc(event.location)}</p>
      <p>${icon("calendar")}${esc(event.when)}</p>
      <p>${icon("users")}已报名 ${joined} / ${event.seats} 人</p>
      <div class="event-description">${esc(event.detail)}</div>
      <div class="button-row">
        ${action(registered ? "取消报名" : "报名加入", "join", id, registered ? "secondary" : "btn")}
        ${btn("邀请好友", "invite/" + encodeURIComponent(id), registered ? "btn" : "secondary")}
        ${event.kind === "音乐节" ? btn("找酒搭", "match") + btn("散场组局", "after") + btn("会场应急", "emergency") : ""}
      </div>
    </article>`;
}

function createEvent(kind = "附近组局") {
  return heading("发起组局 · " + currentCity, "写清时间、集合地点与氛围偏好，欢迎无酒精与以茶代酒。", "HOST A TABLE") + '<div class="panel">' +
    form("event", input("组局名称", "title", 'maxlength="60" placeholder="例如：周五晚风精酿清谈局"') +
      `<label class="field">城市与集合地点<textarea name="location" rows="2" maxlength="70" required>${esc(currentCity)} · </textarea></label>` +
      input("时间", "when", 'maxlength="45" placeholder="例如：周五 19:30"') +
      select("组局形式", "kind", activeKinds.slice(1), kind) +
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
    btn("我的好友 (" + mine("follow").length + ")", "following", "btn") + btn("我的名片", "mine"));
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

let catalogFilter = "全部";
function culture(food = false) {
  const kinds = ["全部", ...new Set(state.drinks.map(drink => drink.kind))];
  const list = state.drinks.filter(drink => catalogFilter === "全部" || drink.kind === catalogFilter);
  return `<section class="culture-cover">

      <h1>${food ? "餐酒风味搭配" : "酒文化百科"}</h1>
      <p>${food ? "从一道菜开始，挑一杯合适的饮品。" : `从 ${state.drinks.length} 款饮品出发，了解产地、酿造工艺、风味与搭餐。`}</p>
      <div class="button-row">
        <button type="button" data-go="graph" class="btn">${icon("network")}风味知识图谱</button>
        ${btn("AI 酒饮推荐", "recommend", "secondary")}
      </div>
    </section>
    <section class="section">
      ${head(food ? "搭餐建议" : "饮品图鉴", `<button type="button" class="plain" data-go="${food ? "culture" : "food"}">${food ? "返回酒单" : "餐酒搭配"}${icon("next")}</button>`)}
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

function recommend() {
  return heading("AI 酒饮推荐", "告诉我们你的口味和预算。可以按偏好排序，或让风味、搭餐、预算和风土四位顾问一起选。", "TASTE MATCH") +
    '<div class="panel">' + form("recommend",
      '<input type="hidden" name="city" value="' + esc(currentCity) + '">' +
      select("推荐方式", "mode", ["多智能体 · 分歧与投票", "单智能体 · 偏好排序"]) +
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

function mapPage() {
  const localVenues = state.venues.filter(v => belongsToCity(v.city || v.area, currentCity));
  const displayVenues = localVenues.length ? localVenues : [
    {name: currentCity + " · 中心微醺街区", city: currentCity, area: "核心商圈", venue: "精酿与餐酒街区", style: "餐酒小馆 · 支持地图检索"},
    {name: currentCity + " · 文创夜航酒馆", city: currentCity, area: "文创园区", venue: "创意园微醺市集", style: "音乐清吧 · 含无酒精特调"},
    {name: currentCity + " · 风土清谈茶酒社", city: currentCity, area: "老街风貌区", venue: "历史街区小酒馆", style: "茶酒融合 · 慢聊空间"},
  ];
  const coords = [[28, 62], [68, 28], [50, 48], [35, 30], [74, 66]];
  return heading("酒水地图 · " + currentCity, "点选街区查看小馆，也可以打开高德地图搜索位置。", "CITY VENUE MAP",
      '<button type="button" class="secondary" data-pick-city>切换城市 (' + esc(currentCity) + ')</button>') +
    '<div class="map">' + displayVenues.slice(0, 5).map((v, i) =>
      '<button type="button" class="tag active" data-venue-name="' + esc(v.name) + '" data-venue-city="' + esc(v.city || currentCity) + '" data-venue-addr="' + esc(v.venue) + '" data-venue-style="' + esc(v.style) + '" style="left:' + coords[i][0] + '%;top:' + coords[i][1] + '%">' + icon("pin") + esc(v.area) + '</button>'
    ).join("") + '</div><p class="muted map-note">街区示意图 · ' + esc(currentCity) + ' · 聚会请优先选择公共交通便利的公共场所。</p><div class="grid">' +
    displayVenues.map(v => venueCard(v, v.city || currentCity)).join("") + '</div>';
}

function venueCard(venue, cityName = currentCity) {
  const query = (venue.city || cityName) + " " + (venue.venue || venue.name);
  return '<article class="card"><span class="chip">' + esc(venue.city || cityName) + '</span><h3>' + esc(venue.name) + '</h3><p>' + esc(venue.venue) + '</p><p>' + esc(venue.style || venue.detail || "合作微醺空间") + '</p><div class="button-row"><a class="secondary" href="https://uri.amap.com/search?keyword=' + encodeURIComponent(query) + '" target="_blank" rel="noopener noreferrer">打开地图导航 ↗</a></div></article>';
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

function privatePage() {
  const profile = mine("profile")[0];
  const stats = state.self_stats;
  const fields = input("我的昵称", "title", 'maxlength="22" placeholder="希望大家怎么称呼你？"', profile?.title || "") +
    input("常驻城市与商圈", "area", 'maxlength="22" placeholder="例如：' + esc(currentCity) + ' · 核心商圈"', profile?.body.area || (currentCity + " · ")) +
    select("组局偏好", "vibe", ["聊天", "音乐", "品鉴"], profile?.body.vibe) +
    select("喜欢的风味", "flavor", ["清爽", "果香", "醇厚"], profile?.body.flavor);
  const shortcut = (label, to, symbol) => `<button type="button" data-go="${to}">${icon(symbol)}${label}</button>`;
  const inbox = state.incoming.length ? `${state.incoming.map(row => row.body.sender).join("、")} 向你发送了搭友邀约。` : "还没有收到搭友邀约。";
  return `<div class="account">
    <div class="stack">
      <section class="profile-card panel">
        <header class="profile-banner">
          <div class="person">
            <span class="avatar">${profile ? esc([...profile.title][0]) : icon("person")}</span>
            <div><h1>${esc(profile?.title || "我的酒搭")}</h1>
              <p>${profile ? esc(profile.body.area + " · " + profile.body.vibe + " · " + profile.body.flavor) : "公开名片，让同城搭友认识你。"}</p>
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
      </section>
      <article class="panel inbox"><h3>${icon("chat")}搭友邀约</h3><p>${esc(inbox)}</p></article>
    </div>
    <div class="stack">
      <section class="panel account-tools">
        <h3>好友与组局</h3>
        <p>好友 ${mine("follow").length} 人 · 已报名 ${mine("join").length} 场</p>
        <div class="shortcuts">
          ${shortcut("我的好友", "following", "users")}${shortcut("找酒搭", "match", "glasses")}
          ${shortcut("同城组局", "events", "calendar")}${shortcut("扫码邀请", "invite", "qr")}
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
  const bpmText = item.bpm != null ? item.bpm + " 次/分" : "未检测到稳定主峰";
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
  return heading("实时微醺检测", "打开前置摄像头实时流式提取清华微面 FacePhys rPPG 脉搏与 RGB 特征，信号稳定后显示实时心率，随后持续更新 GBDT 评估。结果仅供研究参考，不能用来判断能否驾驶。", "rPPG · LIVE STREAM") +
    '<div class="panel">' +
      '<div class="call-stage">' +
        '<div class="call-hud">' +
          '<span id="call-status" class="call-pill">待接通</span>' +
          '<span id="call-bpm" class="call-pill">-- BPM</span>' +
          '<span id="call-timer" class="call-pill">0% · 0/12s</span>' +
        '</div>' +
        '<div class="call-guide" aria-hidden="true"></div>' +
        '<video id="preview" autoplay playsinline muted hidden></video>' +
        '<div id="face-mask" class="face-mask" aria-hidden="true" hidden></div>' +
        '<canvas id="call-wave" class="call-wave" width="320" height="48" hidden></canvas>' +
        '<div id="call-placeholder" class="call-placeholder"><strong>前置摄像头实时待命</strong><br>点击下方「开始实时微醺检测」，正对镜头保持光线均匀，无需录完再等上传</div>' +
      '</div>' +
      '<div class="call-controls">' +
        '<label class="field check"><input id="call-consent" type="checkbox">我自愿开启摄像头实时采集本人面部画面用于本次 rPPG 分析（帧数据仅在内存中计算，不落盘保存）</label>' +
        '<div class="button-row">' +
          '<button type="button" class="btn" data-record>开始实时微醺检测</button>' +
          (httpWarn ? (isIOS
            ? '<a class="secondary" href="/download/jiuda-ios.mobileconfig">安装 iOS 桌面应用</a>'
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
  const link = id ? state.share + "/#event/" + encodeURIComponent(id) : state.share + "/?invite=" + state.invite;
  return heading("扫码加酒搭", "面对面扫码即可打开同一组局或好友入口。", "INVITE A FRIEND") +
    '<div class="panel" style="text-align:center"><img class="qr" src="/qr.png?invite=' + encodeURIComponent(id ? "event-" + id : state.invite) + '" alt="酒搭二维码">' +
    '<p class="mono">' + esc(link) + '</p><div class="button-row" style="justify-content:center"><button type="button" class="btn" data-copy="' + esc(link) + '">复制邀请链接</button></div>' +
    (state.share.includes("127.0.0.1") || state.share.includes("localhost") ? '<p>当前是本机链接。手机扫码需要局域网地址或已部署的 HTTPS 入口。</p>' : '') + '</div>';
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
  safety,
  observe,
  protection,
  emergency,
  estimate,
  checkin,
  shops: merchant,
  invite,
  following: () => heading("我的好友", "你添加的同频酒搭好友都会列在这里。", "MY FRIENDS", btn("继续找酒搭", "match", "btn")) +
    (mine("follow").length
      ? '<div class="grid">' + state.people.filter(person => has("follow", person.id)).map(personCard).join("") + '</div>'
      : block("还没有添加好友", "前往「找酒搭」浏览同城或全国搭友，点击「添加好友」即可建立连接。", btn("去添加好友", "match", "btn"))),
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
  feedback: () => heading("组局体验反馈", "向管理端提交正向评价或秩序改进建议。", "COMMUNITY FEEDBACK", btn("返回广场", "square")) +
    '<div class="panel">' + form("feedback", input("反馈主题", "title", 'maxlength="60"') + textarea("正向体验或可改进之处", "detail"), "提交反馈") + '</div>',
};

function render() {
  if (!state) return;
  syncCityLabel();
  const previous = route;
  let [page, id] = (location.hash.slice(1) || "home").split("/");
  if (!Object.prototype.hasOwnProperty.call(views, page)) page = "home";
  route = page;
  if (previous !== page) {
    window.scrollTo(0, 0);
    clearInterval(meditation);
  }
  stopLiveObserve();
  if (media) { media.getTracks().forEach(track => track.stop()); media = null; }
  document.body.dataset.page = page;
  app.innerHTML = views[page](id);
  if (page === "graph") updateAtlas();
  if (page === "drink") loadDrinkComments();

  const activeTag = $(".tabbar .active", app);
  if (activeTag && activeTag.parentElement.scrollWidth > activeTag.parentElement.clientWidth) {
    const bar = activeTag.parentElement;
    bar.scrollLeft = activeTag.offsetLeft - bar.offsetLeft - (bar.clientWidth - activeTag.offsetWidth) / 2;
  }
  const parent = {
    near: "events", after: "events", business: "events", face: "events", event: "events", create: "events", map: "events",
    sober: "square", support: "square", guard: "square", meditate: "square", strength: "square", feedback: "square",
    graph: "culture", food: "culture", drink: "culture", recommend: "culture", mix: "culture",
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

function drawPulseWave(canvas, values) {
  if (!canvas || !Array.isArray(values) || values.length < 2) return;
  canvas.hidden = false;
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  let min = Math.min(...values), max = Math.max(...values);
  if (max - min < 1e-6) { min -= 1; max += 1; }
  ctx.strokeStyle = "#ff9d5c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = (i / (values.length - 1)) * (w - 12) + 6;
    const y = h - 8 - ((v - min) / (max - min)) * (h - 16);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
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
  const preview = $("#preview"), placeholder = $("#call-placeholder"), statusEl = $("#call-status"), wave = $("#call-wave"), btnEl = $("[data-record]");
  if (preview) { preview.srcObject = null; preview.hidden = true; }
  if (wave) wave.hidden = true;
  const faceMask = $("#face-mask");
  if (faceMask) faceMask.hidden = true;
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
  const note = $("#camera-note"), preview = $("#preview"), statusEl = $("#call-status"), bpmEl = $("#call-bpm"), timerEl = $("#call-timer"), placeholder = $("#call-placeholder"), callResult = $("#call-result"), waveCanvas = $("#call-wave");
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
  if (bpmEl) bpmEl.textContent = "-- BPM";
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
    offscreen.height = 240;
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
    note.textContent = "已开启实时流式检测：信号稳定后显示心率，采集足够帧后输出 GBDT 结果并持续刷新…";

    const faceMask = $("#face-mask");
    let lastVideoTime = -1;
    ctxState.captureTimer = setInterval(() => {
      if (ctxState.stopped || !preview.videoWidth || ctxState.queue.length >= 24) return;
      if (preview.currentTime === lastVideoTime) return;
      lastVideoTime = preview.currentTime;
      const timestamp = Math.round(performance.now());
      octx.drawImage(preview, 0, 0, offscreen.width, offscreen.height);
      offscreen.toBlob(blob => {
        if (blob && !ctxState.stopped && ctxState.queue.length < 30) ctxState.queue.push({blob, timestamp});
      }, "image/jpeg", 0.72);
    }, Math.round(1000 / fps));

    const flush = async () => {
      if (ctxState.stopped || ctxState.sending || ctxState.queue.length < 6) return;
      ctxState.sending = true;
      const batch = ctxState.queue.splice(0, 15);
      try {
        const fd = new FormData();
        fd.append("session_id", sessionId);
        batch.sort((a, b) => a.timestamp - b.timestamp);
        batch.forEach(({blob, timestamp}) => fd.append("frames", blob, `t${timestamp}.jpg`));
        const resp = await api("/api/research/stream/push", fd, "file");
        if (ctxState.stopped) return;
        if (faceMask) {
          faceMask.hidden = !resp.face_detected || !resp.face_box;
          if (!faceMask.hidden) {
            const [x, y, w, h] = resp.face_box;
            const scale = Math.max(preview.clientWidth / preview.videoWidth, preview.clientHeight / preview.videoHeight);
            const width = preview.videoWidth * scale;
            const height = preview.videoHeight * scale;
            faceMask.style.left = `${(preview.clientWidth - width) / 2 + (1 - x - w) * width}px`;
            faceMask.style.top = `${(preview.clientHeight - height) / 2 + y * height}px`;
            faceMask.style.width = `${w * width}px`;
            faceMask.style.height = `${h * height}px`;
          }
        }
        const sec = (resp.frames / fps).toFixed(1);
        const targetSec = Math.round(targetFrames / fps);
        if (timerEl) timerEl.textContent = `${resp.progress}% · ${sec}/${targetSec}s`;
        if (bpmEl) bpmEl.textContent = resp.live_bpm != null ? `${resp.live_bpm} BPM` : "校准脉搏中";
        if (statusEl) statusEl.textContent = resp.face_detected ? (resp.result ? "实时监测中" : "已锁定正脸") : "请正对镜头";
        if (note) note.textContent = resp.message || "";
        if (resp.wave_tail?.length >= 4) drawPulseWave(waveCanvas, resp.wave_tail);
        if (resp.result && callResult) {
          callResult.innerHTML = formatObserveCard("实时流式微醺检测结果", resp.result);
        }
      } catch (err) {
        if (!ctxState.stopped && note) note.textContent = err?.message || "实时帧上传波动，正在自动重连…";
      } finally {
        ctxState.sending = false;
      }
    };

    ctxState.flushTimer = setInterval(flush, 750);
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
  else if (d.go) {
    if (d.go.startsWith("/")) { location.href = d.go; return; }
    go(d.go);
  } else if (d.filter) { filter = d.filter; go("events"); }
  else if (d.cityScope) { cityScope = d.cityScope; render(); }
  else if (d.kind) { catalogFilter = d.kind; render(); }
  else if (d.atlasNode || d.atlasFilter) {
    if (d.atlasNode) atlasSelection = d.atlasNode;
    if (d.atlasFilter) atlasFilter = d.atlasFilter;
    updateAtlas();
    if (button.matches(".atlas-link")) $('.atlas-node[aria-pressed="true"]')?.focus({preventScroll: true});
  } else if (d.venueName) {
    showDialog(d.venueName, venueCard({name: d.venueName, city: d.venueCity, venue: d.venueAddr, style: d.venueStyle}, d.venueCity));
  } else if (d.copy) {
    try { await navigator.clipboard.writeText(d.copy); toast("已复制链接。"); }
    catch { showDialog("复制邀请链接", '<p class="mono">' + esc(d.copy) + '</p>'); }
  } else if ("record" in d) { await record(button); }
  else if ("meditate" in d) {
    clearInterval(meditation);
    const line = $("#meditation-text");
    let remaining = 60;
    const tick = () => {
      line.textContent = remaining > 0 ? (remaining % 8 > 4 ? "自然吸气" : "缓缓呼气") + " · " + remaining + " 秒" : "练习完成，慢慢把注意力带回周围。";
      if (remaining-- <= 0) clearInterval(meditation);
    };
    tick();
    meditation = setInterval(tick, 1000);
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
      result.textContent = "正在提取清华微面 rPPG 与 RGB 特征并运行 GBDT…";
      const answer = await api("/api/research", fields, "file");
      result.innerHTML = formatObserveCard("视频检测结果", answer) + (answer.fusion ? formatObserveCard("匹配多模态融合模型", answer.fusion) : "");
    } else if (kind === "observe-source") {
      result.textContent = "正在运行多模态融合 GBDT 与原视频 rPPG 分析…";
      const answer = await api("/api/research/source", data);
      result.innerHTML = (answer.fusion ? formatObserveCard("Fusion GBDT 多模态结果", answer.fusion) : "") + (answer.camera ? formatObserveCard("Camera GBDT 原视频结果", answer.camera) : "");
    } else {
      const saved = await api("/api/action/" + kind, data);
      await reload();
      if (kind === "event") go("event/" + saved.item.id);
      else render();
      toast(saved.message);
    }
  } catch (error) { if (result) result.textContent = error.message; }
  finally { if (button) button.disabled = false; }
});

setInterval(async () => {
  if (!state || route !== "protection") return;
  const previous = mine("protection", null)[0];
  if (!previous || !["active", "sending"].includes(previous.status) || previous.body.deadline * 1000 > Date.now()) return;
  try {
    const update = await api("/api/state");
    state.mine = update.mine;
    if (route === "protection" && !app.querySelector("input:focus")) render();
  } catch { /* Keep the page usable during transient connectivity issues. */ }
}, 5000);

window.addEventListener("hashchange", render);
window.addEventListener("pagehide", () => stopLiveObserve());
document.querySelectorAll("[data-icon]").forEach(button => { button.innerHTML = icon(button.dataset.icon); });
const invitation = new URLSearchParams(location.search).get("invite");
if (!location.hash && invitation?.startsWith("event-") && /^event-[A-Za-z0-9]+$/.test(invitation)) {
  location.hash = "event/" + invitation.slice(6);
}
function showAppDownloads() {
  const android = '<a class="btn" href="/download/jiuda.apk" download="jiuda.apk">下载 Android APK</a>';
  const ios = state?.ios_package
    ? '<a class="btn" href="/download/jiuda.ipa" download="jiuda.ipa">下载 iOS IPA</a>'
    : '<p>iOS IPA 等待签名。你可以继续在 Safari 使用，或添加到主屏幕。</p>';
  const androidDevice = /Android/i.test(navigator.userAgent);
  showDialog(isIOS ? "下载酒搭 iOS 版" : androidDevice ? "下载酒搭 Android 版" : "下载酒搭", `
    <div class="stack">
      ${isIOS ? ios : androidDevice ? android : android + ios}
      ${androidDevice ? "" : '<a class="secondary" href="/download/jiuda-ios.mobileconfig">下载 iOS 主屏幕描述文件</a>'}
    </div>
  `);
}

function setupAppDownloads() {
  const link = $(".top-actions a.download");
  if (link && !link.dataset.ready) {
    link.dataset.ready = "true";
    link.removeAttribute("download");
    link.setAttribute("aria-label", "下载酒搭客户端");
    link.onclick = event => {
      event.preventDefault();
      showAppDownloads();
    };
  }
  if (inApp || matchMedia("(display-mode: standalone)").matches ||
      (!isIOS && !/Android/i.test(navigator.userAgent)) ||
      sessionStorage.getItem("jiuda_download_prompt")) return;
  sessionStorage.setItem("jiuda_download_prompt", "1");
  showAppDownloads();
}

async function start() {
  try {
    await reload();
    render();
    setupAppDownloads();
  } catch (error) {
    app.innerHTML = `<div class="splash"><img src="/static/jiuda.svg" width="72" height="72" alt="">
      <h2>暂时连不上酒搭</h2><p>请检查网络连接，稍后再试。</p>
      <button class="btn" type="button" data-retry>重试连接</button></div>`;
  }
}
start();
