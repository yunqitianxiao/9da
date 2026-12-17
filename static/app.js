"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const icons = {
  home:"M3 11 12 3l9 8M5 10v11h14V10M10 21v-6h4v6",
  users:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-4M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM16 3a4 4 0 0 1 0 8",
  plus:"M12 5v14M5 12h14", book:"M12 6c-3-3-7-3-9-2v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-2-1-6-1-9 2Zm0 0v15",
  person:"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  qr:"M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2h-2zM21 15v6h-6",
  spark:"M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5L12 2Z",
  pin:"M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0ZM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  calendar:"M4 6h16v15H4zM4 10h16M8 3v5m8-5v5", camera:"M4 6h4l2-2h4l2 2h4v14H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  chat:"M21 11a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z", shield:"M12 22S5 18 5 12V5l7-3 7 3v7c0 6-7 10-7 10ZM9 12l2 2 4-4",
  layers:"M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (icons[name] || icons.spark) + '"/></svg>';
const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));
const art = name => {
  const mapped = {jiangxiang:"baijiu", whitewine:"redwine", champagne:"spritz", ipa:"whisky", stout:"whisky", gin:"sake", umeshu:"huangjiu", mijiu:"huangjiu", oolong_spark:"spritz"}[name] || name;
  return "/static/" + (["baijiu","huangjiu","sake","whisky","redwine","spritz"].includes(mapped) ? mapped : "whisky") + ".webp";
};
let state, filter = "全部", city = "全部", route = "", toastTimer, media, meditation, researchMeta;
const app = $("#app"), dialog = $("#modal");
const mine = (kind, status = "active") => state.mine.filter(row => row.kind === kind && (!status || row.status === status));
const has = (kind, target) => mine(kind).some(row => row.body.target === target);
const btn = (label, to, cls = "secondary") => '<button class="' + cls + '" data-go="' + esc(to) + '">' + esc(label) + '</button>';
const action = (label, name, target, cls = "btn") => '<button class="' + cls + '" data-action="' + esc(name) + '" data-target="' + esc(target) + '">' + esc(label) + '</button>';
const heading = (title, text, kicker) => '<div class="pagehead">' + (kicker ? '<div class="eyebrow">' + esc(kicker) + '</div>' : "") + '<h1>' + esc(title) + '</h1><p>' + esc(text) + '</p></div>';
const block = (title, text, buttons = "") => '<article class="panel"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (buttons ? '<div class="button-row">' + buttons + '</div>' : "") + '</article>';
const head = (title, link = "") => '<div class="section-head"><h2>' + esc(title) + '</h2>' + link + '</div>';
const activeKinds = ["全部","附近组局","面对面组局","音乐节","会场匹配","散场组局","商家活动"];

function toast(text) {
  $("#toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("#toast").textContent = ""; }, 3500);
}

async function api(path, body, type = "json") {
  const response = await fetch(path, body === undefined ? {} : {
    method:"POST", ...(type === "json" ? {headers:{"Content-Type":"application/json"},body:JSON.stringify(body)} : {body})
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

function eventCard(event) {
  const joined = state.totals[event.id] || 0;
  return '<article class="card"><img class="cover" alt="" src="' + art(event.art) + '"><span class="chip">' + esc(event.kind) + '</span><h3>' + esc(event.title) + '</h3><p>' + esc(event.location) + '</p><p>' + esc(event.when) + ' · ' + joined + '/' + event.seats + ' 人</p><div class="button-row">' + btn("查看组局", "event/" + event.id) + '</div></article>';
}

function home() {
  const quick = [["酒友匹配","match","users"],["面对面组局","face","qr"],["风味图谱","graph","layers"],["手工制酒","mix","spark"],["附近组局","near","pin"],["漂亮饭","food","book"]];
  return '<section class="hero"><div><div class="eyebrow">DEEPDRINK · 成都</div><h1>好酒有来处，<br>好搭不难寻。</h1><p>找同频的人，赴一场好局。喝什么，随你。</p><div class="button-row">' + btn("找酒搭", "match", "btn light") + btn("创建组局", "create") + '</div></div></section>'
    + '<section class="section"><div class="split">'
      + '<article class="panel"><span class="chip">AI 多智能体</span><h3>酒饮推荐-多智能体博弈</h3><p>四位风味、搭餐、预算与地域顾问先独立排序，再在入围饮品中分歧投票决选。</p><div class="button-row">' + btn("开启多智能体博弈", "recommend", "btn") + '</div></article>'
      + '<article class="panel"><span class="chip">清华微面 rPPG + GBDT</span><h3>醉酒视频检测</h3><p>视频通话式 15 秒前摄实时检测，提取 rPPG 脉搏波与面部 RGB 特征判断状态。</p><div class="button-row">' + btn("开始醉酒视频检测", "observe", "btn") + '</div></article>'
    + '</div></section>'
    + '<div class="quick-grid">' + quick.map(([name,to,symbol]) => '<button class="quick" data-go="' + to + '"><span class="quick-icon">' + icon(symbol) + '</span>' + name + '</button>').join("") + '</div>'
    + '<section class="section">' + head("同城有局", btn("全部组局 ↗","events","plain")) + '<div class="grid events">' + state.events.slice(0,3).map(eventCard).join("") + '</div></section>'
    + '<section class="section">' + head("杯中风土",btn("去酒文化百科 ↗","culture","plain")) + '<div class="grid">' + state.drinks.slice(0,3).map(drinkCard).join("") + '</div></section>'
    + '<section class="section panel safety"><span class="quick-icon">' + icon("shield") + '</span><div><h3>喝前喝后，都有照应</h3><p>宿醉保护、会场应急和历史酒量估计。</p></div>' + btn("打开安全工具","safety") + '</section>';
}

function events(kind) {
  const actual = kind || filter;
  const options = activeKinds.map(name => '<button class="tag ' + (name === actual ? "active" : "") + '" data-filter="' + name + '">' + name + '</button>').join("");
  const list = state.events.filter(event => actual === "全部" || event.kind === actual);
  return heading("同城组局","成都示例场次和搭友新建组局。","MEET IN TOWN") +
    '<div class="tabbar">' + options + '</div><div class="grid events">' + list.map(eventCard).join("") + '</div>' +
    (!list.length ? block("暂无组局","你可以发起一场。",btn("创建组局","create","btn")) : "");
}

function eventDetail(id) {
  const event = state.events.find(row => row.id === id);
  if (!event) return block("组局未找到","这个链接对应的组局可能已经下架。",btn("查看其他组局","events"));
  const joined = state.totals[id] || 0;
  const encoded = encodeURIComponent(id);
  return heading(event.title,event.location + " · " + event.when,event.kind) + '<div class="panel"><p>' +
    esc(event.detail) + '</p><p>已报名 ' + joined + '/' + event.seats + ' 人</p><div class="button-row">' +
    action(has("join",id) ? "取消报名" : "报名加入","join",id) + btn("邀请同伴","invite/" + encoded) +
    (event.kind === "音乐节" ? btn("会场匹配","match") + btn("散场组局","after") + btn("会场应急","emergency") : "") +
    '</div></div>';
}

function createEvent(kind = "附近组局") {
  return heading("创建组局","说清时间、集合点和相处偏好。","HOST A TABLE") + '<div class="panel">' +
    form("event",input("组局名称","title",'maxlength="60"')+input("集合地点","location",'maxlength="70"')+
      input("时间","when",'maxlength="45" placeholder="例如 周五 19:30"')+
      select("组局形式","kind",activeKinds.slice(1),kind)+
      input("人数上限","seats",'type="number" min="2" max="80"',"6")+textarea("组局说明","detail"),"发布组局")+'</div>';
}

function personCard(person) {
  return '<article class="card"><div class="person"><span class="avatar">' + esc(person.initial) +
    '</span><div><h3>' + esc(person.name) + '</h3><p>' + esc(person.area) + ' · ' + esc(person.vibe) + ' · ' + esc(person.flavor) +
    '</p></div></div><div class="stats"><span>信誉分 <strong>' + esc(person.score ?? "—") +
    '</strong></span><span>酒品分 <strong>' + esc(person.manners ?? "—") + '</strong></span><span>正向评价 <strong>' +
    person.positive + '</strong></span></div><p>待改善 · ' + esc(person.improve) + '</p><div class="button-row">' +
    action(has("follow",person.id) ? "已关注" : "关注","follow",person.id,"secondary") +
    (/^[a-f\d]{20}$/.test(person.id) ? action("发出搭友邀请","match",person.id)+btn("写评价","review/"+person.id) : '<span class="chip">示例搭友</span>') + '</div></article>';
}

function match() {
  const candidates = state.people.filter(person => city === "全部" || person.area === city);
  const profile = mine("profile")[0]?.body;
  candidates.sort((a,b) => !profile ? 0 : matchScore(b,profile) - matchScore(a,profile));
  const locations = ["全部","玉林","东郊记忆","春熙路"];
  return heading("找酒搭","按商圈、活动偏好和风味寻找搭友。","MEET YOUR PEOPLE") +
    '<div class="tabbar">'+locations.map(name => '<button class="tag ' + (name === city ? "active" : "") + '" data-city="' + name + '">' + name + '</button>').join("") + '</div>' +
    '<div class="grid">' + candidates.map(personCard).join("") + '</div>';
}
function matchScore(person, profile) {
  return 2 * Number(person.area === profile.area) + Number(person.vibe === profile.vibe) + Number(person.flavor === profile.flavor);
}

function drinkCard(drink) {
  return '<article class="card"><img class="cover catalog-img" src="' + art(drink.id) + '" alt="' + esc(drink.name) + '"><span class="chip">' +
    esc(drink.place) + '</span><h3>' + esc(drink.name) + '</h3><p>' + esc(drink.kind + " · " + drink.flavor) +
    '</p><p>' + esc(drink.food) + '</p><div class="button-row">' + btn("读酒故事","drink/" + drink.id) + '</div></article>';
}

function culture(food = false) {
  return heading(food ? "漂亮饭" : "酒文化百科",food ? "从一道菜开始，找到相配的风味。" : "循着风味和地域，认识杯中风土。","TASTE & CULTURE") +
    '<article class="card" style="margin-bottom:16px"><img class="cover" src="/static/atlas-cover.webp" alt="风味知识图谱"><span class="chip">知识图谱</span><h3>风味知识图谱</h3><p>内圈呈献饮品风土，外圈串联工艺、风味、产地与漂亮饭搭餐关系，支持按节点筛选与亲缘探索。</p><div class="button-row">' + btn("打开风味知识图谱","graph","btn") + '</div></article>' +
    '<div class="button-row">' + btn("酒饮推荐-多智能体博弈","recommend") + btn("醉酒视频检测","observe") +
    btn(food ? "酒文化百科" : "漂亮饭 · 酒食搭配",food ? "culture" : "food") + '</div><section class="section grid">' +
    state.drinks.map(drinkCard).join("") + '</section>';
}

function drinkDetail(id) {
  const drink = state.drinks.find(row => row.id === id);
  if (!drink) return culture();
  return heading(drink.name,drink.place+" · "+drink.kind,"杯中风土") + '<div class="split"><article class="card"><img class="cover catalog-img" alt="" src="'+art(id)+'"><p>'+esc(drink.story)+'</p></article>' + block("漂亮饭搭配",drink.food,btn("看知识图谱","graph/"+id)) + '</div>';
}

function recommend() {
  return heading("酒饮推荐-多智能体博弈","四位顾问从风味、搭餐、预算和地域独立排序，并在入围饮品中分歧投票决选。","MULTI-AGENT GAME") +
    '<div class="panel">' + form("recommend",select("推荐方式","mode",["多智能体 · 分歧与投票","单智能体 · 偏好排序"])+select("喜欢的风味","flavor",["果香","醇厚","清爽"])+
      select("饮用偏好","kind",["无酒精","都可以","发酵","蒸馏"])+input("每份预算（元）","budget",'type="number" min="1" max="3000"',60)+
      select("场景","context",["配晚餐","聊天","风味探索"]),"开始博弈推荐")+'</div>';
}

function recResult(result) {
  if (!result.ranking.length) return "目录里暂时没有符合这组预算和饮用偏好的选项。";
  const lookup = id => state.drinks.find(drink => drink.id === id);
  return '<p>'+esc(result.reason)+'</p><ol class="rec-ranking">'+result.ranking.map(({id,score,votes})=>{
    const drink = lookup(id);
    const metric = result.agents.length ? "初选 "+score+" 分"+(votes === null ? "" : " · 决选 "+votes+" 票") : "偏好匹配 "+score+" / 100";
    return '<li><strong>'+esc(drink.name)+'</strong><p>参考 ¥'+drink.price+' · '+esc(metric)+'</p><p>搭配 '+esc(drink.food)+'</p>'+btn("查看酒饮","drink/"+id)+'</li>';
  }).join("")+'</ol>'+result.agents.map(agent=>
    '<details class="rec-agent"><summary>'+esc(agent.name+" · "+lookup(agent.first).name)+'</summary><p>'+esc(agent.reason)+
    '</p><p>决选 '+esc(agent.runoff.map(id => lookup(id).name).join(" / "))+' '+esc(agent.runoff_reason)+'</p></details>').join("");
}

function mix() {
  return heading("手工制酒","选择手边材料，生成一杯无酒精特调。","MIXING STUDIO") + '<div class="panel">' +
    form("mix",select("主味","fruit",["柚子","莱姆","青梅","莓果"])+select("基底","base",["苏打水","冷泡乌龙","气泡茶"])+
      select("口味","taste",["偏酸","清爽","偏甜"]),"生成调饮配方")+'</div>';
}

function mapPage() {
  return heading("酒水地图","成都三个商圈的示意点位，导航按钮打开地图搜索。","CHENGDU") +
    '<div class="map">' + state.venues.map((v,i)=>'<button class="tag" data-venue="'+i+'" style="left:'+([28,70,51][i])+'%;top:'+([64,24,45][i])+'%">'+esc(v.area)+'</button>').join("") +
    '</div><p class="muted map-note">示意点位 · 场次和商家示例请以实际营业信息为准。</p><div class="grid">' +
    state.venues.map(venueCard).join("")+'</div>';
}

function venueCard(venue) {
  return '<article class="card"><h3>'+esc(venue.name)+'</h3><p>'+esc(venue.venue)+' · '+esc(venue.style)+'</p><a class="secondary" href="https://uri.amap.com/search?keyword='+encodeURIComponent("成都 "+venue.venue)+'" target="_blank" rel="noopener noreferrer">打开地图 ↗</a></article>';
}

function community(sober = false) {
  const items = sober ? state.sober : state.posts;
  return heading(sober ? "戒酒打卡社区" : "广场", sober ? "记录一件今天做得好的事，也可以向同伴求助。" : "分享漂亮饭、地方酒文化和组局故事。", sober ? "ONE DAY AT A TIME" : "THE COMMONS") +
    (sober ? '<div class="panel"><h3>已打卡 '+mine("sober").length+' 天</h3><div class="button-row">'+action("今日打卡","sober","today")+
      btn("冥想引导","meditate")+btn("优势发现","strength")+btn("互助连接","support")+'</div></div>' : '') +
    '<div class="panel"><h3>'+(sober?"发布互助留言":"发一条动态")+'</h3>'+
    form(sober?"support":"post",input("标题","title",'maxlength="60"')+textarea("内容","detail"),"发布")+'</div>'+
    '<section class="section stack">'+(items.length?items.map(row=>block(row.title,row.body.detail)).join(""):block("还没有公开留言","第一条由你来写。"))+'</section>';
}

function privatePage() {
  const profile = mine("profile")[0];
  const stats = state.self_stats;
  const fields = input("昵称","title",'maxlength="22"',profile?.title || "")+
    select("常去商圈","area",["玉林","东郊记忆","春熙路"],profile?.body.area)+
    select("组局偏好","vibe",["聊天","音乐","品鉴"],profile?.body.vibe)+
    select("喜欢的风味","flavor",["清爽","果香","醇厚"],profile?.body.flavor);
  return heading("我的酒搭","管理搭友资料、活动和安全设置。","MY DEEPDRINK") +
    '<div class="split"><div class="panel"><h3>搭友资料</h3><div class="stats"><span>信誉分 '+esc(stats.score??'—')+'</span><span>酒品分 '+esc(stats.manners??'—')+'</span><span>正向评价 '+stats.positive+'</span><span>待改善 · '+esc(stats.improve)+'</span></div>'+
    form("profile",fields,"发布搭友资料")+'</div><div class="stack">'+
    block("邀请与报名","关注 "+mine("follow").length+" 人 · 已报名 "+mine("join").length+" 场",btn("邀请好友","invite")+btn("查看关注","following"))+
    block("会员与钱包","月度会员 ¥28 / 月",btn("会员中心","vip")+btn("充值中心","recharge")+btn("领券","coupons"))+
    block("安全与记录","紧急联系人可以随时更新。",btn("酒蒙子模式","protection")+btn("饮酒打卡","checkin")+btn("戒酒打卡社区","sober"))+
    block("搭友邀约",state.incoming.length ? state.incoming.map(row=>row.body.sender).join("、")+" 向你发送了搭友邀约。" : "暂无收到的邀约。")+
    '</div></div>';
}

function safety() {
  return heading("安全工具","从会场联络到回家确认，重要入口集中在这里。","LOOK OUT FOR EACH OTHER") +
    '<div class="split">'+ block("醉酒视频检测",state.pulse?"清华微面 rPPG + RGB + GBDT 15 秒视频检测":"完整脉搏链路尚未启用",btn("开始醉酒视频检测","observe","btn")) +
    block("宿醉保护","设好截止时间；到期未取消时，由已配置的联系服务处理通知。",btn("酒蒙子模式","protection")) +
    block("会场应急","查看紧急联系人和会场协助方式。",btn("打开应急卡","emergency")) +
    block("酒搭护卫队","记录不当劝酒、秩序问题或申请加入志愿维护。",btn("提交记录","guard")) +
    block("历史酒量记录","录入过往原酒量或历史摄入量；查看基于个人记录的拟合。",btn("酒量记录与估计","estimate"))+'</div>';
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
  if (!state.pulse) return heading("镜头状态观察","脉搏信号和面部画面共同参与研究分类。","CAMERA RESEARCH")+
    block("此入口暂未启用完整分类","启用脉搏分析后才能提交视频。");
  setTimeout(ensureResearchMeta, 0);
  return heading("醉酒视频检测","开启前摄进行 15 秒实时采集，自动提取清华微面 rPPG 与面部特征并给出结果。","LIVE VIDEO CHECK") +
    '<div class="panel">' +
      '<div class="call-stage">' +
        '<div class="call-hud"><span id="call-status" class="call-pill">待接通</span><span id="call-timer" class="call-pill">15s</span></div>' +
        '<div class="call-guide" aria-hidden="true"></div>' +
        '<video id="preview" autoplay playsinline muted hidden></video>' +
        '<div id="call-placeholder" class="call-placeholder">点击下方「开始 15 秒视频检测」<br>正对前置摄像头保持光线均匀</div>' +
      '</div>' +
      '<div class="call-controls">' +
        '<label class="field check"><input id="call-consent" type="checkbox" checked>我自愿开启摄像头采集本人 15 秒画面用于本次 rPPG 分析（处理后自动删除）</label>' +
        '<button class="btn" data-record>开始 15 秒视频检测</button>' +
        '<div id="camera-note" class="status-text"></div>' +
        '<div id="call-result" class="result" role="status"></div>' +
      '</div>' +
    '</div>' +
    '<details class="panel"><summary>或上传已有视频文件（最大 256 MB）</summary>' +
      '<form data-form="observe" style="margin-top:12px"><label class="field">选择视频<input id="clip" name="video" type="file" accept="video/*" capture="user"></label>'+
      '<label class="field check"><input type="checkbox" name="consent" value="1" required>我自愿提交本人视频供本次分析</label>'+
      '<button class="secondary" type="submit">分析所选视频</button><div class="result" role="status"></div></form>' +
    '</details>' +
    '<div id="observe-meta" class="stack">' + observeOverviewHtml(researchMeta) + "</div>";
}

function protection() {
  const contact = mine("contact")[0]?.body;
  const records = mine("protection",null);
  const record = records[0];
  const status = {active:record?.body.attempts ? "等待重试" : record?.body.deadline*1000 <= Date.now() ? "已到期，等待提交" : "计时中",sending:"联系服务处理中",submitted:"已提交联系服务",failed:"联系失败",cancelled:"已取消"};
  return heading("酒蒙子模式","设置紧急联系人和回家确认时间。","HANGOVER PROTECTION") + '<div class="split"><div class="panel"><h3>紧急联系人</h3>'+
    form("contact",input("联系人姓名","name",'maxlength="40"',contact?.name)+input("电话号码","phone",'type="tel" maxlength="25"',contact?.phone),"保存联系人")+
    '</div><div class="panel"><h3>宿醉保护</h3>'+(record?'<p>'+esc(status[record.status])+' · '+esc(new Date(record.body.deadline*1000).toLocaleString("zh-CN"))+'</p>':'')+
    (state.delivery ? (record?.status==="active" || record?.status==="sending" ?
      (record.status==="active" && record.body.attempts===0 && record.body.deadline*1000>Date.now() ?
        action("确认平安，取消保护","cancel","now") : "") :
      form("protection",input("多久后需要确认（分钟）","minutes",'type="number" min="1" max="720"',60),"开启保护")) :
      '<p>自动通知服务尚未配置。需要联系时可打开应急卡，直接拨打联系人电话。</p>'+btn("打开应急卡","emergency"))+'</div></div>';
}

function emergency() {
  const contact = mine("contact")[0]?.body;
  return heading("会场应急","先联系现场医务或安保，清楚说明所在位置。","VENUE HELP")+
    '<div class="panel"><h3>紧急医疗协助</h3><p>若有人叫不醒、呼吸异常或抽搐，在中国大陆请立即拨打 120。</p><div class="button-row"><a href="tel:120" class="btn">拨打 120</a>'+
    (contact?'<a class="secondary" href="tel:'+esc(contact.phone)+'">联系 '+esc(contact.name)+'</a>':btn("设置紧急联系人","protection"))+
    '</div><p><a href="https://www.niaaa.nih.gov/publications/brochures-and-fact-sheets/understanding-dangers-of-alcohol-overdose" target="_blank" rel="noopener noreferrer">酒精中毒征象参考 ↗</a></p></div>'+
    block("酒搭护卫队","可登记会场秩序问题。紧急情况请联系现场人员。",btn("提交记录","guard"));
}

function checkin() {
  const count=mine("drink").length;
  return heading("饮酒打卡","如实记录已发生的饮用，用于回顾历史。","DRINK JOURNAL")+
    '<div class="panel"><p>已记录 '+count+' 次。填写的是纯酒精克数，可通过饮品体积 × 酒精度 × 0.789 换算。</p>'+
    form("drink",input("当次纯酒精（克）","grams",'type="number" min="0" max="300" step="0.1"')+
    input("当次持续时间（分钟）","duration",'type="number" min="10" max="720"')+
    select("是否同餐（1 是，0 否）","meal",["1","0"]),"保存记录")+'</div>'+
    '<section class="section stack">'+mine("drink").slice(0,7).map(row=>block(row.body.day,row.body.grams+" 克 · "+row.body.duration+" 分钟")).join("")+'</section>';
}

function estimate() {
  return heading("历史酒量估计","仅拟合你以往记录的摄入量。结果不能当作安全饮用量或目标。","HISTORY MODEL") +
    '<div class="split"><div class="panel"><h3>手动记录</h3>'+form("amount",input("历史纯酒精量（克）","grams",'type="number" min="0" max="300" step="0.1"',mine("amount")[0]?.body.grams),"保存历史量")+
    '</div><div class="panel"><h3>XGBoost 历史拟合</h3><p>完整饮酒记录 '+mine("drink").length+' / 12 条。拟合使用历史时长和是否同餐。</p>'+
    form("estimate",input("要对照的时长（分钟）","duration",'type="number" min="10" max="720"',60)+select("是否同餐（1 是，0 否）","meal",["1","0"]),"拟合历史")+
    btn("添加完整记录","checkin")+'</div></div>';
}

function merchant() {
  return heading("商家与活动","浏览已入驻商户与餐酒活动，或提交你的商户资料。","VENUE PARTNERS")+
    '<div class="button-row">'+btn("商家活动","business","btn")+btn("商户入驻","merchant")+'</div><section class="section grid">'+
    [...state.venues,...state.merchants].map(venueCard).join("")+'</section>';
}

function invite(id) {
  const link = id ? state.share+"/#event/"+encodeURIComponent(id) : state.share+"/?invite="+state.invite;
  return heading("扫码上酒搭","手机扫码可打开消息里的同一入口。","INVITE A FRIEND")+
    '<div class="panel"><img class="qr" src="/qr.png?invite='+encodeURIComponent(id?"event-"+id:state.invite)+'" alt="酒搭二维码">'+
    '<p class="mono">'+esc(link)+'</p><div class="button-row"><button class="btn" data-copy="'+esc(link)+'">复制链接</button></div>'+
    (state.share.includes("127.0.0.1")||state.share.includes("localhost")?'<p>当前是本机链接。手机扫码需要局域网地址或已部署的 HTTPS 入口。</p>':'')+'</div>';
}

const views = {
 home,events:()=>events(),near:()=>events("附近组局"),after:()=>events("散场组局"),business:()=>events("商家活动"),match,
 face:()=>heading("面对面组局","在同一地点创建聚会，给身边搭友扫码。","FACE TO FACE")+
   '<div class="panel">'+btn("创建面对面组局","create/face","btn")+' '+btn("显示酒搭二维码","invite")+'</div>'+events("面对面组局"),
 create:()=>createEvent(),event:eventDetail,mix,map:mapPage,culture,food:()=>culture(true),drink:drinkDetail,graph,recommend,
 review:id=>{
   const person=state.people.find(row=>row.id===id);
   if(!person)return match();
   return heading("评价 "+person.name,"请描述实际见面时的体验，审核后才会计入公开分数。","COMMUNITY FEEDBACK")+
     '<div class="panel">'+form("review",'<input type="hidden" name="target" value="'+esc(id)+'">'+
     select("信誉（1–5）","reliability",["5","4","3","2","1"])+select("酒品（1–5）","manners",["5","4","3","2","1"])+
     textarea("具体评价","detail",180),"提交审核")+'</div>';
 },
 square:()=>community(),sober:()=>community(true),support:()=>community(true),mine:privatePage,safety,observe,protection,emergency,estimate,checkin,
 shops:merchant,invite,
 following:()=>heading("已关注搭友","你关注的搭友会出现在这里。","FOLLOWING")+'<div class="grid">'+
   state.people.filter(person=>has("follow",person.id)).map(personCard).join("")+'</div>'+
   (!mine("follow").length?block("还没关注搭友","可以从搭友页开始。",btn("找酒搭","match")):""),
 merchant:()=>heading("商户入驻","审核后商家将出现在商家目录。","PARTNER APPLICATION")+
   '<div class="panel">'+form("merchant",input("商户名称","title",'maxlength="60"')+input("地址","venue",'maxlength="100"')+
   input("联系信息","contact",'maxlength="80"')+textarea("商家介绍","detail",400),"提交审核")+'</div>'+
   '<section class="section stack">'+mine("merchant",null).map(row=>block(row.title,({pending:"审核中",approved:"已通过",rejected:"未通过"}[row.status]))).join("")+'</section>',
 guard:()=>heading("酒搭护卫队","记录现场秩序问题，或申请志愿协助。","COMMUNITY CARE")+
   '<div class="panel">'+form("guard",input("事件或申请标题","title",'maxlength="60"')+textarea("情况说明","detail"),"提交管理端")+'</div>',
 strength:()=>heading("优势发现","想一件你最近处理得不错的小事。","POSITIVE PSYCHOLOGY")+
   '<div class="panel">'+form("strength",input("我用到的一个优势","title",'maxlength="60"')+textarea("当时我做了什么？下次如何用上它？","detail"),"保存到私人记录")+'</div>'+
   '<section class="section stack">'+mine("strength").map(row=>block(row.title,row.body.detail)).join("")+'</section>',
 meditate:()=>heading("一分钟冥想","找个舒服的位置，把注意力放回呼吸。","MINDFUL MINUTE")+
   '<div class="panel"><h3 id="meditation-text">准备好后，开始 60 秒练习。</h3><div class="button-row"><button class="btn" data-meditate>开始练习</button></div></div>',
 vip:()=>heading("会员中心","月度会员 · ¥28 / 月","DEEPDRINK MEMBERSHIP")+
   block("酒搭月度会员","当前可体验登记流程。付款和会员权益尚未开通。",action("登记会员意向","vip","month"))+
   (mine("vip",null).length?block("已登记","当前没有扣款或会员开通记录。"):""),
 recharge:()=>heading("充值中心","当前为演示环境，不会收款。","WALLET")+
   '<div class="panel">'+form("recharge",input("充值金额（元）","yuan",'type="number" min="1" max="1000"',28),"登记演示订单")+'</div>'+
   '<section class="section stack">'+mine("recharge",null).map(row=>block("¥"+row.body.yuan,"演示订单 · 未支付")).join("")+'</section>',
 coupons:()=>heading("领券","领取演示券并查看状态。","BENEFITS")+
   block("漂亮饭搭配券","示例券仅用于体验领券流程。",action(has("coupon","food")?"已领取":"领取示例券","coupon","food")),
 feedback:()=>heading("组局反馈","给管理端留下正向反馈或待改善建议。","COMMUNITY FEEDBACK")+
   '<div class="panel">'+form("feedback",input("反馈对象或标题","title",'maxlength="60"')+textarea("正向评价或可改善之处","detail"),"提交反馈")+'</div>',
};

function render() {
  if (!state) return;
  const previous = route;
  let [page, id] = (location.hash.slice(1) || "home").split("/");
  if (!views[page]) page = "home";
  route = page;
  if (previous !== page) {
    window.scrollTo(0,0);
    clearInterval(meditation);
  }
  if (media) { media.getTracks().forEach(track=>track.stop()); media=null; }
  document.body.classList.toggle("atlas-view", page === "graph");
  app.innerHTML = page==="create" ? createEvent(id==="face"?"面对面组局":"附近组局") : views[page](id);
  const parent = {near:"events",after:"events",business:"events",face:"events",event:"events",graph:"culture",food:"culture",drink:"culture",recommend:"culture",mix:"culture",square:"mine"};
  const active = parent[page] || page;
  const links=[["home","首页","home"],["events","组局","users"],["create","创建","plus"],["culture","酒文化","book"],["mine","我的","person"]];
  $("#dock").innerHTML=links.map(([to,label,name])=>'<button class="navbtn '+(active===to?"active ":"")+(to==="create"?"create":"")+'" data-go="'+to+'"'+(active===to?' aria-current="page"':"")+'>'+icon(name)+label+'</button>').join("");
  if (page==="home") app.insertAdjacentHTML("beforeend",'<section class="section glass panel"><div class="button-row">'+
    [["广场","square"],["酒水地图","map"],["戒酒打卡社区","sober"],["商家","shops"],["酒搭护卫队","guard"],["组局反馈","feedback"],["电脑管理端","/admin"]].map(([label,to])=>btn(label,to)).join("")+'</div></section>');
}

function showDialog(title, body) {
  $("#dialog-title").textContent = title;
  $("#dialog-body").innerHTML = body;
  if (!dialog.open) dialog.showModal();
}

function ripple(button,event) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !button) return;
  const pos=button.getBoundingClientRect(), wave=document.createElement("span"), container=document.createElement("span");
  container.className="ripple-surface";
  Object.assign(container.style,{left:pos.left+"px",top:pos.top+"px",width:pos.width+"px",
    height:pos.height+"px",borderRadius:getComputedStyle(button).borderRadius});
  wave.className="ripple";
  wave.style.left=(event.detail?event.clientX-pos.left:pos.width/2)+"px";
  wave.style.top=(event.detail?event.clientY-pos.top:pos.height/2)+"px";
  container.append(wave);
  (button.closest("dialog") || document.body).append(container);
  setTimeout(()=>container.remove(),660);
}

async function record(button) {
  const note=$("#camera-note"), preview=$("#preview"), statusEl=$("#call-status"), timerEl=$("#call-timer"), placeholder=$("#call-placeholder"), callResult=$("#call-result");
  if (!$("#call-consent")?.checked) {
    note.textContent="请先勾选同意开启摄像头采集。";
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    note.textContent="当前环境不支持内嵌视频流，正在调用系统相机或视频选择器…";
    $("#clip")?.click();
    return;
  }
  button.disabled=true;
  if (callResult) callResult.innerHTML="";
  let stream, recorder, interval;
  try {
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"user",width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}}});
    if (!button.isConnected) return;
    media=stream;
    preview.srcObject=stream;
    preview.hidden=false;
    if (placeholder) placeholder.hidden=true;
    const preferred=["video/webm;codecs=vp8","video/webm","video/mp4"].find(format=>MediaRecorder.isTypeSupported(format));
    recorder=new MediaRecorder(stream,preferred?{mimeType:preferred}:{});
    const chunks=[];
    recorder.ondataavailable=event=>{if(event.data.size) chunks.push(event.data);};
    const completed=new Promise((resolve,reject)=>{
      recorder.onstop=resolve;
      recorder.onerror=reject;
    });
    recorder.start(250);
    let remaining=15;
    if (statusEl) { statusEl.textContent="视频检测中"; statusEl.classList.add("live"); }
    if (timerEl) timerEl.textContent=remaining+"s";
    note.textContent="请正对镜头保持稳定，正在采集 15 秒画面…";
    interval=setInterval(()=>{
      remaining--;
      if (timerEl) timerEl.textContent=Math.max(0, remaining)+"s";
      if (remaining<=0 && recorder.state==="recording") recorder.stop();
    },1000);
    await completed;
    if (!button.isConnected) return;
    stream.getTracks().forEach(track=>track.stop());
    if (media===stream) media=null;
    preview.srcObject=null;
    preview.hidden=true;
    if (placeholder) { placeholder.hidden=false; placeholder.innerHTML="采集完成，正在提取清华微面 rPPG 与 RGB 特征…"; }
    if (statusEl) { statusEl.textContent="分析中…"; statusEl.classList.remove("live"); }
    note.textContent="正在上传并运行 FacePhys rPPG + GBDT 分类…";

    const format=recorder.mimeType || "video/webm";
    const file=new File(chunks,"observation."+(format.includes("mp4")?"mp4":"webm"),{type:format});
    const formData=new FormData();
    formData.append("video", file);
    formData.append("consent", "1");
    const answer=await api("/api/research", formData, "file");
    if (statusEl) statusEl.textContent="检测完成";
    if (placeholder) placeholder.innerHTML="检测完成，可再次点击下方按钮重新检测";
    note.textContent="";
    if (callResult) callResult.innerHTML=formatObserveCard("15 秒视频检测结果", answer)+(answer.fusion?formatObserveCard("匹配多模态融合模型", answer.fusion):"");
  } catch(error) {
    if (statusEl) { statusEl.textContent="未完成"; statusEl.classList.remove("live"); }
    if (placeholder) placeholder.hidden=false;
    note.textContent=error?.message || "无法开启前置摄像头，请确认已授予相机权限并连接 HTTPS 服务。";
  } finally {
    clearInterval(interval);
    stream?.getTracks().forEach(track=>track.stop());
    if (media===stream) media=null;
    preview.srcObject=null;
    preview.hidden=true;
    button.disabled=false;
  }
}

document.addEventListener("click",async event=>{
  const button=event.target.closest("button");
  if (!button) return;
  const d=button.dataset;
  ripple(button,event);
  if (d.go) {
    if (d.go.startsWith("/")) { location.href=d.go; return; }
    go(d.go);
  } else if (d.filter) { filter=d.filter; go("events"); }
  else if (d.city) { city=d.city; render(); }
  else if (d.atlasNode || d.atlasFilter) {
    if (d.atlasNode) atlasSelection = d.atlasNode;
    if (d.atlasFilter) atlasFilter = d.atlasFilter;
    app.innerHTML = graph();
    const attribute = d.atlasNode ? "atlasNode" : "atlasFilter";
    [...app.querySelectorAll("button")].find(node => node.dataset[attribute] === d[attribute])?.focus({preventScroll:true});
  }
  else if (d.venue) {const place=state.venues[Number(d.venue)];showDialog(place.name,venueCard(place));}
  else if (d.copy) {
    try {await navigator.clipboard.writeText(d.copy);toast("已复制链接。");}
    catch {showDialog("复制邀请链接",'<p class="mono">'+esc(d.copy)+'</p>');}
  } else if ("record" in d) {await record(button);}
  else if ("meditate" in d) {
    clearInterval(meditation);
    const line=$("#meditation-text");
    let remaining=60;
    const tick=()=>{line.textContent=remaining>0 ? (remaining%8>4?"自然吸气":"缓缓呼气")+" · "+remaining+" 秒" : "练习完成，慢慢把注意力带回周围。";if(remaining--<=0)clearInterval(meditation);};
    tick();
    meditation=setInterval(tick,1000);
  } else if (d.action) {
    button.disabled=true;
    try {
      const result=await api("/api/action/"+d.action,{target:d.target});
      await reload();render();toast(result.message);
    } catch(error) {toast(error.message);}
    finally {button.disabled=false;}
  }
});

document.addEventListener("submit",async event=>{
  const source=event.target;
  if (!(source instanceof HTMLFormElement) || !source.dataset.form) return;
  event.preventDefault();
  const kind=source.dataset.form, button=$("button[type=submit]",source), result=$(".result",source);
  const fields=new FormData(source);
  const data=Object.fromEntries(fields);
  result.textContent="";
  button.disabled=true;
  try {
    if (kind==="recommend") result.innerHTML=recResult(await api("/api/recommend",data));
    else if (kind==="mix") {
      const sweet=data.taste==="偏甜"?"加入少量糖浆":data.taste==="偏酸"?"挤入少量莱姆汁":"保留果汁原味";
      result.innerHTML="<strong>"+esc(data.fruit+data.base)+"特调</strong><p>杯中加冰和 30 ml "+esc(data.fruit)+"果汁，倒入 120 ml "+esc(data.base)+"，"+sweet+"，轻轻搅拌。</p>";
    } else if (kind==="estimate") {
      const estimate=await api("/api/history-estimate",data);
      result.textContent="相似时长和同餐条件下，模型拟合的历史摄入约 "+estimate.grams+" 克（基于 "+estimate.samples+" 条记录）。";
    } else if (kind==="observe") {
      if (!data.video?.size) throw new Error("请先选择或拍摄视频。");
      result.textContent="正在提取清华微面 rPPG 与 RGB 特征并运行 GBDT…";
      const answer=await api("/api/research",fields,"file");
      result.innerHTML=formatObserveCard("视频检测结果",answer)+(answer.fusion?formatObserveCard("匹配多模态融合模型",answer.fusion):"");
    } else if (kind==="observe-source") {
      result.textContent="正在运行多模态融合 GBDT 与原视频 rPPG 分析…";
      const answer=await api("/api/research/source",data);
      result.innerHTML=(answer.fusion?formatObserveCard("Fusion GBDT 多模态结果",answer.fusion):"")+(answer.camera?formatObserveCard("Camera GBDT 原视频结果",answer.camera):"");
    } else {
      const saved=await api("/api/action/"+kind,data);
      await reload();
      if (kind==="event") go("event/"+saved.item.id);
      else render();
      toast(saved.message);
    }
  } catch(error) {result.textContent=error.message;}
  finally {button.disabled=false;}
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
window.addEventListener("hashchange",render);
document.querySelectorAll("[data-icon]").forEach(button=>{button.innerHTML=icon(button.dataset.icon);});
const invitation=new URLSearchParams(location.search).get("invite");
if (!location.hash && invitation?.startsWith("event-") && /^event-[A-Za-z0-9]+$/.test(invitation)) {
  location.hash="event/"+invitation.slice(6);
}
reload().then(render).catch(error=>{app.innerHTML=block("暂时无法打开酒搭",error.message);});
