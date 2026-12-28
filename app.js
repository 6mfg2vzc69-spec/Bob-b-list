(() => {
"use strict";
const DATA=window.BOBS_DATA;
const $=id=>document.getElementById(id);
const monthNow=new Date().getMonth()+1;
let viewedMonth=monthNow,filter="all",search="",originSearch="";
const KEY="bobs_list_state_v3";
const byId=new Map(DATA.produce.map(p=>[p.id,p]));
let saved={items:[],hiddenIds:[],aisleMap:{}};
try{
 saved=JSON.parse(localStorage.getItem(KEY)||"null")||JSON.parse(localStorage.getItem("bobs_list_state_v2")||"null")||JSON.parse(localStorage.getItem("bobs_list_state_v1")||"null")||saved;
}catch{}
const state={items:Array.isArray(saved.items)?saved.items:[],hiddenIds:Array.isArray(saved.hiddenIds)?saved.hiddenIds:[],aisleMap:saved.aisleMap||{}};
const norm=s=>(s||"").trim().toLowerCase();
const monthName=n=>DATA.months[n-1];
const isVeg=p=>!["fruit","exotic","citrus"].includes(p.category)&&!/(apple|pear|berry|berries|grape|mango|orange|lemon|lime|banana|melon|kiwi|fig|plum|peach|nectarine|cherry|cherries|papaya|lychee|pomegranate|passionfruit|avocado|pineapple|grapefruit|clementine|date|guava|persimmon|apricot)/i.test(p.name);
const isFruit=p=>!isVeg(p);
const toast=msg=>{const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),1900)};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast("Could not save changes on this device")}};
const monthItems=n=>DATA.produce.filter(p=>p.months&&p.months[n]);
function getOrigin(p,n=viewedMonth){return p.months?.[n]?.origin||"No UK seasonal entry for this month";}
function addItem(name,aisle="Fresh Produce",produceId=null){
 const existing=state.items.find(i=>(produceId&&i.produceId===produceId)||norm(i.name)===norm(name));
 if(existing){existing.ticked=false;existing.aisle=aisle||existing.aisle;save();renderList();renderSeason();toast("Already on your list");return}
 state.items.push({id:Date.now()+"-"+Math.random().toString(36).slice(2,7),name,aisle:aisle||state.aisleMap[norm(name)]||"Other",produceId,ticked:false});
 save();renderList();renderSeason();toast("Added "+name);
}
function organicLabel(p){return p.organicPriority==="high"?"Higher priority":p.organicPriority==="moderate"?"Moderate priority":p.organicPriority==="low"?"Lower priority":"Not specifically ranked";}
function renderMonthPicker(){
 $("monthSelect").innerHTML=DATA.months.map((m,i)=>`<option value="${i+1}" ${i+1===viewedMonth?"selected":""}>${m}</option>`).join("");
 $("monthSelect").addEventListener("change",e=>{viewedMonth=+e.target.value;renderSeason();renderGuide()});
}
function card(p){
 const m=p.months?.[viewedMonth],priority=p.organicPriority==="high";
 const on=state.items.some(i=>i.produceId===p.id&&!i.ticked);
 const el=document.createElement("article");el.className="produce-card";
 const top=document.createElement("div");top.className="card-top";
 const badges=document.createElement("div");badges.className="badge-row";
 const status=document.createElement("span");status.className="status-badge "+(m?.status==="peak"?"peak":"");status.textContent=m?.status==="peak"?"Peak now":"In season";
 badges.append(status);
 if(priority){const b=document.createElement("span");b.className="mini-badge organic-tag";b.textContent="Organic priority";badges.append(b)}
 top.append(badges);
 const h=document.createElement("h3");h.className="item-title";h.textContent=p.name;
 const origin=document.createElement("p");origin.className="origin-cue";origin.textContent=m?.origin||"No UK season listed for this month; see origin notes.";
 const facts=document.createElement("div");facts.className="card-facts";
 if(p.evidenceConfidence){const f=document.createElement("span");f.className="fact-chip";f.textContent=`Evidence: ${p.evidenceConfidence}`;facts.append(f)}
 if(p.commonUkImportOrigins?.length){const f=document.createElement("span");f.className="fact-chip";f.textContent="UK import data available";facts.append(f)}
 const actions=document.createElement("div");actions.className="card-actions";
 const add=document.createElement("button");add.className="btn-add-item"+(on?" in-list":"");add.textContent=on?"✓ On my list":"+ Add to list";add.addEventListener("click",()=>addItem(p.name,"Fresh Produce",p.id));
 const more=document.createElement("button");more.className="detail-btn";more.textContent="Details";more.setAttribute("aria-expanded","false");
 const detail=document.createElement("div");detail.className="card-detail";detail.hidden=true;
 const lines=[
  ["Organic priority",organicLabel(p)],
  ["Buying direction",p.buyingDirection||"Compare the labelled origin, freshness and growing method."],
  ["Origin evidence",p.originEvidenceType||"No product-specific import ranking in this release."],
  ["Handling",p.skinHandlingNote||"Wash produce before preparation and follow normal food-hygiene practice."],
  ["Evidence note",p.evidenceNote||"No additional evidence note recorded."],
  ["Sources",(p.sourceIds||[]).join(", ")||"Not recorded"]
 ];
 lines.forEach(([k,v])=>{const d=document.createElement("p");d.className="detail-line";const b=document.createElement("b");b.textContent=k+": ";d.append(b,document.createTextNode(v));detail.append(d)});
 more.addEventListener("click",()=>{detail.hidden=!detail.hidden;more.textContent=detail.hidden?"Details":"Close details";more.setAttribute("aria-expanded",String(!detail.hidden))});
 actions.append(add,more);el.append(top,h,origin,facts,actions,detail);return el;
}
function renderSeason(){
 const q=norm(search);
 let items=monthItems(viewedMonth).filter(p=>!state.hiddenIds.includes(p.id));
 items=items.filter(p=>{
  if(filter==="peak"&&p.months[viewedMonth].status!=="peak")return false;
  if(filter==="uk"&&!/🇬🇧|UK|British|Yorkshire|Wye Valley/i.test(p.months[viewedMonth].origin||""))return false;
  if(filter==="fruit"&&!isFruit(p))return false;
  if(filter==="vegetable"&&!isVeg(p))return false;
  if(filter==="organic"&&p.organicPriority!=="high")return false;
  return !q||norm(p.name).includes(q);
 });
 items.sort((a,b)=>(a.months[viewedMonth].status===b.months[viewedMonth].status? a.name.localeCompare(b.name):a.months[viewedMonth].status==="peak"?-1:1));
 $("seasonHeading").textContent=`What’s good in ${monthName(viewedMonth)}?`;
 $("seasonIntro").textContent="Seasonal UK produce, plus well-timed imports worth looking out for.";
 $("seasonCount").textContent=`${items.length} items`;
 $("restoreHiddenBtn").classList.toggle("hidden",!state.hiddenIds.length);
 const grid=$("produceGrid");grid.innerHTML="";
 if(!items.length){grid.innerHTML='<div class="empty-state">No produce matches this view. Try another filter or month.</div>';return}
 items.forEach(p=>grid.append(card(p)));
}
function renderGuide(){
 const items=monthItems(viewedMonth),peak=items.filter(p=>p.months[viewedMonth].status==="peak").length;
 $("guideSummary").innerHTML=`<strong>${monthName(viewedMonth)}: ${items.length} seasonal entries</strong><p>${peak} marked as peak availability. Use the season screen to explore individual crops and their evidence.</p>`;
 $("monthGrid").innerHTML=DATA.months.map((m,i)=>{const n=i+1,c=monthItems(n).length;return `<button class="month-card ${n===viewedMonth?"current":""}" data-month="${n}"><b>${m}</b><small>${c} seasonal entries ${n===viewedMonth?"· selected":""}</small></button>`}).join("");
 $("monthGrid").querySelectorAll("[data-month]").forEach(b=>b.addEventListener("click",()=>{viewedMonth=+b.dataset.month;$("monthSelect").value=String(viewedMonth);renderGuide();renderSeason();showScreen("seasonScreen")}));
}
function renderOrganic(){
 const list=DATA.produce.filter(p=>p.organicPriority==="high").sort((a,b)=>(b.panMultipleResiduePercent||0)-(a.panMultipleResiduePercent||0));
 $("organicCount").textContent=`${list.length} listed products`;
 $("organicList").innerHTML="";
 list.forEach(p=>{
  const el=document.createElement("article");el.className="organic-card";
  const head=document.createElement("div");head.className="organic-card-head";
  const h=document.createElement("h3");h.textContent=p.name;
  const badge=document.createElement("span");badge.className="priority-label";badge.textContent="Higher priority";
  head.append(h,badge);
  const note=document.createElement("p");note.textContent=p.organicEvidence||"Included in PAN UK’s 2026 organic-priority analysis.";
  const stats=document.createElement("div");stats.className="stat-row";
  if(p.panMultipleResiduePercent!=null)stats.innerHTML+=`<span class="stat"><b>${p.panMultipleResiduePercent}%</b> PAN multiple-residue figure</span>`;
  if(p.hseSamplesTested!=null)stats.innerHTML+=`<span class="stat"><b>${p.hseSamplesTested}</b> HSE samples</span>`;
  if(p.hseMultipleResidueSamples!=null)stats.innerHTML+=`<span class="stat"><b>${p.hseMultipleResidueSamples}</b> HSE samples with multiple residues</span>`;
  if(p.hseAboveMrlSamples!=null)stats.innerHTML+=`<span class="stat"><b>${p.hseAboveMrlSamples}</b> above MRL</span>`;
  const note2=document.createElement("p");note2.className="evidence-note";note2.textContent="Residue detection is not the same as a health-risk finding. See source notes for sample and methodology limitations.";
  el.append(head,note,stats,note2);$("organicList").append(el);
 });
}
function renderOrigins(){
 const q=norm(originSearch);
 const items=DATA.produce.filter(p=>!q||norm(p.name).includes(q)).filter(p=>(p.commonUkImportOrigins?.length||Object.keys(p.months||{}).length));
 $("originList").innerHTML="";
 items.sort((a,b)=>a.name.localeCompare(b.name)).forEach(p=>{
  const el=document.createElement("article");el.className="origin-card";
  const h=document.createElement("h3");h.textContent=p.name;
  const m=p.months?.[viewedMonth];const season=document.createElement("p");season.textContent=m?`${monthName(viewedMonth)} seasonal note: ${m.origin}`:`${monthName(viewedMonth)}: no UK seasonal entry recorded.`;
  const label=document.createElement("p");label.textContent=p.originEvidenceType||"Origin information is indicative; check current pack label.";
  const countries=document.createElement("div");countries.className="origin-countries";
  (p.commonUkImportOrigins||[]).forEach(c=>{const s=document.createElement("span");s.className="country-chip";s.textContent=c;countries.append(s)});
  const buying=document.createElement("p");buying.textContent=p.buyingDirection||"Compare actual origin, harvest timing and production method.";
  el.append(h,season,label,countries,buying);$("originList").append(el);
 });
}
function renderSources(){
 $("sourceList").innerHTML="";
 (DATA.meta.sources||[]).forEach(s=>{
  const el=document.createElement("article");el.className="source-card";
  const id=document.createElement("span");id.className="source-id";id.textContent=s.id;
  const h=document.createElement("h3");h.textContent=s.title;
  const p=document.createElement("p");p.textContent=`${s.organisation} · ${s.date}. ${s.use}`;
  const lim=document.createElement("p");lim.textContent="Limitation: "+s.limitation;
  const a=document.createElement("a");a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open source ↗";
  el.append(id,h,p,lim,a);$("sourceList").append(el);
 });
}
function renderStaples(){
 $("staplesChips").innerHTML="";
 DATA.staples.forEach(s=>{const b=document.createElement("button");b.className="staple-chip";b.textContent="+ "+s.name;b.addEventListener("click",()=>addItem(s.name,s.aisle));$("staplesChips").append(b)});
}
function renderList(){
 const remaining=state.items.filter(i=>!i.ticked).length,ticked=state.items.length-remaining;
 $("navBadge").textContent=remaining;$("navBadge").classList.toggle("hidden",!remaining);
 $("listSummary").textContent=state.items.length?`${remaining} left to grab`:"Your list is empty";
 $("clearTickedBtn").classList.toggle("hidden",!ticked);
 const root=$("listGroups");root.innerHTML="";
 if(!state.items.length){root.innerHTML='<div class="empty-state">Your list is empty. Add seasonal produce or tap a weekly staple above.</div>';return}
 DATA.aisles.forEach(aisle=>{
  const items=state.items.filter(i=>i.aisle===aisle);if(!items.length)return;
  const group=document.createElement("section");group.className="aisle-card";
  const head=document.createElement("div");head.className="aisle-header";head.innerHTML=`<span>${aisle}</span><span>${items.length}</span>`;group.append(head);
  items.forEach(item=>{
   const row=document.createElement("div");row.className="list-row";
   const b=document.createElement("button");b.className="list-item"+(item.ticked?" ticked":"");b.setAttribute("aria-pressed",String(item.ticked));
   const circle=document.createElement("span");circle.className="circle-check";circle.textContent="✓";
   const text=document.createElement("span");text.className="list-item-name";text.textContent=item.name;b.append(circle,text);
   b.addEventListener("click",()=>{item.ticked=!item.ticked;save();renderList();renderSeason()});
   const del=document.createElement("button");del.className="btn-remove-row";del.textContent="×";del.setAttribute("aria-label","Remove "+item.name);del.addEventListener("click",()=>{state.items=state.items.filter(x=>x.id!==item.id);save();renderList();renderSeason();toast("Removed "+item.name)});
   row.append(b,del);group.append(row);
  });root.append(group);
 });
}
function showScreen(id){
 document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));
 document.querySelectorAll(".nav-tab").forEach(b=>b.classList.toggle("active",b.dataset.screen===id));
 if(id==="guideScreen")renderGuide();if(id==="organicScreen")renderOrganic();if(id==="originsScreen")renderOrigins();if(id==="sourcesScreen")renderSources();
}
function init(){
 renderMonthPicker();renderSeason();renderGuide();renderOrganic();renderOrigins();renderSources();renderStaples();renderList();
 document.querySelectorAll(".nav-tab").forEach(b=>b.addEventListener("click",()=>showScreen(b.dataset.screen)));
 document.querySelector("[data-home]").addEventListener("click",e=>{e.preventDefault();showScreen("seasonScreen")});
 document.querySelectorAll("[data-screen]").forEach(b=>b.addEventListener("click",()=>showScreen(b.dataset.screen)));
 $("restoreHiddenBtn").addEventListener("click",()=>{state.hiddenIds=[];save();renderSeason();toast("Hidden produce restored")});
 $("filterStrip").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;document.querySelectorAll(".filter-pill").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});renderSeason()});
 $("produceSearch").addEventListener("input",e=>{search=e.target.value;renderSeason()});
 $("originSearch").addEventListener("input",e=>{originSearch=e.target.value;renderOrigins()});
 $("quickAddForm").addEventListener("submit",e=>{e.preventDefault();const name=$("quickAddInput").value.trim();if(!name)return;addItem(name,$("quickAddAisle").value||"Other");$("quickAddInput").value="";$("quickAddAisle").value=""});
 $("clearTickedBtn").addEventListener("click",()=>{state.items=state.items.filter(i=>!i.ticked);save();renderList();renderSeason();toast("Cleared ticked items")});
}
init();
})();