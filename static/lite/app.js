/* 酒搭 · 清透切子杯（精简版）
   页面：① 首页  ② 照一照  ③ 微醺结果  ④ 组局·附近  ⑤ 组局详情  ⑥ 广场
         ⑦ 我的  ⑧ 酒蒙子模式  ⑨ 邀请好友  ⑩ 好友落地页  + 登录
   数据全部来自原后端接口（/api/state、/api/events、/api/action/*），不改后端。 */
"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const app = $("#app");
const tabbar = $("#tabbar");
const sheet = $("#sheet");
const CUP = "/static/lite/img/kiriko.webp";
const CITIES = ["成都", "青岛", "上海", "北京", "广州", "深圳", "杭州", "重庆", "长沙", "武汉", "西安", "南京", "苏州"];
const KINDS = ["附近组局", "面对面组局", "散场组局", "音乐节", "会场匹配", "商家活动"];
const SWATCH = [
  "linear-gradient(135deg,#FBE3A4,#E9A54E)",
  "linear-gradient(135deg,#F9C9D2,#F7DFA0)",
  "linear-gradient(135deg,#BFE6EA,#F7DFA0)",
];
const WASH = [
  "linear-gradient(150deg,#F7DFA0,#BFE6EA)",
  "linear-gradient(150deg,#F9C9D2,#F7DFA0)",
  "linear-gradient(150deg,#BFE6EA,#F9C9D2)",
];

const ICON = {
  home: '<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z"/>',
  group: '<path d="M9 12.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M17 12.5a2.5 2.5 0 1 0 0-5M15 15c2.5 0 4.5 1.3 5.5 4"/>',
  square: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  me: '<path d="M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c1-3.5 3.8-5 7-5s6 1.5 7 5"/>',
  scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3"/><circle cx="9.5" cy="11" r=".9" fill="currentColor"/><circle cx="14.5" cy="11" r=".9" fill="currentColor"/><path d="M9.5 14.5q2.5 2 5 0"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  share: '<path d="M12 4v11M7.5 8.5 12 4l4.5 4.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  crown: '<path d="M4 8l4 4 4-6 4 6 4-4-2 10H6z"/>',
  plusCircle: '<circle cx="12" cy="12" r="8"/><path d="M12 8.5v7M8.5 12h7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
};
const icon = (name, size = 22, width = 1.8) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
const spark = (size, left, top, delay = 0) =>
  `<svg class="spark twinkle" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 20 20" style="left:${left}px;top:${top}px;animation-delay:${delay}s"><path d="M10 0l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" fill="#fff"/></svg>`;

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let state = null;
let city = readCity();
let kindFilter = "全部";
let authMode = "login";
let toastTimer;

function readCity() {
  try { return (localStorage.getItem("jiuda_city") || "成都").trim() || "成都"; } catch { return "成都"; }
}
function saveCity(next) {
  city = next;
  try { localStorage.setItem("jiuda_city", next); } catch { /* 隐私模式下忽略 */ }
}

function toast(text) {
  const box = $("#toast");
  box.textContent = text;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), 2600);
}

async function api(path, body) {
  const options = body === undefined
    ? { credentials: "same-origin" }
    : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && !path.startsWith("/api/auth/")) {
    state = { user: null };
    render();
    throw new Error(data.error || "请先登录。");
  }
  if (!response.ok) throw new Error(data.error || "出了点小状况，请稍后再试。");
  return data;
}

async function reload() {
  state = await api("/api/state");
}

function unreadCount() {
  return ["friend_requests", "incoming_event_apps", "notifications", "incoming"]
    .reduce((total, name) => total + (state[name]?.length || 0), 0);
}

function updateInbox(previous) {
  const count = unreadCount();
  document.querySelectorAll("[data-inbox-count]").forEach(el => {
    el.textContent = count ? " · " + count : "";
  });
  const old = new Set(["friend_requests", "incoming_event_apps", "notifications", "incoming"]
    .flatMap(name => (previous[name] || []).map(row => row.id)));
  for (const [field, title, route] of [
    ["friend_requests", "新的好友申请", "following"],
    ["incoming_event_apps", "新的入局申请", "notifications"],
    ["notifications", "有新消息", "notifications"],
    ["incoming", "新的搭友邀约", "mine"]
  ]) {
    const item = state[field]?.find(row => !old.has(row.id));
    if (!item) continue;
    const message = item.title || item.body?.sender || "点击消息通知查看";
    if (!document.hidden) toast(title + " · " + message);
    try { window.JiudaNotify?.notify?.(title, message, route); } catch { /* In-app count is still visible. */ }
  }
}

let refreshing = false;
let needsPaint = false;
async function refreshState() {
  if (refreshing || !state?.user || (document.hidden && !window.JiudaNotify?.notify)) return;
  refreshing = true;
  const before = state;
  try {
    const response = await fetch("/api/state", {cache: "no-store", signal: AbortSignal.timeout?.(12000)});
    if (!response.ok || state !== before) return;
    const next = await response.json();
    if (state !== before || !Object.hasOwn(next, "user")) return;
    if (!next.user) {
      state = next;
      closeSheet();
      await render();
      return;
    }
    needsPaint ||= JSON.stringify(before) !== JSON.stringify(next);
    state = next;
    if (before.user.id === next.user.id) updateInbox(before);
    await refreshVisibleView();
  } catch { /* Retry on the next foreground tick. */ }
  finally { refreshing = false; }
}

async function refreshVisibleView() {
  if (!state?.user || document.hidden || !needsPaint || sheet.open) return;
  const [page, id] = (location.hash.slice(1) || "home").split("/");
  if (!["home", "events", "mine", "square", "event"].includes(page)) return;
  if (app.querySelector("input:focus,textarea:focus,select:focus") ||
      [...app.querySelectorAll("input,textarea")].some(el => el.value !== el.defaultValue)) return;
  const token = renderToken;
  const html = await views[page](id && decodeURIComponent(id));
  if (token !== renderToken || sheet.open || document.hidden || app.querySelector("input:focus,textarea:focus")) return;
  needsPaint = false;
  app.innerHTML = html;
}

function foreground() {
  if (document.hidden || !state?.user) return;
  window.jiudaRefreshCity();
  refreshState();
}
window.addEventListener("jiuda-resume", foreground);
window.addEventListener("pageshow", foreground);
window.addEventListener("online", foreground);
window.addEventListener("focus", foreground);
document.addEventListener("visibilitychange", foreground);
setInterval(refreshState, 4000);

/* ---------- 数据小工具 ---------- */
const myProfile = () => (state.mine || []).find(row => row.kind === "profile" && row.status === "active");
const displayName = () => myProfile()?.title || state.user?.username || "酒搭友";
const joinedIds = () => new Set((state.mine || []).filter(r => r.kind === "join" && r.status === "active").map(r => r.body?.target));
const appliedIds = () => new Set((state.outgoing_event_apps || []).filter(r => r.status === "pending").map(r => r.body?.target));
const joinedCount = ev => Number(state.totals?.[ev.id] || 0);
const seatsLeft = ev => Math.max(0, Number(ev.seats || 0) - joinedCount(ev));
const inCity = ev => String(ev.location || "").includes(city);
function cityEvents() {
  const all = state.events || [];
  const local = all.filter(inCity);
  return local.length ? local : all;
}
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "夜深了" : h < 11 ? "早上好" : h < 14 ? "中午好" : h < 18 ? "下午好" : "晚上好";
}
/* 大标题拆成两行（设计稿里的「精酿<br>小酌夜」）：
   标题里有空格或「·」就在那里断；以酒名开头就断在酒名后；否则从中间偏前断。 */
const DRINK_WORDS = ["鸡尾酒", "威士忌", "白兰地", "伏特加", "龙舌兰", "朗姆酒", "精酿", "清酒", "红酒", "啤酒", "黄酒", "米酒", "梅酒", "白酒", "香槟", "清吧", "特调"];
function twoLines(title) {
  const t = String(title || "").trim();
  const mark = t.search(/[\s·]/);
  if (mark > 0) return esc(t.slice(0, mark)) + "<br>" + esc(t.slice(mark + 1).trim());
  if (t.length < 4 || t.length > 8) return esc(t);
  const word = DRINK_WORDS.find(w => t.startsWith(w) && t.length - w.length >= 2);
  const cut = word ? word.length : Math.floor(t.length / 2);
  return esc(t.slice(0, cut)) + "<br>" + esc(t.slice(cut));
}
function stickerText(ev) {
  if (joinedIds().has(ev.id)) return "我到啦～";
  if (ev.is_host) return "我发起的";
  const left = seatsLeft(ev);
  return left > 0 ? `还差 ${left} 人!` : "满员啦";
}
function avatars(ev, max = 3) {
  const members = state.event_members?.[ev.id] || [];
  const n = Math.min(max, Math.max(members.length, Math.min(joinedCount(ev), max), 1));
  return `<span class="avatars" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
    `<span class="c${i % 3}">${esc(members[i]?.initial || "")}</span>`).join("")}</span>`;
}

/* ---------- ① 首页 ---------- */
function homeView() {
  const events = cityEvents();
  const picks = events.slice(0, 2);
  const cards = picks.length
    ? `<div class="duo">${picks.map((ev, i) => `
        <a class="mini glass jelly" href="#event/${encodeURIComponent(ev.id)}">
          <span class="wash" style="background:${WASH[i % 3]}" aria-hidden="true"></span>
          <span class="title display">${twoLines(ev.title)}</span>
          <span class="sticker">${esc(stickerText(ev))}</span>
          <span class="meta">${esc(ev.when || ev.kind || "")}</span>
          ${avatars(ev)}
          <span class="join">${joinedIds().has(ev.id) ? "已加入" : "去看看"}</span>
        </a>`).join("")}</div>`
    : `<div class="empty-card glass"><div><strong>${esc(city)}今晚还没有局</strong><p>约上搭友，发起一场轻松的小聚吧。</p></div>
        <button type="button" class="ghost glass jelly" data-create>发起</button></div>`;

  return `
    <header class="topbar">
      <button type="button" class="pill glass" data-pick-city aria-label="切换城市"><span class="dot"></span>${esc(city)}</button>
      <a class="me-dot" href="#mine" aria-label="我的">${esc(displayName().slice(0, 1))}</a>
    </header>
    <section class="hero-greet">
      <span>${greeting()}，${esc(displayName())}</span>
      <h1 class="display">今晚喝到<br>哪一步啦？</h1>
    </section>
    <section class="scan-hero">
      <a class="cup jelly" href="#scan" aria-label="照一照，测微醺">
        <img class="float" src="${CUP}" alt="江户切子水晶威士忌杯" width="270" height="262">
        ${spark(15, 58, 44)}${spark(12, 196, 86, 0.8)}
        <span class="vtext"><span class="a">看看杯里倒映的自己</span><span class="b">十五秒 · 测微醺</span></span>
      </a>
      <div class="vcall">
        <a href="#scan">照一照</a>
        <a class="gold-btn jelly" href="#scan" aria-label="开始照一照">${icon("next", 18, 2.6)}</a>
      </div>
    </section>
    <section class="ask" aria-label="今晚喝什么">
      <a class="ask-card glass jelly" href="#pick/table">
        ${seatFaces(26)}
        <b class="display">今晚喝什么？</b>
        <small>四位顾问吵一架，再投票</small>
      </a>
      <a class="ask-card glass jelly" href="#pick/quick">
        <span class="ask-icon" aria-hidden="true">${icon("spark", 20, 2)}</span>
        <b class="display">直接给答案</b>
        <small>按口味和预算挑三杯</small>
      </a>
    </section>
    <a class="ghost glass jelly" href="/classic#notifications">消息通知<span data-inbox-count>${unreadCount() ? " · " + unreadCount() : ""}</span></a>
    <div class="section-head"><h2 class="display">交友</h2></div>
    <nav class="duo" aria-label="交友">
      <a class="ghost glass jelly" href="/classic#match">找搭友</a>
      <a class="ghost glass jelly" href="/classic#following">我的好友</a>
      <a class="ghost glass jelly" href="/classic#scan">扫码加好友</a>
    </nav>
    <div class="section-head">
      <h2 class="display">今晚的局</h2>
      <a href="#events">附近 ${events.length} 个 →</a>
    </div>
    ${cards}`;
}

/* ---------- ④ 组局·附近 ---------- */
function eventsView() {
  const base = cityEvents();
  const kinds = ["全部", ...KINDS.filter(k => base.some(ev => ev.kind === k))];
  if (!kinds.includes(kindFilter)) kindFilter = "全部";
  const list = kindFilter === "全部" ? base : base.filter(ev => ev.kind === kindFilter);
  const spots = [[28, 40], [176, 96], [40, 168]];
  const pins = list.slice(0, 3).map((ev, i) => `
    <a class="pin glass" href="#event/${encodeURIComponent(ev.id)}" style="left:${spots[i][0]}px;top:${spots[i][1]}px">
      <i style="background:${SWATCH[i % 3]}"></i>
      <span><b>${esc(ev.title)}</b><small>${esc(ev.when || "")} · ${joinedCount(ev)}/${esc(ev.seats)}</small></span>
    </a>`).join("");
  const rows = list.map((ev, i) => `
    <a class="row-card glass jelly" href="#event/${encodeURIComponent(ev.id)}">
      <span class="swatch" style="background:${SWATCH[i % 3]}" aria-hidden="true"></span>
      <span class="txt"><b>${esc(ev.title)}</b><small>${esc(ev.when || "")} · ${esc(ev.location || ev.kind || "")}</small></span>
      <span class="count">${seatsLeft(ev) > 0 && seatsLeft(ev) <= 3 ? "还差 " + seatsLeft(ev) : joinedCount(ev) + "/" + esc(ev.seats)}</span>
    </a>`).join("");

  return `
    <header class="topbar">
      <div class="page-title"><span>${esc(city)}</span><h1 class="display">今晚的局</h1></div>
      <button type="button" class="pill glass jelly" data-create style="font-weight:700">${icon("plus", 16, 2)}发起组局</button>
    </header>
    <div class="chips" role="group" aria-label="按组局形式筛选">
      ${kinds.map(k => `<button type="button" data-kind="${esc(k)}" aria-pressed="${k === kindFilter}">${esc(k === "全部" ? k : k.replace("组局", ""))}</button>`).join("")}
    </div>
    <div class="map glass">
      <svg class="ground" viewBox="0 0 350 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="350" height="250" fill="#F3F1EC"/><path d="M-10 190C60 160 120 210 190 180S300 150 360 170" stroke="#CFE6EA" stroke-width="22" fill="none"/><rect x="30" y="30" width="70" height="50" rx="10" fill="#E3EDDF"/><rect x="230" y="150" width="80" height="60" rx="10" fill="#E3EDDF"/><path d="M0 110H350M0 60H350M120 0V250M240 0V250M60 0V250" stroke="#FFFFFF" stroke-width="7"/></svg>
      ${pins}
      <span class="you">你在这附近</span>
    </div>
    <div class="list">${rows || `<div class="empty-card glass"><div><strong>这里还没有局</strong><p>换个分类看看，或者自己发起一个。</p></div></div>`}</div>
    <p class="footnote">只显示局和店的位置，不显示任何人的实时位置</p>`;
}

/* ---------- ⑤ 组局详情 ---------- */
async function eventView(id) {
  let ev = (state.events || []).find(row => row.id === id);
  let members = state.event_members?.[id];
  if (!ev || !members) {
    try {
      const res = await api("/api/events/" + encodeURIComponent(id));
      ev = res.event;
      members = res.members || [];
    } catch (error) {
      return `<header class="topbar center"><a class="round glass" href="#events" aria-label="返回">${icon("back", 20, 2)}</a><strong>组局详情</strong><span class="round"></span></header>
        <div class="soon"><h1 class="display">这个局找不到了</h1><p>${esc(error.message)}</p><a class="primary jelly" href="#events">看看别的局</a></div>`;
    }
  }
  const host = members.find(m => m.is_host);
  const hostCard = host?.profile_id ? (state.people || []).find(p => p.id === host.profile_id) : null;
  const joined = joinedIds().has(id);
  const applied = appliedIds().has(id);
  const others = members.filter(m => !m.is_host).length;
  const title = String(ev.title || "");
  let mainLabel = "加入这个局";
  let disabled = false;
  if (ev.is_host) { mainLabel = "这是你发起的局"; disabled = true; }
  else if (joined) mainLabel = "取消报名";
  else if (applied) { mainLabel = "已申请，等待审核"; disabled = true; }
  else if (seatsLeft(ev) === 0) { mainLabel = "这个局满员啦"; disabled = true; }
  else if (ev.approval === "review") mainLabel = "申请加入";

  return `
    <header class="topbar center">
      <a class="round glass" href="#events" aria-label="返回">${icon("back", 20, 2)}</a>
      <strong>组局详情</strong>
      <button type="button" class="round glass" data-share="${esc(id)}" aria-label="分享">${icon("share", 20, 2)}</button>
    </header>
    <section class="ticket">
      <span class="when">${esc(ev.when || "")}${ev.location ? " · " + esc(ev.location) : ""}</span>
      <h1 class="display${title.length > 8 ? " long" : ""}">${twoLines(title)}</h1>
      <img src="${CUP}" alt="" aria-hidden="true">
      <span class="sticker">${esc(stickerText(ev))}</span>
    </section>
    <dl class="facts glass">
      <div><dt>时间</dt><dd>${esc(ev.when || "待定")}</dd></div>
      <div><dt>地点</dt><dd>${esc(ev.location || "待定")}</dd>${ev.visibility === "private" ? '<span class="tag teal">私密局</span>' : ""}</div>
      <div><dt>人数</dt><dd>${joinedCount(ev)} / ${esc(ev.seats)} 人</dd>${ev.approval === "review" ? '<span class="tag">需审核</span>' : ""}</div>
      <div><dt>形式</dt><dd>${esc(ev.kind || "组局")}</dd></div>
      ${ev.detail ? `<div><dt>说明</dt><dd class="long">${esc(ev.detail)}</dd></div>` : ""}
    </dl>
    ${ev.is_host && ev.passcode ? `<div class="passcode glass"><span>私密局数字码</span><b>${esc(ev.passcode)}</b></div>` : ""}
    <section class="host glass">
      <div class="who">
        <span class="face" aria-hidden="true">${esc(host?.initial || "主")}</span>
        <span>
          <b>${esc(host?.name || "发起人")}<small>发起人${host?.area ? " · " + esc(host.area) : ""}</small></b>
          <p>${hostCard?.score != null ? `信誉 <b>${hostCard.score}</b> · 酒品 <b>${hostCard.manners ?? "—"}</b> · 好评 ${hostCard.positive || 0}` : "还没有同局评价"}</p>
        </span>
      </div>
      <div class="crew">${avatars(ev, 4)}<span class="n">已加入 ${others} 人</span>
        ${hostCard?.vibe ? `<span class="tag">${esc(hostCard.vibe)}</span>` : ""}${hostCard?.flavor ? `<span class="tag teal">${esc(hostCard.flavor)}</span>` : ""}</div>
    </section>
    ${joined || ev.is_host ? `<a class="ghost glass jelly" href="/classic#event/${encodeURIComponent(id)}">局内留言</a>` : ""}
    <div class="cta">
      <button type="button" class="ghost glass jelly" data-share="${esc(id)}">分享邀请卡</button>
      ${joined
        ? `<button type="button" class="ghost glass jelly" style="flex:1" data-join="${esc(id)}">取消报名</button>`
        : `<button type="button" class="primary jelly" data-join="${esc(id)}"${disabled ? " disabled" : ""}>${esc(mainLabel)}${disabled ? "" : `<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span>`}</button>`}
    </div>
    <p class="footnote">首次见面请约在公开场所，结束后记得报个平安</p>`;
}

/* ---------- 登录 ---------- */
function authView() {
  const register = authMode === "register";
  return `
    <section class="auth">
      <img class="cup-sm float" src="${CUP}" alt="">
      <h1 class="display">今晚喝到<br>哪一步啦？</h1>
      <p class="lead">登录酒搭，看看身边今晚的局。</p>
      <form class="glass" data-form="auth">
        <div class="seg" role="group" aria-label="登录或注册">
          <button type="button" data-auth-mode="login" aria-pressed="${!register}">登录</button>
          <button type="button" data-auth-mode="register" aria-pressed="${register}">注册</button>
        </div>
        <label class="field">账号<input name="username" autocomplete="username" minlength="2" maxlength="24" required></label>
        ${register ? `<label class="field">邮箱地址<input name="email" type="email" autocomplete="email" maxlength="100" placeholder="需真实验证码后注册" required></label>
        <div class="row" style="margin-bottom:10px"><button type="button" class="pill glass" data-send-register-code>发送注册验证码</button></div>
        <label class="field">6 位邮箱验证码<input name="code" inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="输入邮箱收到的 6 位数字" required></label>` : ""}
        <label class="field">密码<input name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="6" maxlength="64" required></label>
        ${register ? '<label class="field">确认密码<input name="confirm" type="password" autocomplete="new-password" minlength="6" maxlength="64" required></label>' : ""}
        <p class="form-error" role="alert"></p>
        <button type="submit" class="primary jelly">${register ? "注册并进入" : "进入酒搭"}<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></button>
      </form>
      <p class="footnote">状态估计仅供参考，不能用来判断能否开车</p>
    </section>`;
}

/* ---------- ② 照一照 ----------
   用原版同一套实时接口：/api/research/stream/start → 每 0.4 秒批量 push 帧 → 拿到 result 后跳结果页。
   摄像头画面只在本页显示，离开页面立刻关闭。服务器没装检测模型时（state.pulse 为 false）只能看演示结果。 */
let scan = null;
let lastResult = null;

function readResult() {
  if (lastResult) return lastResult;
  try { return JSON.parse(sessionStorage.getItem("jiuda_lite_result") || "null"); } catch { return null; }
}
function saveResult(result) {
  lastResult = result;
  try { sessionStorage.setItem("jiuda_lite_result", JSON.stringify(result)); } catch { /* 忽略 */ }
}

function scanView() {
  const ready = Boolean(state.pulse);
  const canCamera = Boolean(navigator.mediaDevices?.getUserMedia);
  const idle = !ready
    ? `<div class="scan-card glass"><p>这台服务器还没装好检测模型，暂时只能先看演示结果。</p></div>`
    : !canCamera
      ? `<div class="scan-card glass"><p>这个页面打不开摄像头。请用 HTTPS 地址或酒搭 App 打开，再允许相机权限。</p></div>`
      : `<div class="scan-card glass">
          <label class="consent"><input type="checkbox" id="scan-consent"><span>我同意开启前置摄像头，画面只用于这次检测</span></label>
          <button type="button" class="primary jelly" data-scan-start>开始照一照<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></button>
        </div>`;
  return `
    <header class="topbar center">
      <a class="round glass" href="#home" aria-label="返回">${icon("back", 20, 2)}</a>
      <span class="pill glass"><span class="dot" style="background:var(--gold-b)"></span><span id="scan-pill">照一照</span></span>
      <span class="round" aria-hidden="true"></span>
    </header>
    <h1 class="display scan-title">正视前方，把脸放进杯子里</h1>
    <p class="scan-sub" id="scan-sub">保持不动约 15 秒 · 光线均匀一点更准</p>
    <div class="scan-stage" id="scan-stage">
      <img class="cup" src="${CUP}" alt="" aria-hidden="true">
      <div class="mirror" aria-label="摄像头取景区"><video id="scan-video" playsinline muted></video>
        <svg class="silhouette" viewBox="0 0 156 200" aria-hidden="true"><ellipse cx="78" cy="88" rx="39" ry="49" fill="#fff" fill-opacity=".45"/><path d="M12 200c5-37 32-56 66-56s61 19 66 56z" fill="#fff" fill-opacity=".35"/></svg>
        <div class="scan-line" aria-hidden="true"></div>
      </div>
      <img class="cup veil" src="${CUP}" alt="" aria-hidden="true">
      <svg class="guide" viewBox="0 0 340 340" aria-hidden="true"><ellipse cx="170" cy="182" rx="84" ry="107" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".9"/><ellipse id="scan-ring" cx="170" cy="182" rx="84" ry="107" fill="none" stroke="#E9A54E" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" stroke-dashoffset="25"/></svg>
    </div>
    <p class="scan-status" id="scan-status" hidden><span class="dot"></span><span id="scan-status-text">正在找你的脸</span></p>
    <div id="scan-panel">${idle}</div>
    <a class="demo-link" href="#result/demo">演示：直接看结果 ›</a>
    <p class="footnote">状态估计仅供参考，不能用来判断能否开车</p>`;
}

function scanRunningPanel() {
  return `<div class="heart glass">
      <svg class="beat" width="22" height="22" viewBox="0 0 24 24" fill="#E9A54E" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>
      <span class="bpm"><small id="scan-bpm-label">正在找你的心跳</small><span><b id="scan-bpm">--</b> <small>次/分</small></span></span>
      <svg width="156" height="44" viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true"><path id="scan-wave" d="M0 15h120" fill="none" stroke="#E9A54E" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    </div>
    <div class="progress-row"><span>扫描进度</span><span id="scan-pct">0%</span></div>
    <div class="progress" aria-hidden="true"><i id="scan-bar"></i></div>
    <button type="button" class="ghost glass jelly stop-btn" data-scan-stop>停止</button>`;
}

function setScanText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

function drawWave(values) {
  const path = document.getElementById("scan-wave");
  if (!path || !values || values.length < 4) return;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const step = 120 / (values.length - 1);
  path.setAttribute("d", values.map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${(26 - (v - min) / span * 22).toFixed(1)}`).join(""));
}

function updateScan(resp) {
  const pct = Math.max(0, Math.min(100, Number(resp.progress) || 0));
  setScanText("scan-pill", `照一照 · ${pct}%`);
  setScanText("scan-pct", `${pct}%`);
  const bar = document.getElementById("scan-bar");
  if (bar) bar.style.width = pct + "%";
  const face = Boolean(resp.face_detected);
  const ring = document.getElementById("scan-ring");
  if (ring) ring.setAttribute("stroke-dasharray", `${pct} 100`);
  const status = document.getElementById("scan-status");
  if (status) { status.hidden = false; status.classList.toggle("ok", face); }
  setScanText("scan-status-text", face ? `已对准，正在读取心跳 · ${pct}%` : "没找到脸，请正视前方");
  setScanText("scan-sub", face ? (resp.message || "保持住，杯子在听你的心跳") : "正视前方，把脸放进杯子中间的圆里");
  if (resp.live_bpm != null) {
    setScanText("scan-bpm", Math.round(resp.live_bpm));
    setScanText("scan-bpm-label", resp.pulse_stable ? "杯子听到你的心跳" : "心跳信号有点弱");
  } else {
    setScanText("scan-bpm", "--");
    setScanText("scan-bpm-label", face ? "正在找你的心跳" : "等你正对镜头");
  }
  drawWave(resp.wave_tail);
}

function stopScan() {
  if (!scan) return;
  scan.stopped = true;
  clearInterval(scan.captureTimer);
  clearInterval(scan.flushTimer);
  scan.stream?.getTracks().forEach(track => track.stop());
  if (scan.sessionId) api("/api/research/stream/stop", { session_id: scan.sessionId }).catch(() => {});
  scan = null;
}

async function startScan() {
  if (!$("#scan-consent")?.checked) { toast("请先勾选同意开启摄像头"); return; }
  const video = $("#scan-video");
  const panel = $("#scan-panel");
  const ctx = { stopped: false, queue: [], sending: false };
  scan = ctx;
  panel.innerHTML = scanRunningPanel();
  setScanText("scan-sub", "正在打开摄像头…");
  try {
    ctx.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 15 } },
    });
    if (ctx.stopped) { ctx.stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = ctx.stream;
    await video.play().catch(() => {});
    $("#scan-stage")?.classList.add("live");
    const init = await api("/api/research/stream/start", { consent: 1 });
    if (ctx.stopped) { api("/api/research/stream/stop", { session_id: init.session_id }).catch(() => {}); return; }
    ctx.sessionId = init.session_id;
    const fps = init.fps || 15;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const c2d = canvas.getContext("2d");
    let lastTime = -1;
    ctx.captureTimer = setInterval(() => {
      if (ctx.stopped || !video.videoWidth || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      const timestamp = Math.round(performance.now());
      c2d.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        if (!blob || ctx.stopped) return;
        if (ctx.queue.length >= 90) ctx.queue.shift();
        ctx.queue.push({ blob, timestamp });
      }, "image/jpeg", 0.72);
    }, Math.round(1000 / fps));
    ctx.flushTimer = setInterval(async () => {
      if (ctx.stopped || ctx.sending || ctx.queue.length < 6) return;
      ctx.sending = true;
      const batch = ctx.queue.splice(0, 30).sort((a, b) => a.timestamp - b.timestamp);
      try {
        const fd = new FormData();
        fd.append("session_id", ctx.sessionId);
        batch.forEach(({ blob, timestamp }) => fd.append("frames", blob, `t${timestamp}.jpg`));
        const res = await fetch("/api/research/stream/push", { method: "POST", body: fd, credentials: "same-origin" });
        const resp = await res.json().catch(() => ({}));
        if (ctx.stopped) return;
        if (!res.ok) throw new Error(resp.error || "画面上传有波动，正在重试…");
        updateScan(resp);
        if (resp.result) {
          saveResult({ ...resp.result, at: Date.now() });
          recordHistory(resp.result);
          stopScan();
          location.hash = "result";
        }
      } catch (error) {
        if (!ctx.stopped) setScanText("scan-sub", error.message);
      } finally {
        ctx.sending = false;
      }
    }, 400);
  } catch (error) {
    stopScan();
    $("#scan-stage")?.classList.remove("live");
    toast(error?.name === "NotAllowedError" ? "没有拿到摄像头权限，请在设置里允许后再试" : (error.message || "摄像头打不开"));
    if (location.hash === "#scan") render();
  }
}

/* ---------- ③ 微醺结果 ----------
   后端只给：score（0–1）、threshold、bpm、pulse_peak_share、drunk_like。
   四档刻度按 score 相对 threshold 换算，等后端给出正式分档后再替换。 */
const LEVELS = [
  { name: "清醒", tag: "清醒 · 很稳", color: "#9FD3DA", say: "状态很清醒，慢慢喝，记得配点吃的。", poster: "状态很清醒，<br>慢慢喝，配点吃的" },
  { name: "微醺", tag: "微醺 · 刚刚好", color: "#F2C46B", say: "再来一杯就停吧，中间记得喝杯水。今晚已经很开心啦。", poster: "再来一杯就停吧，<br>今晚已经很开心啦" },
  { name: "上头", tag: "上头 · 该停啦", color: "#EBA0B0", say: "今晚就到这里吧，换成水或者茶，让朋友陪你回家。", poster: "今晚就到这里吧，<br>换杯水，慢慢回家" },
  { name: "过量", tag: "过量 · 别再喝", color: "#E8506E", say: "别再喝了。找个朋友陪着，打开宿醉保护，安全到家最重要。", poster: "别再喝啦，<br>安全到家最重要" },
];
const DEMO_RESULT = { score: 0.42, threshold: 0.5, bpm: 92, pulse_peak_share: 0.62, drunk_like: false, demo: true, at: null };

function levelOf(result) {
  const t = Math.max(Number(result.threshold) || 0.5, 0.5);
  const s = Number(result.score) || 0;
  if (s < t * 0.6) return 0;
  if (s < t) return 1;
  if (s < t + (1 - t) / 2) return 2;
  return 3;
}

function resultView(id) {
  const result = id === "demo" ? DEMO_RESULT : readResult();
  if (!result) {
    return `<header class="topbar center"><a class="round glass" href="#home" aria-label="返回">${icon("back", 20, 2)}</a><strong>微醺报告</strong><span class="round"></span></header>
      ${soonView("还没有报告", "先照一照，15 秒就能看到结果。", '<a class="primary jelly" href="#scan">去照一照</a>')}`;
  }
  const lv = levelOf(result);
  const level = LEVELS[lv];
  const score = Math.round((Number(result.score) || 0) * 100);
  const time = result.at ? new Date(result.at).toTimeString().slice(0, 5) : "演示";
  const bpm = result.bpm != null ? Math.round(result.bpm) : null;
  const bpmNote = bpm == null ? ["信号偏弱", "var(--muted)"] : bpm > 100 ? ["偏高 ↑", "#B2475C"] : bpm < 60 ? ["偏低 ↓", "var(--amber)"] : ["正常", "#3F7F88"];
  const share = result.pulse_peak_share != null ? Math.round(result.pulse_peak_share * 100) : null;
  const t = Math.round(Math.max(Number(result.threshold) || 0.5, 0.5) * 100);
  return `
    <header class="topbar center">
      <a class="round glass" href="#scan" aria-label="返回">${icon("back", 20, 2)}</a>
      <span class="pill glass">微醺报告 · ${esc(time)}</span>
      <a class="round glass" href="#invite" aria-label="分享给好友">${icon("share", 18, 2)}</a>
    </header>
    <section class="verdict">
      <div class="glass-cup">
        <img class="float" src="${CUP}" alt="江户切子水晶威士忌杯" width="230" height="224">
        ${spark(14, 56, 38)}${spark(11, 186, 78, 0.9)}
      </div>
      <div class="reading">
        <span class="muted">酒停在了</span>
        <b class="big">${score}</b>
        <span class="level-tag">${esc(level.tag)}</span>
        <span class="muted small">酒越高越上头<br>${score < 50 ? "你在半杯以下" : "已经过半杯啦"}</span>
      </div>
    </section>
    <div class="scale" role="img" aria-label="当前档位：${esc(level.name)}">
      ${LEVELS.map((l, i) => `<span class="${i === lv ? "on" : ""}"><i style="background:${l.color}"></i>${esc(l.name)}</span>`).join("")}
    </div>
    <div class="stats">
      <div class="glass"><small>心率</small><b>${bpm ?? "--"}<small> 次/分</small></b><em style="color:${bpmNote[1]}">${bpmNote[0]}</em></div>
      <div class="glass"><small>脉搏信号</small><b>${share ?? "--"}<small>${share == null ? "" : " %"}</small></b><em style="color:${share != null && share >= 45 ? "#3F7F88" : "var(--amber)"}">${share != null && share >= 45 ? "稳定" : "偏弱"}</em></div>
      <div class="glass"><small>画面倾向</small><b>${result.drunk_like ? "偏醉" : "偏醒"}</b><em style="color:var(--muted)">阈值 ${t}</em></div>
    </div>
    <div class="cup-says glass">
      <span class="display">杯子说</span>
      <p>${esc(level.say)}</p>
    </div>
    ${result.demo ? '<p class="demo-note">这是演示数据，不是你的检测结果</p>' : ""}
    <a class="next-pick glass jelly" href="#pick/${lv >= 2 ? "sober" : "table"}">
      ${seatFaces(24)}
      <span class="txt"><b>下一杯喝什么？</b><small>${lv >= 2 ? "有点上头了，让顾问们只挑不含酒精的" : "按你现在的状态，请四位顾问商量一下"}</small></span>
      <span class="chev" aria-hidden="true">${icon("next", 16, 2)}</span>
    </a>
    <div class="cta">
      <a class="ghost glass jelly" href="#guard">开启宿醉保护</a>
      <a class="primary jelly" href="#events">看看附近的局<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></a>
    </div>
    <p class="footnote">状态估计仅供参考，不能用来判断能否开车</p>`;
}


/* ---------- ⑦ 我的 ----------
   名片 / 信誉 / 酒品 / 紧急联系人 / 宿醉保护 都来自后端；
   「本周微醺记录」后端不保存检测结果，所以只记在这台手机上（localStorage）。 */
const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];
const dayKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function readHistory() {
  try { return JSON.parse(localStorage.getItem("jiuda_lite_history") || "[]"); } catch { return []; }
}
function recordHistory(result) {
  const list = readHistory().filter(row => Date.now() - new Date(row.day).getTime() < 14 * 864e5);
  list.push({ day: dayKey(new Date()), score: Number(result.score) || 0, lv: levelOf(result) });
  try { localStorage.setItem("jiuda_lite_history", JSON.stringify(list.slice(-60))); } catch { /* 忽略 */ }
}
function weekBars() {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const history = readHistory();
  return WEEKDAYS.map((name, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const rows = history.filter(r => r.day === dayKey(d));
    const top = rows.sort((a, b) => b.score - a.score)[0];
    return { name, top };
  });
}

const myContact = () => (state.mine || []).find(r => r.kind === "contact" && r.status === "active")?.body;
function activeProtection() {
  return (state.mine || [])
    .filter(r => r.kind === "protection" && (r.status === "active" || r.status === "sending"))
    .sort((a, b) => (b.created || 0) - (a.created || 0))[0];
}
const hhmm = seconds => new Date(seconds * 1000).toTimeString().slice(0, 5);

function mineView() {
  const profile = myProfile();
  const stats = state.self_stats || {};
  const hosted = (state.mine || []).filter(r => r.kind === "event" && r.status === "active").length;
  const joined = (state.mine || []).filter(r => r.kind === "join" && r.status === "active").length;
  const bars = weekBars();
  const tops = bars.filter(b => b.top);
  const weekNote = !tops.length ? "这周还没照过" : tops.some(b => b.top.lv >= 2) ? "有一天上头了，注意哦" : "都在刚刚好以内";
  const contact = myContact();
  const prot = activeProtection();
  const sub = profile ? [profile.body?.area, profile.body?.vibe, profile.body?.flavor].filter(Boolean).join(" · ") : "还没有搭友名片，点右上角创建";
  const row = (ic, label, value, attrs) => `<a class="menu-row" ${attrs}><span class="menu-ic" aria-hidden="true">${ic}</span><span class="menu-label">${label}</span>${value}<span class="chev" aria-hidden="true">${icon("next", 16, 2)}</span></a>`;
  const ICONS = {
    shield: icon("shield", 18, 2), person: icon("me", 18, 2), clock: icon("clock", 18, 2), crown: icon("crown", 18, 2), plus: icon("plusCircle", 18, 2),
  };
  return `
    <header class="me-head">
      <span class="me-avatar" aria-hidden="true">${esc(displayName().slice(0, 1))}</span>
      <span class="me-name"><b class="display">${esc(displayName())}</b><small>${esc(sub)}</small></span>
      <button type="button" class="round glass" data-settings aria-label="设置">${icon("gear", 20, 1.8)}</button>
    </header>
    <section class="me-stats glass">
      <span><b>${stats.score ?? "—"}</b><small>信誉分</small></span>
      <span><b>${stats.manners != null ? (stats.manners / 20).toFixed(1) : "—"}</b><small>酒品</small></span>
      <span><b>${hosted + joined}</b><small>组局</small></span>
    </section>
    <section class="week glass">
      <div class="week-head"><h2 class="display">本周微醺记录</h2><small>${weekNote}</small></div>
      <div class="week-bars">${bars.map(b => `<span><i>${b.top ? `<em style="height:${Math.max(14, Math.round(b.top.score * 100))}%;background:${LEVELS[b.top.lv].color}"></em>` : ""}</i><small>${b.name}</small></span>`).join("")}</div>
      <p class="week-foot">只记在这台手机上，不会上传</p>
    </section>
    <nav class="menu glass" aria-label="我的设置">
      ${row(ICONS.shield, "酒蒙子模式", `<span class="switch${guardOn() ? " on" : ""}" aria-hidden="true"><i></i></span>`, 'href="#guard"')}
      ${row(ICONS.person, "紧急联系人", `<span class="menu-val">${contact ? esc(contact.name) : "未设置"}</span>`, 'href="#" data-edit-contact')}
      ${row(ICONS.clock, "宿醉保护", `<span class="menu-val">${prot ? hhmm(prot.body.deadline) : "未开启"}</span>`, 'href="#guard"')}
      ${row(ICONS.crown, "会员中心", '<span class="price">¥28/月</span>', 'href="#" data-vip')}
      ${row(ICONS.clock, "消息通知", `<span data-inbox-count>${unreadCount() || ""}</span>`, 'href="/classic#notifications"')}
      ${row(ICONS.person, "我的好友", "", 'href="/classic#following"')}
      ${window.JiudaApkDownload?.canDownload() ? row(ICONS.plus, "下载 Android APK", "", 'href="/download/jiuda.apk" download="jiuda.apk"') : ""}
      ${row(ICONS.plus, "邀请好友", "", 'href="#invite"')}
    </nav>`;
}

function openProfile() {
  const p = myProfile();
  const opt = (list, cur) => list.map(v => `<option${v === cur ? " selected" : ""}>${esc(v)}</option>`).join("");
  openSheet(p ? "编辑搭友名片" : "创建搭友名片", `<form data-form="profile">
    <label class="field">昵称<input name="title" maxlength="22" value="${esc(p?.title || state.user?.username || "")}" required></label>
    <label class="field">常驻城市与商圈<input name="area" maxlength="22" value="${esc(p?.body?.area || city + " · ")}" required></label>
    <div class="row2">
      <label class="field">组局偏好<select name="vibe">${opt(["聊天", "音乐", "品鉴"], p?.body?.vibe)}</select></label>
      <label class="field">喜欢的风味<select name="flavor">${opt(["清爽", "果香", "醇厚"], p?.body?.flavor)}</select></label>
    </div>
    <p class="muted" style="font-size:12px">名片会公开给同城搭友。申请需要审核的局时，发起人会看到它。</p>
    <p class="form-error" role="alert"></p>
    <button type="submit" class="primary jelly">保存名片</button>
  </form>`);
}

function openContact() {
  const c = myContact();
  openSheet("紧急联系人", `<form data-form="contact">
    <label class="field">称呼<input name="name" maxlength="40" value="${esc(c?.name || "")}" placeholder="比如：妈妈" required></label>
    <label class="field">电话<input name="phone" type="tel" maxlength="25" value="${esc(c?.phone || "")}" placeholder="13800000000" required></label>
    <p class="muted" style="font-size:12px">目前只能保存 1 位，新保存的会替换旧的。电话只用于宿醉保护通知和一键拨打。</p>
    <p class="form-error" role="alert"></p>
    <button type="submit" class="primary jelly">保存</button>
  </form>`);
}

function openSettings() {
  openSheet("设置", `<div class="menu" style="padding:0">
    <a class="menu-row" href="#" data-edit-profile><span class="menu-label">${myProfile() ? "编辑搭友名片" : "创建搭友名片"}</span><span class="chev">${icon("next", 16, 2)}</span></a>
    <a class="menu-row" href="#" data-edit-contact><span class="menu-label">紧急联系人</span><span class="chev">${icon("next", 16, 2)}</span></a>
  </div>
  <button type="button" class="ghost glass jelly" style="width:100%;margin-top:14px" data-logout>退出登录</button>`);
}


/* ---------- ⑧ 酒蒙子模式 ----------
   开启后整个精简版锁在这一页（其他页面暂停），点「我已安全到家」才退出。
   模式开关记在这台手机上；宿醉保护计时走后端 protection / cancel，
   需要服务器接了通知服务（state.delivery）才会到点自动通知紧急联系人。 */
let guardTimer;
function guardOn() { try { return localStorage.getItem("jiuda_lite_guard") === "1"; } catch { return false; } }
function setGuard(on) { try { on ? localStorage.setItem("jiuda_lite_guard", "1") : localStorage.removeItem("jiuda_lite_guard"); } catch { /* 忽略 */ } }

function minutesOptions(selected = 120) {
  const now = new Date();
  const two = new Date(now);
  two.setHours(26, 0, 0, 0);
  if (two - now > 24 * 36e5) two.setDate(two.getDate() - 1);
  const toTwo = Math.round((two - now) / 6e4);
  const list = [[60, "1 小时后"], [120, "2 小时后"], [180, "3 小时后"], [240, "4 小时后"]];
  if (toTwo >= 10 && toTwo <= 720) list.push([toTwo, "凌晨 02:00"]);
  return list.map(([m, label]) => `<option value="${m}"${m === selected ? " selected" : ""}>${label}</option>`).join("");
}

function contactCards() {
  const c = myContact();
  const phone = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';
  return `<div class="contacts">
    ${c ? `<div class="contact glass"><span class="c-face" aria-hidden="true">${esc(c.name.slice(0, 1))}</span><span class="c-txt"><b>${esc(c.name)}</b><small>紧急联系人 · ${esc(c.phone)}</small></span><a class="call jelly" href="tel:${esc(c.phone.replace(/\s/g, ""))}" aria-label="呼叫${esc(c.name)}">${phone}</a></div>`
      : `<button type="button" class="contact glass add" data-edit-contact><span class="c-face" aria-hidden="true">+</span><span class="c-txt"><b>添加紧急联系人</b><small>到点没确认平安时通知 TA</small></span></button>`}
    <div class="contact glass"><span class="c-face red" aria-hidden="true">120</span><span class="c-txt"><b>120 急救</b><small>叫不醒、呼吸异常请立刻拨打</small></span><a class="call red jelly" href="tel:120" aria-label="拨打 120">${phone}</a></div>
  </div>`;
}

function guardView() {
  const on = guardOn();
  const prot = activeProtection();
  if (!on) {
    return `
      <header class="topbar center"><a class="round glass" href="#mine" aria-label="返回">${icon("back", 20, 2)}</a><strong>酒蒙子模式</strong><span class="round" aria-hidden="true"></span></header>
      <section class="guard-hero">
        <span class="vt display">别担心</span>
        <span><b class="display">今晚我们陪你到家</b><small>开启后其他功能会暂停，确认安全到家才退出。到点没确认，会提醒你的紧急联系人。</small></span>
      </section>
      <div class="guard-setup glass">
        <label class="field">几点前确认平安<select id="guard-minutes">${minutesOptions()}</select></label>
        ${state.delivery ? "" : '<p class="muted" style="font-size:12px">这台服务器还没接自动通知服务，到点不会自动发消息，需要时请直接拨打下面的电话。</p>'}
      </div>
      <p class="guard-label">紧急联系人</p>
      ${contactCards()}
      <button type="button" class="primary jelly big-cta" data-guard-start>开启酒蒙子模式<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></button>`;
  }
  const deadline = prot?.body?.deadline;
  const ring = deadline
    ? `<div class="ring" style="--turn:0turn" id="guard-ring"><div><b id="guard-left">--:--</b><small>剩余时间</small></div></div>
       <div class="ring-txt"><b>宿醉保护已开启</b><small>${hhmm(deadline)} 前没有点「我已安全到家」，会自动通知你的紧急联系人</small>
       ${prot.status === "active" && !prot.body.attempts ? '<button type="button" class="link-btn" data-guard-edit>修改截止时间</button>' : '<small style="color:#B2475C">正在通知紧急联系人</small>'}</div>`
    : `<div class="ring off"><div><b>—</b><small>未计时</small></div></div>
       <div class="ring-txt"><b>没有开启自动通知</b><small>${state.delivery ? "可以设一个截止时间，到点没确认就通知紧急联系人。" : "服务器没接自动通知服务。需要帮忙时，直接拨打下面的电话。"}</small>
       ${state.delivery && myContact() ? '<button type="button" class="link-btn" data-guard-edit>设置截止时间</button>' : ""}</div>`;
  return `
    <header class="topbar center"><span class="round" aria-hidden="true"></span><span class="pill glass"><span class="dot" style="background:#E8506E"></span>酒蒙子模式 · 保护中</span><span class="round" aria-hidden="true"></span></header>
    <section class="guard-hero">
      <span class="vt display">别担心</span>
      <span><b class="display">我们陪你到家</b><small>其他功能已暂停，确认安全后才能退出</small></span>
    </section>
    <div class="guard-card glass">${ring}</div>
    <p class="guard-label">紧急联系人</p>
    ${contactCards()}
    <p class="guard-foot">电话只用于提醒你的紧急联系人，其他用户看不到</p>
    <button type="button" class="primary jelly big-cta" data-guard-safe>我已安全到家<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></button>`;
}

function tickGuard() {
  const prot = activeProtection();
  const left = document.getElementById("guard-left");
  const ringEl = document.getElementById("guard-ring");
  if (!prot || !left || !ringEl) return;
  const created = prot.created || (prot.body.deadline - 7200);
  const total = Math.max(60, prot.body.deadline - created);
  const remain = Math.max(0, prot.body.deadline - Date.now() / 1000);
  const h = Math.floor(remain / 3600), m = Math.floor(remain % 3600 / 60), s = Math.floor(remain % 60);
  left.textContent = h ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  ringEl.style.setProperty("--turn", (remain / total).toFixed(4) + "turn");
}

async function startProtection(minutes) {
  if (!state.delivery || !myContact()) return null;
  return api("/api/action/protection", { minutes });
}

async function guardStart() {
  const minutes = Number($("#guard-minutes")?.value || 120);
  setGuard(true);
  try {
    if (state.delivery && !myContact()) toast("还没设紧急联系人，先开启了模式，记得补上");
    else await startProtection(minutes);
  } catch (error) {
    toast(error.message);
  }
  await reload();
  render();
}

function openGuardEdit() {
  openSheet("截止时间", `<form data-form="guard-edit">
    <label class="field">几点前确认平安<select name="minutes">${minutesOptions()}</select></label>
    <p class="form-error" role="alert"></p>
    <button type="submit" class="primary jelly">保存</button>
  </form>`);
}

async function guardSafe() {
  const prot = activeProtection();
  if (prot && prot.status === "active" && !prot.body.attempts) {
    try { await api("/api/action/cancel", { target: "now" }); } catch (error) { toast(error.message); }
  }
  setGuard(false);
  await reload();
  toast("到家啦，好好休息～");
  location.hash = "home";
  render();
}

/* ---------- ⑨ 邀请好友 / ⑩ 好友收到 · 落地页 ----------
   海报上的二维码由 qr.js 在本地生成，指向落地页：
   /static/lite/index.html?i=邀请码&n=昵称&s=微醺指数#landing
   邀请码用后端给的 state.invite。后端目前不记录邀请关系、也不发奖励，
   所以「邀请进度」先只展示规则，不显示人数。 */
const INVITE_REWARDS = [["7 天", "会员免费用"], ["1 次", "报告深度解读"]];
const INVITE_STEPS = [[1, "7 天会员"], [3, "1 个月"], [5, "限定皮肤"], [10, "年度会员"]];
const LOCK_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

const scoreOf = result => Math.round((Number(result.score) || 0) * 100);
function inviteLink() {
  const result = readResult();
  const url = new URL("/static/lite/index.html", state.share || location.origin);
  if (state.invite) url.searchParams.set("i", state.invite);
  url.searchParams.set("n", displayName().slice(0, 12));
  if (result) url.searchParams.set("s", scoreOf(result));
  url.hash = "landing";
  return url.toString();
}
function posterDate(result) {
  const d = new Date(result?.at || Date.now());
  return `${d.getMonth() + 1}.${d.getDate()} · ${d.toTimeString().slice(0, 5)}`;
}

function posterCard(result) {
  const level = result ? LEVELS[levelOf(result)] : null;
  let qr = "";
  try {
    const grid = QR.encode(inviteLink());
    const canvas = document.createElement("canvas");
    const scale = 16;
    canvas.width = canvas.height = (grid.length + 8) * scale;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "black";
    grid.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) ctx.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
    }));
    qr = `<img draggable="false" width="64" height="64" style="-webkit-touch-callout:default" src="${canvas.toDataURL()}" alt="邀请二维码">`;
  } catch { qr = "二维码生成失败"; }
  return `<div class="poster">
      <div class="poster-head"><span><b class="display">酒搭</b><small>DEEPDRINK</small></span><small>${posterDate(result)}</small></div>
      <img class="float poster-cup" src="${CUP}" alt="切子水晶杯">
      <div class="poster-score">${result
        ? `<small>今晚酒停在了</small><b>${scoreOf(result)}</b><span class="tag-gold">${level.tag}</span>`
        : `<small>今晚还没照</small><b class="display none">一起照</b>`}</div>
      <span class="vt display poster-vt">杯中照影</span>
      <div class="poster-say"><b class="display">${result ? level.poster : "来酒搭照一照，<br>看看杯里的自己"}</b><small>状态估计仅供参考</small></div>
      <div class="poster-qr">${qr}<span><b>扫码来「酒搭」照一照</b><small>长按二维码保存</small><button type="button" class="link-btn" data-save-qr>保存二维码</button></span></div>
    </div>`;
}

function inviteView() {
  return `
    <header class="topbar center"><button type="button" class="round glass" data-back aria-label="返回">${icon("back", 20, 2)}</button><span class="pill glass">邀请好友</span><button type="button" class="round text-btn" data-invite-rules>规则</button></header>
    <section class="invite-head"><h1 class="display">邀好友 · 一起微醺</h1><p>好友扫码完成首次照一照，你们各得 7 天会员</p></section>
    ${posterCard(readResult())}
    <div class="both glass"><span class="display">你们<br>各得</span>${INVITE_REWARDS.map(([a, b], i) => `<span class="${i ? "plain" : "gold"}"><b>${a}</b><small>${b}</small></span>`).join("")}</div>
    <div class="ladder glass">
      <div class="ladder-head"><b>邀请奖励</b><span>邀请记录上线后在这里显示进度</span></div>
      <div class="steps"><i aria-hidden="true"></i>${INVITE_STEPS.map(([n, label]) => `<span><em>${n}</em><small>${label}</small></span>`).join("")}</div>
    </div>
    <button type="button" class="primary jelly big-cta invite-cta" data-share-poster>分享海报给好友<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></button>
    <p class="footnote" style="margin-top:10px">仅限 18 岁以上 · 理性饮酒，酒后不开车</p>`;
}

function openInviteRules() {
  openSheet("邀请规则", `<ol class="rules">
    <li>好友通过你的海报二维码或链接注册，并完成第一次照一照，算邀请成功。</li>
    <li>每邀请成功 1 位，你和好友各得 7 天会员、1 次微醺报告深度解读。</li>
    <li>累计邀请 1 / 3 / 5 / 10 人，分别解锁 7 天会员、1 个月会员、限定皮肤、年度会员。</li>
    <li>仅限 18 岁以上用户参与。理性饮酒，酒后不开车。</li>
  </ol>
  <p class="muted" style="font-size:12px;margin-top:12px">邀请奖励还在开发中，记录和发放以正式上线为准。</p>`);
}

/* 把海报画成图片：能分享图片就直接分享，不能就弹出图片让用户长按保存 */
function loadImage(src) {
  return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
async function drawPoster() {
  const result = readResult();
  const level = result ? LEVELS[levelOf(result)] : null;
  const S = 3, W = 310, H = 372;
  const c = document.createElement("canvas");
  c.width = W * S; c.height = H * S;
  const g = c.getContext("2d");
  g.scale(S, S);
  try { await document.fonts.load('20px "Jiuda KuaiLe"'); } catch { /* 用系统字体兜底 */ }
  const display = size => `${size}px "Jiuda KuaiLe", "PingFang SC", sans-serif`;
  const sans = (size, weight = 400) => `${weight} ${size}px "PingFang SC", "Noto Sans SC", sans-serif`;
  g.fillStyle = "#FFFDF8"; roundRect(g, 0, 0, W, H, 26); g.fill();
  g.fillStyle = "#231F1C"; g.font = display(19); g.textBaseline = "alphabetic"; g.fillText("酒搭", 16, 34);
  g.fillStyle = "#5E554D"; g.font = sans(9); g.fillText("DEEPDRINK", 58, 34);
  g.textAlign = "right"; g.font = sans(10); g.fillText(posterDate(result), W - 16, 33);
  try { g.drawImage(await loadImage(CUP), 2, 44, 160, 155); } catch { /* 图片失败就不画杯子 */ }
  g.textAlign = "right";
  if (result) {
    g.fillStyle = "#5E554D"; g.font = sans(11); g.fillText("今晚酒停在了", W - 16, 66);
    g.fillStyle = "#231F1C"; g.font = sans(52, 900); g.fillText(String(scoreOf(result)), W - 16, 118);
    g.font = sans(11, 700);
    const tw = g.measureText(level.tag).width + 18;
    const grad = g.createLinearGradient(W - 16 - tw, 0, W - 16, 0);
    grad.addColorStop(0, "#FBE3A4"); grad.addColorStop(1, "#E9A54E");
    g.fillStyle = grad; roundRect(g, W - 16 - tw, 126, tw, 20, 10); g.fill();
    g.fillStyle = "#231F1C"; g.textAlign = "center"; g.fillText(level.tag, W - 16 - tw / 2, 140);
  } else {
    g.fillStyle = "#5E554D"; g.font = sans(11); g.fillText("今晚还没照", W - 16, 66);
    g.fillStyle = "#231F1C"; g.font = display(30); g.fillText("一起照", W - 16, 104);
  }
  g.textAlign = "center"; g.fillStyle = "#231F1C"; g.font = display(14);
  [..."杯中照影"].forEach((ch, i) => g.fillText(ch, W - 27, 176 + i * 17));
  g.textAlign = "left"; g.font = display(18);
  (result ? level.poster : "来酒搭照一照，<br>看看杯里的自己").split("<br>").forEach((line, i) => g.fillText(line, 16, 228 + i * 24));
  g.fillStyle = "#5E554D"; g.font = sans(10); g.fillText("状态估计仅供参考", 16, 270);
  g.fillStyle = "rgba(255,255,255,.85)"; roundRect(g, 12, H - 80, W - 24, 68, 16); g.fill();
  g.strokeStyle = "rgba(35,31,28,.06)"; g.lineWidth = 1; g.stroke();
  const grid = QR.encode(inviteLink()), n = grid.length, box = 52, cell = box / (n + 2);
  g.fillStyle = "#fff"; g.fillRect(20, H - 72, box, box);
  g.fillStyle = "#231F1C";
  grid.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect(20 + (x + 1) * cell, H - 72 + (y + 1) * cell, cell + 0.05, cell + 0.05); }));
  g.font = sans(12, 700); g.fillText("扫码来「酒搭」照一照", 84, H - 50);
  g.fillStyle = "#5E554D"; g.font = sans(10); g.fillText("扫码自动绑定邀请 · 新人得 7 天会员", 84, H - 32);
  return c;
}

async function sharePoster() {
  let canvas;
  try { canvas = await drawPoster(); } catch { toast("海报生成失败，可以截图分享"); return; }
  const link = inviteLink();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  const file = blob && new File([blob], "jiuda-invite.png", { type: "image/png" });
  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "酒搭邀请", text: "来酒搭照一照，看看杯里的自己" });
      return;
    }
  } catch (error) {
    if (error?.name === "AbortError") return;
  }
  openSheet("分享海报", `<img class="poster-img" src="${canvas.toDataURL("image/png")}" alt="邀请海报">
    <p class="muted" style="font-size:12px;text-align:center;margin:10px 0 14px">手机上长按图片保存，电脑上右键另存为</p>
    <button type="button" class="ghost glass jelly" style="width:100%" data-copy="${esc(link)}">复制邀请链接</button>`);
}

function landingView() {
  const q = new URLSearchParams(location.search);
  const code = q.get("i") || "";
  const name = (q.get("n") || "好友").slice(0, 12);
  const score = /^\d{1,3}$/.test(q.get("s") || "") ? q.get("s") : null;
  if (/^[A-Za-z0-9_-]{1,50}$/.test(code)) { try { localStorage.setItem("jiuda_lite_invited_by", code); } catch { /* 忽略 */ } }
  const android = /Android/i.test(navigator.userAgent);
  const cta = android ? ["/download/jiuda.apk", "下载酒搭 · 领取新人礼"] : ["#home", "注册酒搭 · 领取新人礼"];
  return `
    <div class="landing-url glass">${LOCK_ICON}${esc(location.host)}${code ? "/i/" + esc(code.slice(0, 6).toUpperCase()) : ""}</div>
    <section class="landing-from">
      <span class="me-avatar sm" aria-hidden="true">${esc(name.slice(0, 1))}</span>
      <span><b>${esc(name)}</b> 邀请你<br><small>${score ? `今晚 TA 的微醺指数是 ${score}` : "一起来照照杯里的自己"}</small></span>
    </section>
    <section class="landing-hero">
      <h1 class="display">来<br>酒搭<br>照一照</h1>
      <span class="vt">看看杯里的自己</span>
      <img class="float" src="${CUP}" alt="" aria-hidden="true">
    </section>
    <div class="gift glass">
      <b>新人礼 · 已自动关联${esc(name)}的邀请</b>
      <div>${INVITE_REWARDS.map(([a, b], i) => `<span class="${i ? "plain" : "gold"}"><em>${a}</em><small>${i ? "微醺报告深度解读" : b}</small></span>`).join("")}</div>
    </div>
    <a class="primary jelly big-cta" href="${cta[0]}">${cta[1]}<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></a>
    <p class="landing-login">已有账号？<a href="#home">打开酒搭</a></p>
    <p class="footnote landing-foot">仅限 18 岁以上用户 · 理性饮酒，酒后不开车</p>`;
}

/* ---------- ⑥ 广场 ----------
   帖子来自后端 state.posts（标题 + 正文），发帖走 /api/action/post。
   后端没有分类、作者名和点赞：
   - 分类写在正文末尾的话题标签里（如「#漂亮饭」），原版前端看到的也是一段正常文字；
   - 作者只认得出自己的帖子，其他人显示「搭友」；
   - 不显示点赞数，改显示发布时间。
   「本周微醺打卡」卡片来自这台手机上的照一照记录。 */
const SQUARE_TABS = ["推荐", "漂亮饭", "酒文化", "打卡"];
const POST_TAGS = SQUARE_TABS.slice(1);
const POST_WASH = [
  "linear-gradient(160deg,#F7DFA0,#FBF3E2)", "linear-gradient(160deg,#F9C9D2,#FBEDE6)",
  "linear-gradient(160deg,#BFE6EA,#EEF7F6)", "linear-gradient(160deg,#F6E3B4,#FFF8EA)",
];
let squareTab = "推荐";
let squareQuery = "";

function parsePost(row) {
  const raw = String(row.body?.detail || "");
  const m = raw.match(/\s*#(漂亮饭|酒文化|打卡)\s*$/);
  const mine = (state.mine || []).some(r => r.id === row.id);
  return {
    id: row.id, title: String(row.title || ""), detail: m ? raw.slice(0, m.index) : raw,
    tag: m ? m[1] : "", created: row.created, mine, author: mine ? displayName() : "搭友",
  };
}
function ago(seconds) {
  if (!seconds) return "";
  const diff = Date.now() / 1000 - seconds;
  if (diff < 60) return "刚刚";
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  const d = new Date(seconds * 1000);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

function weekCheckinCard() {
  const tops = weekBars().filter(b => b.top);
  if (!tops.length) return null;
  const okDays = tops.filter(b => b.top.lv <= 1).length;
  return {
    height: 120, html: `<a class="post glass" href="#mine">
      <div class="post-hero" style="height:120px;background:${POST_WASH[2]}"><span class="display hero-t">本周<br>微醺打卡</span><b class="times">×${tops.length}</b></div>
      <div class="post-body"><b>${okDays === tops.length ? `${tops.length} 次都停在了刚刚好，奖励自己一杯茶` : `照了 ${tops.length} 次，有 ${tops.length - okDays} 次喝多了点`}</b>
      <span class="post-meta"><i class="face" style="background:${SWATCH[1]}"></i><span>${esc(displayName())} · 只有你能看到</span></span></div></a>`,
  };
}

function postCard(p, i) {
  const short = [...p.title].length <= 8;
  const variant = i % 4;
  const heights = [170, 120, 120, 150];
  const h = heights[variant];
  let hero;
  if (variant === 0) {
    hero = `<img src="${CUP}" alt="" aria-hidden="true" class="hero-cup"><span class="vt display hero-vt">${esc(p.tag || "搭友分享")}</span>`;
  } else {
    hero = `<span class="display hero-t">${short ? twoLines(p.title) : (p.tag ? esc(p.tag) : "搭友<br>说说")}</span>`;
    if (variant === 2 && p.tag) hero += `<span class="hero-tag">${esc(p.tag)}</span>`;
    if (variant === 3) hero += '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
  }
  const line = variant === 0 || !short ? p.title : (p.detail || p.title);
  return {
    height: h + 70, html: `<button type="button" class="post glass" data-post="${esc(p.id)}">
      <div class="post-hero" style="height:${h}px;background:${POST_WASH[variant]}">${hero}</div>
      <div class="post-body"><b>${esc(line)}</b>
      <span class="post-meta"><i class="face" style="background:${SWATCH[(i + 1) % SWATCH.length]}"></i><span>${esc(p.author)}</span><small>${esc(ago(p.created))}</small></span></div></button>`,
  };
}

function squareView() {
  const q = squareQuery.trim().toLowerCase();
  const posts = (state.posts || []).map(parsePost)
    .filter(p => squareTab === "推荐" || p.tag === squareTab)
    .filter(p => !q || (p.title + p.detail).toLowerCase().includes(q));
  const cards = posts.map(postCard);
  const checkin = (squareTab === "推荐" || squareTab === "打卡") && !q ? weekCheckinCard() : null;
  if (checkin) cards.splice(Math.min(1, cards.length), 0, checkin);
  const cols = [[], []], h = [0, 0];
  cards.forEach(c => { const k = h[0] <= h[1] ? 0 : 1; cols[k].push(c.html); h[k] += c.height; });
  return `
    <header class="square-head"><h1 class="display">广场</h1>
      <span><button type="button" class="round glass" data-new-post aria-label="发动态">${icon("plus", 20, 2)}</button>
      <button type="button" class="round glass" data-search aria-label="搜索">${icon("search", 20, 2)}</button></span></header>
    <div class="chips square-chips">${SQUARE_TABS.map(t => `<button type="button" data-square-tab="${t}" aria-pressed="${t === squareTab}">${t}</button>`).join("")}</div>
    ${q ? `<button type="button" class="search-chip" data-clear-search>搜索：${esc(squareQuery)} <span aria-hidden="true">×</span></button>` : ""}
    ${cards.length
      ? `<div class="masonry"><div>${cols[0].join("")}</div><div>${cols[1].join("")}</div></div>`
      : `<section class="soon"><h2 class="display">${q ? "没有找到相关动态" : squareTab === "推荐" ? "广场还很安静" : `还没有「${squareTab}」的动态`}</h2>
          <p>${q ? "换个词试试。" : "分享一顿漂亮饭、一点酒知识，或者今晚的微醺打卡。"}</p>
          <button type="button" class="primary jelly" data-new-post>发第一条动态</button></section>`}`;
}

function openPost(id) {
  const row = (state.posts || []).find(r => r.id === id);
  if (!row) { toast("这条动态已经不在了"); return; }
  const p = parsePost(row);
  openSheet(p.tag || "动态", `<article class="post-full">
    <h3>${esc(p.title)}</h3>
    <p class="post-meta"><i class="face" style="background:${SWATCH[1]}"></i><span>${esc(p.author)}</span><small>${esc(ago(p.created))}</small></p>
    <p class="post-text">${esc(p.detail)}</p>
  </article>`);
}

function openNewPost() {
  openSheet("发动态", `<form data-form="post">
    <label class="field">标题<input name="title" maxlength="60" placeholder="比如：玉林路这家串串配精酿" required></label>
    <label class="field">想说的<textarea name="detail" maxlength="480" rows="5" placeholder="吃了什么、喝了什么、有什么新发现" required></textarea></label>
    <div class="field">分类<div class="chips" style="margin:6px 0 0">${POST_TAGS.map((t, i) =>
      `<label class="chip-radio"><input type="radio" name="tag" value="${t}"${i === 0 ? " checked" : ""}><span>${t}</span></label>`).join("")}
      <label class="chip-radio"><input type="radio" name="tag" value=""><span>不分类</span></label></div></div>
    <p class="muted" style="font-size:12px">发出后同城搭友都能看到，请不要发电话、住址等个人信息。</p>
    <p class="form-error" role="alert"></p>
    <button type="submit" class="primary jelly">发布</button>
  </form>`);
}

function openSearch() {
  openSheet("搜索广场", `<form data-form="search">
    <label class="field">关键词<input name="q" maxlength="30" value="${esc(squareQuery)}" placeholder="比如：精酿、威士忌" autofocus></label>
    <button type="submit" class="primary jelly">搜索</button>
  </form>`);
}

/* ---------- 还没做的页面 ---------- */

/* ---------- ⑪ 今晚喝什么（圆桌） ----------
   接 /api/recommend。后端的两种模式在界面上叫「圆桌商量」和「直接给答案」，
   不对用户提算法名：圆桌里是四位性格不同的顾问，各自先挑一杯，再对两款入围的投票。 */
const DRINK_IMG = id => `/static/${encodeURIComponent(id)}.webp`;
const drinkById = id => (state.drinks || []).find(d => d.id === id);
const SEATS = {
  "风味顾问": { ch: "味", name: "风味师", line: "先闻闻香气", c: "#F7DFA0" },
  "餐桌搭配师": { ch: "餐", name: "搭餐师", line: "得配点好吃的", c: "#F9C9D2" },
  "预算顾问": { ch: "算", name: "管家", line: "钱花在刀刃上", c: "#BFE6EA" },
  "风土导览": { ch: "土", name: "向导", line: "讲讲它从哪来", c: "#D9EBC8" },
};
const SEAT_LIST = Object.values(SEATS);
const AVATAR_PROPS = [
  '<path d="M11.4 20.5c0-6 3.8-9 8.6-9s8.6 3 8.6 9c-2.4-.2-4.4-1.6-5.4-3.6-1.6 2-4.6 3.4-11.8 3.6z" fill="#231F1C"/><path d="M24.6 31.2h4.4l-.6 3.3a1.6 1.6 0 0 1-3.2 0zM26.8 36.1v2.5M25.4 38.6h2.8" stroke="#231F1C" stroke-width="1.1" fill="#fff" stroke-linejoin="round"/>',
  '<path d="M13.2 15.4c-2.6-.6-3.2-4.6-.4-5.6 1-2.8 4.2-3.6 6.2-2 2-1.8 5.4-1 6.2 1.6 2.8.6 2.6 4.8-.2 5.8v1.6h-11.8z" fill="#fff" stroke="#231F1C" stroke-width="1.3" stroke-linejoin="round"/>',
  '<path d="M11.6 19c.6-5 4-7.4 8.4-7.4s7.8 2.4 8.4 7.4c-2-.4-4.6-2.6-8.4-4.4-3.8 1.8-6.4 4-8.4 4.4z" fill="#231F1C"/><circle cx="17" cy="21.5" r="2.6" fill="none" stroke="#231F1C" stroke-width="1"/><circle cx="23" cy="21.5" r="2.6" fill="none" stroke="#231F1C" stroke-width="1"/><path d="M19.6 21.4h.8" stroke="#231F1C" stroke-width="1"/><path d="M16.6 32.2l3.4 1.8 3.4-1.8v3.6l-3.4-1.8-3.4 1.8z" fill="#231F1C"/>',
  '<path d="M8.8 17.2c3-1 6.6-1.4 11.2-1.4s8.2.4 11.2 1.4" stroke="#231F1C" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M12.6 16.6c.4-5 3.4-7.6 7.4-7.6s7 2.6 7.4 7.6z" fill="#C9A46A" stroke="#231F1C" stroke-width="1.3" stroke-linejoin="round"/><path d="M12.9 14.4h14.2" stroke="#231F1C" stroke-width="1.6"/>'
];
const AVATAR_FACE = '<circle cx="20" cy="21" r="8.6" fill="#FBE6D2" stroke="#231F1C" stroke-width="1.3"/><circle cx="17" cy="21.5" r="1.05" fill="#231F1C"/><circle cx="23" cy="21.5" r="1.05" fill="#231F1C"/><path d="M17.8 24.6q2.2 1.6 4.4 0" stroke="#231F1C" stroke-width="1.1" fill="none" stroke-linecap="round"/><circle cx="15.3" cy="24" r="1.3" fill="#F29BA8" opacity=".7"/><circle cx="24.7" cy="24" r="1.3" fill="#F29BA8" opacity=".7"/>';
const AVATAR_BODY = ["#E9A54E", "#E88A9C", "#6FB3BC", "#8FB878"];
/* 四位顾问的小头像：同一张脸，配件区分（刘海+酒杯 / 厨师帽 / 眼镜领结 / 探险帽） */
function avatar(k, size = 40, dim = false) {
  const s = SEAT_LIST[k];
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 40 40" role="img" aria-label="${s.name}"${dim ? ' opacity=".3"' : ""}><clipPath id="avc${k}-${size}"><circle cx="20" cy="20" r="19"/></clipPath><circle cx="20" cy="20" r="19" fill="${s.c}"/><g clip-path="url(#avc${k}-${size})"><path d="M7 41c1.5-7 6.5-10 13-10s11.5 3 13 10z" fill="${AVATAR_BODY[k]}" stroke="#231F1C" stroke-width="1.3"/>${AVATAR_FACE}${AVATAR_PROPS[k]}</g><circle cx="20" cy="20" r="19" fill="none" stroke="#fff" stroke-width="2"/></svg>`;
}

const PICK_MODES = { table: "多智能体 · 分歧与投票", quick: "单智能体 · 偏好排序" };
const PICK_OPTS = {
  flavor: [["果香", "果香"], ["醇厚", "醇厚"], ["清爽", "清爽"]],
  kind: [["都可以", "都可以"], ["发酵", "酿造酒"], ["蒸馏", "烈酒"], ["无酒精", "不含酒精"]],
  context: [["聊天", "边喝边聊"], ["配晚餐", "配晚饭"], ["风味探索", "想尝点新的"]],
};
let pick = { mode: "table", flavor: "果香", kind: "都可以", context: "聊天", budget: 80, sober: false };
let pickResult = null;

function seatFaces(size = 30) {
  return `<span class="seat-faces">${SEAT_LIST.map((_, k) => avatar(k, size)).join("")}</span>`;
}

function pickView(id) {
  if (id === "sober") { pick = { ...pick, mode: "table", kind: "无酒精", context: "聊天", sober: true }; pickResult = null; }
  else if (id === "quick" || id === "table") { pick = { ...pick, mode: id, sober: false }; pickResult = null; }
  const radios = (name, list) => list.map(([value, label]) =>
    `<label class="opt"><input type="radio" name="${name}" value="${esc(value)}"${pick[name] === value ? " checked" : ""}><span>${esc(label)}</span></label>`).join("");
  const table = pick.mode === "table";
  return `
    <header class="topbar center">
      <a class="round glass" href="#home" aria-label="返回">${icon("back", 20, 2)}</a>
      <span class="pill glass">今晚喝什么</span>
      <span class="round" aria-hidden="true"></span>
    </header>
    <form data-form="pick" class="pick-form">
      <h1 class="display pick-title">${table ? "让四位顾问替你吵一架" : "说说口味，直接给答案"}</h1>
      <p class="pick-sub">${table ? "各挑一杯，再投票决定今晚喝什么。" : "风味师按你的口味和预算，挑出最合适的三杯。"}</p>
      <div class="advisors" aria-label="四位顾问">${SEAT_LIST.map((st, k) => `<span class="${table || k === 0 ? "" : "off"}">${avatar(k, 54)}<b>${st.name}</b><small>${st.line}</small></span>`).join("")}</div>
      <div class="seg glass" role="radiogroup" aria-label="怎么挑">
        <label><input type="radio" name="mode" value="table"${table ? " checked" : ""} data-pick-mode><span>圆桌商量</span></label>
        <label><input type="radio" name="mode" value="quick"${table ? "" : " checked"} data-pick-mode><span>直接给答案</span></label>
      </div>
      ${pick.sober ? `<p class="sober-note glass">${icon("shield", 16, 2)}今天已经有点上头了，这次只看不含酒精的。</p>` : ""}
      <fieldset class="opt-group"><legend>想要的口感</legend><div class="opts">${radios("flavor", PICK_OPTS.flavor)}</div></fieldset>
      <fieldset class="opt-group"><legend>喝不喝酒</legend><div class="opts">${radios("kind", PICK_OPTS.kind)}</div></fieldset>
      <fieldset class="opt-group"><legend>今晚的场合</legend><div class="opts">${radios("context", PICK_OPTS.context)}</div></fieldset>
      <fieldset class="opt-group"><legend>一杯的预算 <b id="budget-out">¥${pick.budget}</b></legend>
        <input class="budget" type="range" name="budget" min="20" max="200" step="5" value="${pick.budget}" aria-label="一杯的预算（元）" data-budget>
        <div class="budget-scale"><span>¥20</span><span>¥200</span></div>
      </fieldset>
      <p class="form-error" role="alert"></p>
      <button type="submit" class="primary jelly">${table ? "请他们开个小会" : "帮我挑一杯"}<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></button>
    </form>
    <div id="pick-result">${pickResult ? pickResultHtml(pickResult) : ""}</div>
    <p class="footnote">理性饮酒 · 酒后不开车</p>`;
}

function pickThinkingHtml() {
  return `<section class="debate thinking">
    <div class="section-head"><h2 class="display">正在商量…</h2></div>
    <div class="seats">${(pick.mode === "table" ? SEAT_LIST : [SEAT_LIST[0]]).map((s, i) => `
      <div class="seat glass" style="animation-delay:${i * .15}s">${avatar(i, 40)}
        <span class="seat-txt"><b>${s.name}</b><small>${s.line}…</small></span></div>`).join("")}</div>
  </section>`;
}

const voteText = v => v == null ? "" : (Math.abs(v - Math.round(v)) < .01 ? Math.round(v) : v.toFixed(1)) + " 票";

function pickResultHtml(result) {
  if (!result.ranking?.length) {
    return `<div class="empty-card glass"><div><strong>没挑到合适的</strong><p>预算再放宽一点，或换个口感试试。</p></div></div>`;
  }
  const [top, ...rest] = result.ranking;
  const d = drinkById(top.id) || { name: top.id, place: "", kind: "", price: "", food: "" };
  const table = (result.agents || []).length > 0;
  const seats = table ? result.agents.map(a => {
    const s = SEATS[a.name] || { name: a.name };
    const k = Math.max(0, SEAT_LIST.indexOf(SEATS[a.name]));
    const first = drinkById(a.first)?.name || a.first;
    const final = (a.runoff || []).map(id => drinkById(id)?.name || id).join(" / ");
    return `<article class="seat glass">${avatar(k, 40)}
      <span class="seat-txt"><b>${esc(s.name)}<em>先挑 ${esc(first)}</em></b><small>${esc(a.reason)}</small>
      ${final ? `<span class="ballot">最后一票 → ${esc(final)}</span>` : ""}</span></article>`;
  }).join("") : "";
  const kind = { 发酵: "酿造酒", 蒸馏: "烈酒", 无酒精: "不含酒精" }[d.kind] || d.kind;
  return `<section class="debate">
    <div class="section-head"><h2 class="display">${table ? "圆桌的决定" : "给你挑好了"}</h2>${table && top.votes != null ? `<span class="vote-pill">${rest[0]?.votes != null && Math.abs(rest[0].votes - top.votes) < .01 ? "平票 · 第一轮呼声更高" : "4 票里拿到 " + voteText(top.votes)}</span>` : ""}</div>
    <button type="button" class="winner glass jelly" data-drink="${esc(top.id)}">
      <img src="${DRINK_IMG(top.id)}" alt="" loading="lazy">
      <span class="w-txt"><small>今晚就喝</small><b class="display">${esc(d.name)}</b>
        <span>${esc([d.place, kind, d.price ? "约 ¥" + d.price : ""].filter(Boolean).join(" · "))}</span>
        ${d.food ? `<span class="food">配 ${esc(d.food)}</span>` : ""}</span>
    </button>
    ${result.reason ? `<div class="cup-says glass"><span class="display">${table ? "圆桌说" : "为什么"}</span><p>${esc(result.reason)}</p></div>` : ""}
    ${table ? `<div class="section-head"><h2 class="display">他们怎么说</h2></div><div class="seats">${seats}</div>` : ""}
    ${rest.length ? `<div class="section-head"><h2 class="display">也可以考虑</h2></div><div class="list">${rest.map(r => {
      const x = drinkById(r.id) || { name: r.id };
      return `<button type="button" class="row-card glass jelly" data-drink="${esc(r.id)}"><img class="swatch" src="${DRINK_IMG(r.id)}" alt="" loading="lazy">
        <span class="txt"><b>${esc(x.name)}</b><small>${esc([x.place, x.price ? "约 ¥" + x.price : ""].filter(Boolean).join(" · "))}</small></span>
        ${table && r.votes != null ? `<span class="count">${voteText(r.votes)}</span>` : ""}</button>`;
    }).join("")}</div>` : ""}
    <div class="cta">
      <button type="button" class="ghost glass jelly" data-pick-again>换个口味</button>
      <a class="primary jelly" href="#events">带它去组个局<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></a>
    </div>
  </section>`;
}

async function runPick(data) {
  pick = { ...pick, mode: data.mode, flavor: data.flavor, kind: data.kind, context: data.context, budget: Number(data.budget) || 80 };
  const box = $("#pick-result");
  box.innerHTML = pickThinkingHtml();
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  const started = Date.now();
  const result = await api("/api/recommend", {
    mode: PICK_MODES[pick.mode], flavor: pick.flavor, kind: pick.kind, context: pick.context, budget: pick.budget, city,
  });
  const wait = (pick.mode === "table" ? 1400 : 600) - (Date.now() - started);   // 留一点「商量」的时间感
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  pickResult = result;
  if (location.hash.startsWith("#pick")) {
    box.innerHTML = pickResultHtml(result);
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function openDrink(id) {
  const d = drinkById(id);
  if (!d) return;
  const kind = { 发酵: "酿造酒", 蒸馏: "烈酒", 无酒精: "不含酒精" }[d.kind] || d.kind;
  openSheet(d.name, `<div class="drink-sheet">
    <img src="${DRINK_IMG(d.id)}" alt="">
    <div class="tags"><span class="tag">${esc(d.place)}</span><span class="tag">${esc(kind)}</span><span class="tag">${esc(d.flavor)}</span><span class="tag teal">约 ¥${esc(d.price)}</span></div>
    <p>${esc(d.story || "")}</p>
    <p class="muted">适合搭配：${esc(d.food)}</p>
    <a class="primary jelly" href="#events" data-close>约人一起喝<span class="gold-btn" aria-hidden="true">${icon("next", 15, 2.6)}</span></a>
  </div>`);
}

function openVip() {
  const done = (state.mine || []).some(r => r.kind === "vip");
  openSheet("会员中心", `<div class="vip-sheet">
    <div class="vip-card"><b class="display">酒搭月度会员</b><span>¥28 / 月</span></div>
    <p class="muted">会员权益还在准备中。现在登记意向不会扣款，正式开通时会第一时间告诉你。</p>
    <button type="button" class="primary jelly" data-vip-join${done ? " disabled" : ""}>${done ? "已登记意向" : "登记会员意向"}</button>
  </div>`);
}

function soonView(title, text, extra = "") {
  return `<section class="soon">
    <img class="float" src="${CUP}" alt="">
    <h1 class="display">${esc(title)}</h1>
    <p>${esc(text)}</p>
    ${extra}
  </section>`;
}
const views = {
  home: homeView,
  events: eventsView,
  event: eventView,
  scan: scanView,
  result: resultView,
  square: squareView,
  mine: mineView,
  guard: guardView,
  invite: inviteView,
  landing: landingView,
  pick: pickView,
};
const TABS = [["home", "首页", "home"], ["events", "组局", "group"], ["scan", "", "scan"], ["square", "广场", "square"], ["mine", "我的", "me"]];

function renderTabbar(page) {
  const current = page === "event" ? "events" : page;
  tabbar.innerHTML = TABS.map(([key, label, ic]) => key === "scan"
    ? `<a class="scan-tab jelly" href="#scan" aria-label="照一照"${current === key ? ' aria-current="page"' : ""}>${icon(ic, 26, 2)}</a>`
    : `<a href="#${key}"${current === key ? ' aria-current="page"' : ""}>${icon(ic)}${label}</a>`).join("");
}

let wasSignedIn = false;
let renderToken = 0;
async function render() {
  const token = ++renderToken;
  needsPaint = false;
  if (!state) return;
  let [page, id] = (location.hash.slice(1) || "home").split("/");
  if (page === "landing") {           // 落地页给还没注册的好友看，不需要登录
    stopScan();
    tabbar.hidden = true;
    app.innerHTML = landingView();
    window.scrollTo(0, 0);
    return;
  }
  if (!state.user) {
    wasSignedIn = false;
    tabbar.hidden = true;
    app.innerHTML = authView();
    return;
  }
  if (["following", "notifications", "feedback"].includes(page)) {
    location.replace("/classic" + location.hash);
    return;
  }
  if (!Object.hasOwn(views, page)) page = "home";
  if (guardOn() && page !== "guard") {
    page = "guard";
    history.replaceState(null, "", "#guard");
  }
  stopScan();
  clearInterval(guardTimer);
  const html = await views[page](id && decodeURIComponent(id));
  if (token !== renderToken) return;
  app.innerHTML = html;
  tabbar.hidden = ["event", "scan", "result", "guard", "invite", "pick"].includes(page);
  if (page === "guard") { tickGuard(); guardTimer = setInterval(tickGuard, 1000); }
  renderTabbar(page);
  if (!wasSignedIn) window.jiudaRefreshCity();
  wasSignedIn = true;
  window.scrollTo(0, 0);
}

/* ---------- 弹层 ---------- */
function openSheet(title, html) {
  $("#sheet-title").textContent = title;
  $("#sheet-body").innerHTML = html;
  if (!sheet.open) sheet.showModal();
}
function closeSheet() { if (sheet.open) sheet.close(); }

function showApkDownload() {
  openSheet("下载酒搭 Android 版", `
    <div class="cta">
      <a class="primary jelly" href="/download/jiuda.apk" download="jiuda.apk" data-close>下载 APK</a>
      <button type="button" class="ghost glass" data-close>稍后</button>
    </div>`);
}

const GEO_CITIES = [
  ["成都", 30.57, 104.06], ["青岛", 36.07, 120.38], ["上海", 31.23, 121.47], ["北京", 39.90, 116.40],
  ["广州", 23.13, 113.26], ["深圳", 22.54, 114.06], ["杭州", 30.27, 120.15], ["重庆", 29.56, 106.55],
  ["长沙", 28.23, 112.94], ["武汉", 30.59, 114.30], ["西安", 34.34, 108.94], ["南京", 32.06, 118.80],
  ["苏州", 31.30, 120.58],
];
let nativeCityRequest = null;

window.applyDeviceCity = (name, coords) => {
  const next = name || (coords && nearestSupportedCity(coords.latitude, coords.longitude));
  if (!next || city === next) return;
  saveCity(next);
  needsPaint = true;
  refreshVisibleView();
};

function pickCity(next) {
  window.jiudaManualCity();
  saveCity(next);
  closeSheet();
  render();
  toast("已切换至" + next);
}

function nearestSupportedCity(latitude, longitude) {
  let closest = null, distance = 0.5;
  const longitudeScale = Math.cos(latitude * Math.PI / 180);
  for (const [name, lat, lng] of GEO_CITIES) {
    const delta = Math.hypot(latitude - lat, (longitude - lng) * longitudeScale);
    if (delta < distance) {
      distance = delta;
      closest = name;
    }
  }
  return closest;
}

window.jiudaLocationResult = (name, error, point) => {
  if (!nativeCityRequest) {
    window.jiudaAutoCity(name, point);
    return;
  }
  const complete = nativeCityRequest;
  nativeCityRequest = null;
  complete(name || (point && nearestSupportedCity(point.latitude, point.longitude)), error);
};

function locateCity(button) {
  const status = $("#city-location-status");
  button.disabled = true;
  status.textContent = "正在定位…";
  function finish(name, error) {
    if (!sheet.open || !button.isConnected) return;
    button.disabled = false;
    if (name) pickCity(name);
    else status.textContent = error || "无法定位城市，请手动选择或输入。";
  }
  if (navigator.userAgent.includes("JiudaApp")) {
    if (nativeCityRequest) {
      finish(null, "上次定位尚未结束，请稍后重试。");
      return;
    }
    const timeout = setTimeout(() => {
      nativeCityRequest = null;
      finish(null, "定位超时，请手动选择或输入城市。");
    }, 18000);
    nativeCityRequest = (name, error) => {
      clearTimeout(timeout);
      finish(name, error);
    };
    location.assign("/__jiuda_android_location");
    return;
  }
  if (!navigator.geolocation) {
    finish(null, "当前浏览器不支持定位，请手动选择或输入城市。");
    return;
  }
  navigator.geolocation.getCurrentPosition(({coords}) => {
    const nearest = nearestSupportedCity(coords.latitude, coords.longitude);
    finish(nearest, "当前位置附近没有预设城市，请手动输入。");
  }, error => {
    finish(null, error.code === 1 ? "定位权限未开启，请在浏览器设置中允许定位。" : "暂时无法获取位置，请手动选择或输入城市。");
  }, {timeout: 10000, maximumAge: 60000});
}

function openCityPicker() {
  openSheet("选择城市", `
    <button type="button" class="ghost glass" data-geo-city>使用当前位置</button>
    <p id="city-location-status" class="muted" role="status"></p>
    <div class="chips" style="flex-wrap:wrap;margin:0">${[...new Set([city, ...CITIES])].map(c =>
      `<button type="button" data-city="${esc(c)}" aria-pressed="${c === city}">${esc(c)}</button>`).join("")}</div>
    <form data-form="custom-city">
      <label class="field">其他城市<input name="city" required maxlength="16" placeholder="输入城市名"></label>
      <p class="form-error" role="alert"></p>
      <button type="submit" class="primary jelly">确认切换</button>
    </form>`);
}

function openCreate() {
  const kinds = KINDS.map(k => `<option>${esc(k)}</option>`).join("");
  openSheet("发起组局", `<form data-form="create">
    <label class="field">组局名称<input name="title" maxlength="60" placeholder="比如：精酿小酌夜" required></label>
    <label class="field">城市与集合地点<input name="location" maxlength="70" value="${esc(city)} · " required></label>
    <div class="row2">
      <label class="field">时间<input name="when" maxlength="45" placeholder="今晚 21:00" required></label>
      <label class="field">人数上限<input name="seats" type="number" min="2" max="80" value="6" required></label>
    </div>
    <div class="row2">
      <label class="field">组局形式<select name="kind">${kinds}</select></label>
      <label class="field">加入方式<select name="approval"><option value="open">都可加入</option><option value="review">需我审核</option></select></label>
    </div>
    <label class="field">可见性<select name="visibility"><option value="public">公开组局</option><option value="private">私密组局（凭 6 位数字码）</option></select></label>
    <label class="field">说点什么<textarea name="detail" maxlength="500" placeholder="喝法、预算、氛围……比如：微醺局，喝到刚刚好就停" required></textarea></label>
    <p class="form-error" role="alert"></p>
    <button type="submit" class="primary jelly">发起这个局</button>
  </form>`);
}

async function joinEvent(id) {
  const ev = (state.events || []).find(row => row.id === id) || {};
  const joined = joinedIds().has(id);
  if (!joined && ev.visibility === "private" && !ev.is_host) {
    openSheet("输入数字码", `<form data-form="join-code"><input type="hidden" name="target" value="${esc(id)}">
      <label class="field">私密局 6 位数字码<input name="code" inputmode="numeric" pattern="\\d{6}" maxlength="6" required></label>
      <p class="form-error" role="alert"></p><button type="submit" class="primary jelly">加入</button></form>`);
    return;
  }
  if (!joined && ev.approval === "review" && !ev.is_host) {
    openSheet("申请加入", `<form data-form="join-note"><input type="hidden" name="target" value="${esc(id)}">
      <label class="field">给发起人留句话（可选）<textarea name="note" maxlength="120" placeholder="比如：第一次来，不太能喝，想认识新朋友"></textarea></label>
      <p class="form-error" role="alert"></p><button type="submit" class="primary jelly">提交申请</button></form>`);
    return;
  }
  await submitJoin({ target: id });
}

async function submitJoin(body) {
  const res = await api("/api/action/join", body);
  toast(!res.message || res.message === "已保存。" ? "加入成功，记得准时到～" : res.message);
  await reload();
  closeSheet();
  render();
}

async function shareEvent(id) {
  const ev = (state.events || []).find(row => row.id === id) || {};
  const url = `${location.origin}/static/lite/index.html#event/${encodeURIComponent(id)}`;
  const text = `「${ev.title || "酒搭组局"}」${ev.when ? " · " + ev.when : ""}，一起来吗？`;
  try {
    if (navigator.share) { await navigator.share({ title: "酒搭邀请", text, url }); return; }
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast("邀请链接已复制");
  } catch (error) {
    if (error?.name !== "AbortError") toast("复制失败，可以直接分享当前页面地址");
  }
}

/* ---------- 事件 ---------- */
document.addEventListener("click", async event => {
  const target = event.target.closest("button, a");
  if (!target) return;
  if (target.getAttribute("href") === "#") event.preventDefault();
  try {
    if (target.matches("[data-settings]")) { openSettings(); return; }
    if (target.matches("[data-vip]")) { openVip(); return; }
    if (target.matches("[data-vip-join]")) { await api("/api/action/vip", {}); await reload(); closeSheet(); toast("登记好啦，开通时会通知你"); return; }
    if (target.dataset.drink) { openDrink(target.dataset.drink); return; }
    if (target.matches("[data-pick-again]")) { pickResult = null; $("#pick-result").innerHTML = ""; window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (target.matches("[data-edit-profile]")) { openProfile(); return; }
    if (target.matches("[data-edit-contact]")) { openContact(); return; }
    if (target.matches("[data-share-poster]")) { await sharePoster(); return; }
    if (target.dataset.squareTab) { squareTab = target.dataset.squareTab; render(); return; }
    if (target.dataset.post) { openPost(target.dataset.post); return; }
    if (target.matches("[data-new-post]")) { openNewPost(); return; }
    if (target.matches("[data-search]")) { openSearch(); return; }
    if (target.matches("[data-clear-search]")) { squareQuery = ""; render(); return; }
    if (target.matches("[data-back]")) { if (history.length > 1) history.back(); else location.hash = "home"; return; }
    if (target.dataset.copy) { try { await navigator.clipboard.writeText(target.dataset.copy); toast("链接已复制"); } catch { toast("复制失败，请长按图片保存"); } return; }
    if (target.matches("[data-invite-rules]")) { openInviteRules(); return; }
    if (target.matches("[data-guard-start]")) { await guardStart(); return; }
    if (target.matches("[data-guard-edit]")) { openGuardEdit(); return; }
    if (target.matches("[data-guard-safe]")) { await guardSafe(); return; }
    if (target.matches("[data-close]")) closeSheet();
    else if (target.matches("[data-pick-city]")) openCityPicker();
    else if (target.matches("[data-geo-city]")) locateCity(target);
    else if (target.dataset.city) pickCity(target.dataset.city);
    else if (target.dataset.kind) { kindFilter = target.dataset.kind; render(); }
    else if (target.matches("[data-create]")) openCreate();
    else if (target.matches("[data-scan-start]")) await startScan();
    else if (target.matches("[data-scan-stop]")) { stopScan(); render(); }
    else if (target.dataset.join) await joinEvent(target.dataset.join);
    else if (target.dataset.share) await shareEvent(target.dataset.share);
    else if (target.dataset.authMode) { authMode = target.dataset.authMode; render(); }
    else if (target.matches("[data-send-register-code]")) {
      const form = target.closest("form");
      const email = form?.querySelector('input[name="email"]')?.value?.trim() || "";
      const errEl = $(".form-error", form);
      if (!email) { if (errEl) errEl.textContent = "请先输入邮箱地址。"; return; }
      target.disabled = true;
      try {
        const res = await api("/api/auth/register/send", { email });
        toast(res.message);
        let left = 60;
        const t = setInterval(() => {
          if (!document.body.contains(target) || --left <= 0) {
            clearInterval(t);
            target.disabled = false;
            target.textContent = "发送注册验证码";
          } else {
            target.textContent = `重新发送 (${left}s)`;
          }
        }, 1000);
      } catch (err) {
        if (errEl) errEl.textContent = err.message;
        target.disabled = false;
      }
    }
    else if (target.matches("[data-logout]")) { await api("/api/auth/logout", {}); await reload(); location.hash = ""; render(); }
  } catch (error) {
    toast(error.message);
  }
});

document.addEventListener("submit", async event => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const error = $(".form-error", form);
  const button = $("button[type=submit]", form);
  if (error) error.textContent = "";
  button.disabled = true;
  try {
    if (form.dataset.form === "custom-city") {
      const selected = String(data.city || "").trim().replace(/市$/, "");
      if (!selected) throw new Error("请输入城市名。");
      pickCity(selected);
    } else if (form.dataset.form === "auth") {
      if (authMode === "register" && data.confirm !== data.password) throw new Error("两次输入的密码不一致。");
      const payload = authMode === "register" ? { ...data, city: readCity() } : data;
      await api(authMode === "register" ? "/api/auth/register" : "/api/auth/login", payload);
      await reload();
      render();
    } else if (form.dataset.form === "create") {
      const res = await api("/api/action/event", data);
      await reload();
      closeSheet();
      toast(res.message || "组局已发起");
      const newest = (state.events || []).filter(ev => ev.is_host).at(-1);
      location.hash = newest ? "event/" + encodeURIComponent(newest.id) : "events";
      render();
    } else if (form.dataset.form === "profile" || form.dataset.form === "contact") {
      const res = await api("/api/action/" + form.dataset.form, data);
      await reload();
      closeSheet();
      toast(res.message === "已保存。" ? "保存好啦" : res.message || "保存好啦");
      render();
    } else if (form.dataset.form === "post") {
      const detail = data.detail.trim() + (data.tag ? " #" + data.tag : "");
      await api("/api/action/post", { title: data.title, detail });
      await reload();
      closeSheet();
      squareTab = data.tag || "推荐";
      toast("发布成功");
      render();
    } else if (form.dataset.form === "search") {
      squareQuery = (data.q || "").trim();
      closeSheet();
      render();
    } else if (form.dataset.form === "guard-edit") {
      const prot = activeProtection();
      if (prot && prot.status === "active" && !prot.body.attempts) await api("/api/action/cancel", { target: "now" });
      await api("/api/action/protection", { minutes: Number(data.minutes) });
      await reload();
      closeSheet();
      toast("截止时间改好了");
      render();
    } else if (form.dataset.form === "pick") {
      await runPick(data);
    } else if (form.dataset.form === "join-code") {
      await submitJoin({ target: data.target, code: data.code });
    } else if (form.dataset.form === "join-note") {
      await submitJoin({ target: data.target, note: data.note });
    }
  } catch (err) {
    if (error) error.textContent = err.message; else toast(err.message);
  } finally {
    button.disabled = false;
  }
});

document.addEventListener("input", event => {
  if (event.target.matches("[data-budget]")) { const out = $("#budget-out"); if (out) out.textContent = "¥" + event.target.value; }
});
document.addEventListener("change", event => {
  if (event.target.matches("[data-pick-mode]")) {
    const form = event.target.form;
    const data = Object.fromEntries(new FormData(form));
    pick = { ...pick, ...data, budget: Number(data.budget) || pick.budget, sober: pick.sober && data.kind === "无酒精" };
    pickResult = null;
    app.innerHTML = pickView();
  }
});
sheet.addEventListener("click", event => { if (event.target === sheet) closeSheet(); });
window.addEventListener("hashchange", () => { closeSheet(); render(); });

(async function start() {
  const friendCode = new URLSearchParams(location.search).get("friend");
  if (/^[a-f0-9]{20}$/i.test(friendCode || "")) {
    location.replace("/classic?friend=" + encodeURIComponent(friendCode.toLowerCase()));
    return;
  }
  try {
    await reload();
  } catch (error) {
    state = state || { user: null };
    toast(error.message);
  }
  render();
  if (window.JiudaApkDownload?.shouldPrompt()) showApkDownload();
})();
