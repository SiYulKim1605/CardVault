let events=[],cards=[],editing=null,typeNow="";
const $=id=>document.getElementById(id);
async function api(path,opts={}){const r=await fetch(path,{...opts,headers:{"Content-Type":"application/json",...(opts.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"요청 실패");return d}
$("setupForm").onsubmit=async e=>{e.preventDefault();$("setupError").textContent="";try{await api("/api/config",{method:"POST",body:JSON.stringify({owner:$("owner").value,repo:$("repo").value,branch:$("branch").value,token:$("token").value})});await load();}catch(x){$("setupError").textContent=x.message}};
async function init(){try{const s=await api("/api/status");if(s.configured){$("setup").classList.add("hidden");$("app").classList.remove("hidden");await load()}}catch(e){}}
async function load(){try{const d=await api("/api/data");events=d.events||[];cards=d.cards||[];$("setup").classList.add("hidden");$("app").classList.remove("hidden");$("eventCount").textContent=events.length;$("cardCount").textContent=cards.length;render()}catch(e){alert(e.message)}}
$("reload").onclick=load;
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>{let tab=b.dataset.tab;document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".page").forEach(x=>x.classList.toggle("hidden",x.id!==tab));$("heading").textContent={dashboard:"대시보드",events:"이벤트 관리",cards:"카드 관리"}[tab]});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function render(){
$("eventList").innerHTML=events.map(x=>`<div class="entry"><div><b>${esc(x.title)} ${x.featured?'<span class="tag">대표</span>':""}</b><small>${esc(x.startsAt)} ~ ${esc(x.endsAt)}</small></div><div class="entry-actions"><button data-e="${x.id}">수정</button><button class="delete" data-de="${x.id}">삭제</button></div></div>`).join("")||'<p class="hint">등록된 이벤트가 없습니다.</p>';
$("cardList").innerHTML=cards.map(x=>`<div class="entry"><div><b>${esc(x.name)}</b><small>${esc(x.rarity)} · ${esc(x.acquisitionType)}</small></div><div class="entry-actions"><button data-c="${x.id}">수정</button><button class="delete" data-dc="${x.id}">삭제</button></div></div>`).join("")||'<p class="hint">등록된 카드가 없습니다.</p>';
document.querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>open("events",events.find(x=>x.id===b.dataset.e)));
document.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>open("cards",cards.find(x=>x.id===b.dataset.c)));
document.querySelectorAll("[data-de]").forEach(b=>b.onclick=()=>del("events",b.dataset.de));
document.querySelectorAll("[data-dc]").forEach(b=>b.onclick=()=>del("cards",b.dataset.dc));
}
$("addEvent").onclick=()=>open("events");$("addCard").onclick=()=>open("cards");
function input(label,name,value="",type="text"){return `<div class="field"><label>${label}</label><input id="f_${name}" type="${type}" value="${esc(value)}"></div>`}
function open(type,item=null){
typeNow=type;editing=item;$("editTitle").textContent=(item?"수정":"추가")+(type==="events"?" · 이벤트":" · 카드");
let h="";
if(type==="events"){h+=input("이벤트 이름","title",item?.title||"");h+=`<div class="field"><label>설명</label><textarea id="f_description">${esc(item?.description||"")}</textarea></div>`;h+=input("시작 일시","startsAt",item?.startsAt||"","datetime-local");h+=input("종료 일시","endsAt",item?.endsAt||"","datetime-local");h+=`<div class="field check"><input id="f_featured" type="checkbox" ${item?.featured?"checked":""}><label>대표 이벤트</label></div>`}
else{h+=input("카드 이름","name",item?.name||"");h+=`<div class="field"><label>설명</label><textarea id="f_description">${esc(item?.description||"")}</textarea></div><div class="field"><label>이벤트</label><select id="f_eventId"><option value="">미지정</option>${events.map(e=>`<option value="${e.id}" ${item?.eventId===e.id?"selected":""}>${esc(e.title)}</option>`).join("")}</select></div><div class="field"><label>희귀도</label><select id="f_rarity">${["COMMON","RARE","EPIC","LEGENDARY"].map(v=>`<option ${item?.rarity===v?"selected":""}>${v}</option>`).join("")}</select></div><div class="field"><label>획득 방식</label><select id="f_acquisitionType">${[["BUTTON","획득 버튼"],["MISSION","미션"],["RANDOM","랜덤"],["CODE","이벤트 코드"]].map(([v,l])=>`<option value="${v}" ${item?.acquisitionType===v?"selected":""}>${l}</option>`).join("")}</select></div><div class="field check"><input id="f_isLimited" type="checkbox" ${item?.isLimited!==false?"checked":""}><label>기간 한정 카드</label></div><div class="field"><label>카드 이미지</label><input id="f_image" type="file" accept="image/*"></div>`}
$("formFields").innerHTML=h;$("modal").classList.remove("hidden")}
$("close").onclick=$("cancel").onclick=()=>$("modal").classList.add("hidden");
$("editForm").onsubmit=async e=>{e.preventDefault();let v=n=>$("f_"+n)?.value||"",c=n=>!!$("f_"+n)?.checked;let obj;
if(typeNow==="events"){obj={...(editing||{}),title:v("title"),description:v("description"),startsAt:v("startsAt"),endsAt:v("endsAt"),featured:c("featured")};if(!obj.title||!obj.startsAt||!obj.endsAt){alert("이름과 기간을 입력하세요.");return}}
else{obj={...(editing||{}),name:v("name"),description:v("description"),eventId:v("eventId"),rarity:v("rarity"),acquisitionType:v("acquisitionType"),isLimited:c("isLimited")};if(!obj.name){alert("카드 이름을 입력하세요.");return}let f=$("f_image")?.files?.[0];if(f){let data=await new Promise(ok=>{let r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(f)});let u=await api("/api/upload",{method:"POST",body:JSON.stringify({name:f.name,data})});obj.imageUrl=u.url}}
let arr=typeNow==="events"?events:cards;if(editing){arr=arr.map(x=>x.id===editing.id?obj:x)}else{obj.id=crypto.randomUUID();arr.push(obj)}
try{await api("/api/save",{method:"POST",body:JSON.stringify({kind:typeNow,items:arr})});$("modal").classList.add("hidden");await load()}catch(x){alert(x.message)}};
async function del(type,id){if(!confirm("삭제할까요?"))return;let arr=(type==="events"?events:cards).filter(x=>x.id!==id);try{await api("/api/save",{method:"POST",body:JSON.stringify({kind:type,items:arr})});await load()}catch(e){alert(e.message)}}
init();