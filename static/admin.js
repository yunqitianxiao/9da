"use strict";
const body=document.querySelector("#admin-body"), links=document.querySelector("#admin-links"), signout=document.querySelector("#signout");
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const categories={"":"运营总览",users:"用户管理",event:"组局活动",merchant:"商户入驻",post:"广场内容",support:"互助社区",guard:"护卫队",feedback:"产品反馈",review:"搭友评价",tasting:"品鉴评论",join:"报名记录",vip:"会员意向",recharge:"充值演示"};
const statuses={active:"公开",pending:"待审核",approved:"已通过",rejected:"未通过",resolved:"已处理",hidden:"已隐藏",cancelled:"已取消",demo:"演示登记"};
let data, chosen="";
async function api(path, payload) {
  const response=await fetch(path,payload===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const json=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(json.error || (response.status===401?"请输入管理密钥。":"操作未完成。"));
  return json;
}
function step(record) {
  const options={merchant:[["approved","通过"],["rejected","拒绝"]],guard:[["resolved","已处理"],["rejected","驳回"]],
    feedback:[["resolved","已处理"],["rejected","驳回"]],review:[["approved","通过"],["rejected","拒绝"]],
    tasting:[["active","恢复"],["hidden","隐藏"]],event:[["active","恢复"],["hidden","隐藏"]],post:[["active","恢复"],["hidden","隐藏"]],support:[["active","恢复"],["hidden","隐藏"]]};
  return (options[record.kind]||[]).filter(([id])=>id!==record.status).map(([id,label])=>'<button class="tag" data-id="'+esc(record.id)+'" data-kind="'+esc(record.kind)+'" data-status="'+id+'">'+label+'</button>').join(" ");
}
function render() {
  document.body.classList.remove("signed-out");
  links.innerHTML=Object.entries(categories).map(([key,label])=>'<button data-tab="'+key+'" class="'+(key===chosen?"active":"")+'">'+label+'</button>').join("");
  const records=data.items.filter(record=>!chosen || chosen===record.kind);
  const details=record=>[record.body.category,record.body.username&&"@"+record.body.username,record.body.location,record.body.when,record.body.venue,record.body.contact,record.body.name,record.body.detail,record.body.reply&&"回复："+record.body.reply,record.body.yuan&&"¥"+record.body.yuan].filter(Boolean).map(esc).join(" · ");
  const seeds=chosen==="event"?data.seeded.map(record=>'<tr><td>'+esc(record.title)+'</td><td>示例组局</td><td>示例</td><td>'+esc(record.location)+'</td><td>—</td></tr>').join(""):"";
  const users=data.users||[];
  const fmtTime=ts=>ts?new Date(ts*1000).toLocaleString("zh-CN",{hour12:false}):"—";
  const userTable='<div class="admin-table"><table><thead><tr><th>账号</th><th>名片昵称</th><th>状态</th><th>数据</th><th>注册时间</th><th>操作</th></tr></thead><tbody>'+
    users.map(u=>'<tr><td>'+esc(u.username)+'</td><td>'+esc(u.profile_title||"—")+'</td><td><span class="chip" data-state="'+(u.disabled?"rejected":"approved")+'">'+(u.disabled?"已停用":"正常")+'</span></td><td>'+u.item_count+' 条</td><td>'+esc(fmtTime(u.created))+'</td><td>'+
      '<button class="tag" data-user-id="'+esc(u.id)+'" data-user-action="'+(u.disabled?"enable":"disable")+'">'+(u.disabled?"启用":"停用")+'</button> '+
      '<button class="tag" data-user-id="'+esc(u.id)+'" data-user-action="reset_password">重置密码</button> '+
      '<button class="tag" data-user-id="'+esc(u.id)+'" data-user-action="delete">删除</button></td></tr>').join("")+
    '</tbody></table></div>'+(!users.length?'<p>暂无注册用户。</p>':'');
  const itemTable='<div class="admin-table"><table><thead><tr><th>标题</th><th>类型</th><th>状态</th><th>详情</th><th>操作</th></tr></thead><tbody>'+
    records.map(record=>'<tr><td>'+esc(record.title)+'</td><td>'+esc(categories[record.kind]||record.kind)+'</td><td><span class="chip" data-state="'+esc(record.status)+'">'+esc(statuses[record.status]||record.status)+'</span></td><td>'+details(record)+'</td><td>'+step(record)+'</td></tr>').join("")+seeds+
    '</tbody></table></div>'+(!records.length&&!seeds?'<p>暂无记录。</p>':'');
  body.innerHTML='<div class="admin-summary">'+["users","event","merchant","join","guard"].map(kind=>'<div class="panel"><small>'+categories[kind]+'</small><strong>'+(data.counts[kind]||0)+'</strong></div>').join("")+
    '</div><section class="panel"><div class="section-head"><h2>'+categories[chosen]+'</h2><button class="secondary" data-refresh>刷新</button></div>'+
    (chosen==="users"?userTable:itemTable)+'<p id="admin-error" role="status"></p></section>';
}
function login(message) {
  document.body.classList.add("signed-out");
  signout.hidden=true; links.innerHTML="";
  body.innerHTML='<div class="panel admin-login"><div class="eyebrow">DEEPDRINK ADMIN</div><h1>酒搭管理端</h1><form id="login"><label class="field">管理密钥<input name="token" type="password" autocomplete="current-password" required></label><button class="btn">管理员登录</button><p role="status">'+esc(message)+'</p></form></div>';
}
async function refresh() {data=await api("/api/admin");signout.hidden=false;render();}
document.addEventListener("submit",async event=>{
  if(event.target.id!=="login")return;
  event.preventDefault();
  try {await api("/api/admin/login",Object.fromEntries(new FormData(event.target)));await refresh();}
  catch(error){login(error.message);}
});
document.addEventListener("click",async event=>{
  const button=event.target.closest("button");if(!button)return;
  const d=button.dataset;
  try {
    if(button===signout){await api("/api/admin/logout",{});login("");}
    if("tab" in d){chosen=d.tab;render();links.querySelector(".active")?.scrollIntoView({block:"nearest", inline:"nearest"});}
    if("refresh" in d)await refresh();
    if(d.id){
      let reply="";
      if(d.kind==="feedback"){
        const input=prompt("输入回复给用户的说明（可留空直接处理）：");
        if(input===null)return;
        reply=input.trim();
      }
      button.disabled=true;
      await api("/api/admin/moderate",{id:d.id,kind:d.kind,status:d.status,reply});
      await refresh();
    }
    if(d.userId){
      const act=d.userAction;
      const payload={id:d.userId,action:act};
      if(act==="reset_password"){const pw=prompt("请输入新密码（6–64 位）：");if(!pw)return;payload.password=pw;}
      if(act==="delete"&&!confirm("确定删除该用户及其所有数据？"))return;
      button.disabled=true;await api("/api/admin/user",payload);await refresh();
    }
  }catch(error){const status=document.querySelector("#admin-error");if(status)status.textContent=error.message;else login(error.message);}
});
refresh().catch(()=>login(""));
