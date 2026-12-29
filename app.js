
(() => {
"use strict";
const DATA=window.BOBS_DATA;
const $=id=>document.getElementById(id);
const monthNow=new Date().getMonth()+1;
let viewedMonth=monthNow,filter="all",search="",originSearch="";
const KEY="bobs_list_state_v4";
const AISLE_ORDER=["Fresh Produce","Bakery","Chilled & Dairy","Meat & Fish","Freezer","Cupboard","Drinks","Household","Other"];
const SUBCATEGORY_ORDER={"Fresh Produce":["Fruit","Berries","Salad","Vegetables","Potatoes & Roots","Herbs","Exotic Produce"],"Bakery":["Bread","Bakery & Cakes"],"Chilled & Dairy":["Milk & Cream","Yoghurt","Cheese","Eggs","Butter & Spreads","Chilled Foods"],"Meat & Fish":["Meat","Poultry","Fish & Seafood","Plant-based"],"Freezer":["Frozen Fruit & Vegetables","Frozen Meals","Frozen Desserts"],"Cupboard":["Rice & Grains","Pasta & Noodles","Tinned & Jarred","Oils & Condiments","Baking","Dried Fruit & Nuts","Snacks","Breakfast"],"Drinks":["Water","Juice","Tea & Coffee","Other Drinks"],"Household":["Cleaning","Laundry","Paper & Household","Personal Care"],"Other":["Uncategorised"]};
const DUPES={parsnips:"parsnip",pears:"pear","carrot-storage":"carrot",strawberries:"strawberry",raspberries:"raspberry",cherries:"cherry",passionfruit:"passion-fruit",mangoes:"mango",avocados:"avocado",peppers:"pepper","sweet-potatoes":"sweet-potato",pomegranates:"pomegranate"};
const merged=new Map();
DATA.produce.forEach(p=>{const id=DUPES[p.id]||p.id,base=merged.get(id);if(!base){merged.set(id,{...p,id});return}
const months={...p.months,...base.months};
Object.keys(p.months||{}).forEach(k=>{const a=base.months?.[k],b=p.months[k];if(a&&b.origin&&!a.origin.includes(b.origin))months[k]={...a,origin:a.origin+"; also listed: "+b.origin+(b.verification?" (unverified)":"")}});
base.months=months;base.altNames=[...(base.altNames||[]),p.name];base.notes=base.notes||p.notes;});
DATA.produce=[...merged.values()];
let saved={items:[],hiddenIds:[],aisleMap:{}};
try{
 saved=JSON.parse(localStorage.getItem(KEY)||"null")||JSON.parse(localStorage.getItem("bobs_list_state_v3")||"null")||JSON.parse(localStorage.getItem("bobs_list_state_v2")||"null")||JSON.parse(localStorage.getItem("bobs_list_state_v1")||"null")||saved;
}catch{}
const state={items:Array.isArray(saved.items)?saved.items:[],hiddenIds:Array.isArray(saved.hiddenIds)?saved.hiddenIds:[],aisleMap:saved.aisleMap||{},favourites:Array.isArray(saved.favourites)?saved.favourites:[],staples:Array.isArray(saved.staples)?saved.staples:[]};
const norm=s=>(s||"").trim().toLowerCase();
const monthName=n=>DATA.months[n-1];
const isVeg=p=>!["fruit","exotic","citrus"].includes(p.category)&&!/(apple|pear|berry|berries|grape|mango|orange|lemon|lime|banana|melon|kiwi|fig|plum|peach|nectarine|cherry|cherries|papaya|lychee|currant|damson|greengage|pomegranate|passionfruit|avocado|pineapple|grapefruit|clementine|date|guava|persimmon|apricot)/i.test(p.name);
const isFruit=p=>!isVeg(p);
const toast=msg=>{const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),1900)};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast("Could not save changes on this device")}};
const monthItems=n=>DATA.produce.filter(p=>p.months&&p.months[n]);
function getOrigin(p,n=viewedMonth){return p.months?.[n]?.origin||"No UK seasonal entry for this month";}
const EXTRA_CATALOGUE=[
 ["bananas","Bananas","Fresh Produce","Fruit",["banana"]],["blueberries","Blueberries","Fresh Produce","Berries",["blueberry"]],["green-grapes","Green Grapes","Fresh Produce","Fruit",["grapes","grape"]],["pears","Pears","Fresh Produce","Fruit",["pear","ripe pears","ripe and ready pears"]],["roasting-potatoes","Roasting Potatoes","Fresh Produce","Potatoes & Roots",["potatoes","roast potatoes","best potatoes"]],["carrots","Carrots","Fresh Produce","Potatoes & Roots",["carrot"]],["onions","Brown Onions","Fresh Produce","Vegetables",["onions","onion"]],["red-onions","Red Onions","Fresh Produce","Vegetables",["red onion"]],["garlic","Garlic","Fresh Produce","Vegetables",["garlic bulbs"]],["broccoli","Broccoli","Fresh Produce","Vegetables",["broccoli florets"]],["spinach","Spinach","Fresh Produce","Salad",["baby spinach"]],["lettuce","Lettuce","Fresh Produce","Salad",["lettuce leaves"]],["cucumber","Cucumber","Fresh Produce","Salad",["cucumbers"]],["lemons","Lemons","Fresh Produce","Fruit",["lemon"]],["limes","Limes","Fresh Produce","Fruit",["lime"]],["oranges","Oranges","Fresh Produce","Fruit",["orange"]],["avocados","Avocados","Fresh Produce","Fruit",["avocado"]],["fresh-basil","Fresh Basil","Fresh Produce","Herbs",["basil"]],["fresh-coriander","Fresh Coriander","Fresh Produce","Herbs",["coriander","cilantro"]],
 ["white-bread","White Bread","Bakery","Bread",["loaf of white bread"]],["wholemeal-bread","Wholemeal Bread","Bakery","Bread",["wholemeal loaf"]],["bagels","Bagels","Bakery","Bread",["bagel"]],["wraps","Tortilla Wraps","Bakery","Bread",["wraps","tortilla"]],["croissants","Croissants","Bakery","Bakery & Cakes",["croissant"]],
 ["whole-milk","Whole Milk","Chilled & Dairy","Milk & Cream",["full fat milk","milk"]],["semi-skimmed-milk","Semi-skimmed Milk","Chilled & Dairy","Milk & Cream",["semi skimmed milk"]],["skimmed-milk","Skimmed Milk","Chilled & Dairy","Milk & Cream",["skimmed milk"]],["oat-milk","Oat Milk","Chilled & Dairy","Milk & Cream",["oat drink"]],["cheddar","Cheddar Cheese","Chilled & Dairy","Cheese",["cheddar"]],["mozzarella","Mozzarella","Chilled & Dairy","Cheese",["mozzarella cheese"]],["eggs","Free-range Eggs","Chilled & Dairy","Eggs",["eggs","egg"]],["butter","Salted Butter","Chilled & Dairy","Butter & Spreads",["butter"]],["cream-cheese","Cream Cheese","Chilled & Dairy","Cheese",["soft cheese"]],["hummus","Hummus","Chilled & Dairy","Chilled Foods",["houmous"]],
 ["chicken-breast","Chicken Breast","Meat & Fish","Poultry",["chicken breasts","chicken"]],["minced-beef","Beef Mince","Meat & Fish","Meat",["mince","minced beef"]],["salmon","Salmon Fillets","Meat & Fish","Fish & Seafood",["salmon"]],["tuna-steaks","Tuna Steaks","Meat & Fish","Fish & Seafood",["tuna"]],["sausages","Sausages","Meat & Fish","Meat",["sausage"]],["tofu","Tofu","Meat & Fish","Plant-based",["firm tofu"]],
 ["frozen-peas","Frozen Peas","Freezer","Frozen Fruit & Vegetables",["peas"]],["frozen-berries","Frozen Mixed Berries","Freezer","Frozen Fruit & Vegetables",["frozen berries"]],["frozen-spinach","Frozen Spinach","Freezer","Frozen Fruit & Vegetables",[]],["ice-cream","Ice Cream","Freezer","Frozen Desserts",["icecream"]],
 ["basmati-rice","Basmati Rice","Cupboard","Rice & Grains",["rice","basmati"]],["brown-rice","Brown Rice","Cupboard","Rice & Grains",[]],["penne","Penne Pasta","Cupboard","Pasta & Noodles",["penne past","pasta","penne pasta"]],["spaghetti","Spaghetti","Cupboard","Pasta & Noodles",["spagetti"]],["noodles","Noodles","Cupboard","Pasta & Noodles",["egg noodles"]],["chickpeas","Chickpeas","Cupboard","Tinned & Jarred",["chick pea","garbanzo beans"]],["kidney-beans","Kidney Beans","Cupboard","Tinned & Jarred",["red kidney beans"]],["chopped-tomatoes","Tinned Chopped Tomatoes","Cupboard","Tinned & Jarred",["tinned tomatoes","chopped tomatoes"]],["tomato-puree","Tomato Purée","Cupboard","Tinned & Jarred",["tomato paste"]],["coconut-milk","Coconut Milk","Cupboard","Tinned & Jarred",[]],["olive-oil","Extra Virgin Olive Oil","Cupboard","Oils & Condiments",["olive oil","evoo"]],["rapeseed-oil","Rapeseed Oil","Cupboard","Oils & Condiments",[]],["soy-sauce","Soy Sauce","Cupboard","Oils & Condiments",["soya sauce"]],["balsamic-vinegar","Balsamic Vinegar","Cupboard","Oils & Condiments",[]],["plain-flour","Plain Flour","Cupboard","Baking",["flour"]],["self-raising-flour","Self-raising Flour","Cupboard","Baking",["self raising flour"]],["caster-sugar","Caster Sugar","Cupboard","Baking",["sugar"]],["bicarbonate","Bicarbonate of Soda","Cupboard","Baking",["bicarb","baking soda"]],["walnuts","Walnuts","Cupboard","Dried Fruit & Nuts",["walnut pieces"]],["almonds","Almonds","Cupboard","Dried Fruit & Nuts",["almond"]],["peanut-butter","Peanut Butter","Cupboard","Breakfast",[]],["porridge-oats","Porridge Oats","Cupboard","Breakfast",["oats"]],["cornflakes","Cornflakes","Cupboard","Breakfast",["corn flakes"]],["crisps","Crisps","Cupboard","Snacks",["crisps"]],["hula-hoops","Hula Hoops","Cupboard","Snacks",["hula hoops crisps"]],
 ["still-water","Still Water","Drinks","Water",["water"]],["orange-juice","Orange Juice","Drinks","Juice",[]],["apple-juice","Apple Juice","Drinks","Juice",[]],["tea-bags","Tea Bags","Drinks","Tea & Coffee",["tea"]],["coffee","Ground Coffee","Drinks","Tea & Coffee",["coffee"]],["washing-up-liquid","Washing-up Liquid","Household","Cleaning",["washing up liquid"]],["dishwasher-tablets","Dishwasher Tablets","Household","Cleaning",[]],["laundry-detergent","Laundry Detergent","Household","Laundry",["washing powder","washing liquid"]],["toilet-roll","Toilet Roll","Household","Paper & Household",["toilet paper"]],["kitchen-roll","Kitchen Roll","Household","Paper & Household",[]],["bin-bags","Bin Bags","Household","Cleaning",["rubbish bags"]],["toothpaste","Toothpaste","Household","Personal Care",[]]
];
function makeCatalogue(){
 const map=new Map();
 const add=(id,name,aisle,subcategory,aliases=[],produceId=null,isStaple=false)=>{if(!map.has(id))map.set(id,{id,name,aisle,subcategory,aliases:[name.toLowerCase(),...aliases].map(norm),produceId,isStaple});};
 DATA.produce.forEach(p=>add(p.id,p.name,"Fresh Produce",isVeg(p)?"Vegetables":"Fruit",[p.name.toLowerCase().replace(/s$/,"" ),...(p.altNames||[])],p.id,false));
 DATA.staples.forEach((x,i)=>add("staple-"+i,x.name,x.aisle, x.aisle==="Bakery"?"Bread":x.aisle==="Cupboard"?"Oils & Condiments":"Chilled Foods",[],null,true));
 EXTRA_CATALOGUE.forEach(x=>add(x[0],x[1],x[2],x[3],x[4]));
 return [...map.values()];
}
const CATALOGUE=makeCatalogue();
function addItem(name,aisle="Other",produceId=null,catalogueItem=null,label=null){
 const cat=catalogueItem||(produceId&&CATALOGUE.find(x=>x.produceId===produceId))||CATALOGUE.find(x=>norm(x.name)===norm(name));
 const chosenAisle=aisle&&aisle!=="Auto"?aisle:(cat?.aisle||"Other");
 const existing=state.items.find(i=>(produceId&&i.produceId===produceId)||norm(i.name)===norm(name));
 if(existing){existing.ticked=false;save();renderList();renderSeason();toast("Already on your list");return}
 state.items.push({id:Date.now()+"-"+Math.random().toString(36).slice(2,7),catalogueItemId:cat?.id||null,name:label||cat?.name||name,aisle:chosenAisle,subcategory:cat?.subcategory||"Uncategorised",produceId:produceId||cat?.produceId||null,ticked:false,quantity:"",unit:"",notes:"",isFavourite:state.favourites.includes(cat?.id)});
 save();renderList();renderSeason();toast("Added "+(cat?.name||name));
}
function editAisle(item,value){item.aisle=value; if(!item.subcategory)item.subcategory="Uncategorised";save();renderList();}
function fuzzyScore(query,candidate){if(candidate.startsWith(query))return 0;if(candidate.includes(query))return 2;let qi=0;for(const ch of candidate){if(ch===query[qi])qi++;if(qi===query.length)return 4+(candidate.length-query.length)*.02;}return 99;}
function suggestionsFor(query){const q=norm(query);if(!q)return [];return CATALOGUE.map(c=>{const names=[c.name,...c.aliases];let score=99;names.forEach((n,i)=>{if(n===q)score=Math.min(score,i===0?0:1);else if(n.startsWith(q))score=Math.min(score,i===0?2:3);else if(n.includes(q))score=Math.min(score,i===0?5:6);else if(q.length>=4)score=Math.min(score,fuzzyScore(q,n)+8);});if(state.favourites.includes(c.id))score-=.25;return {c,score};}).filter(x=>x.score<20).sort((a,b)=>a.score-b.score||a.c.name.localeCompare(b.c.name)).slice(0,8).map(x=>x.c);}
function renderSuggestions(){const input=$("quickAddInput"),box=$("suggestionList"),items=suggestionsFor(input.value);box.innerHTML="";if(!input.value.trim()||!items.length){box.hidden=true;input.setAttribute("aria-expanded","false");return;}items.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="suggestion-option";b.setAttribute("role","option");const n=document.createElement("span");n.className="suggestion-name";n.textContent=c.name;const m=document.createElement("span");m.className="suggestion-meta";m.textContent=c.aisle+" · "+c.subcategory;b.append(n,m);b.addEventListener("click",()=>{addItem(c.name,$("quickAddAisle").value||c.aisle,c.produceId,c);input.value="";box.hidden=true;input.setAttribute("aria-expanded","false");});box.append(b);});box.hidden=false;input.setAttribute("aria-expanded","true");}
function organicLabel(p){return p.organicPriority==="high"?"Higher priority":p.organicPriority==="moderate"?"Moderate priority":p.organicPriority==="low"?"Lower priority":"Not specifically ranked";}

function renderMonthPicker(){
 $("monthSelect").innerHTML=DATA.months.map((m,i)=>`<option value="${i+1}" ${i+1===viewedMonth?"selected":""}>${m}</option>`).join("");
 $("monthSelect").addEventListener("change",e=>{viewedMonth=+e.target.value;renderSeason();renderGuide()});
}
const EMOJI=[[/pineapple/,"🍍"],[/watermelon/,"🍉"],[/sweet potato/,"🍠"],[/potato/,"🥔"],[/peach|nectarine/,"🍑"],[/apple/,"🍎"],[/pear$/,"🍐"],[/strawberr|raspberr|loganberr|tayberr/,"🍓"],[/blackberr|elderberr/,"🫐"],[/blueberr|currant|damson|plum/,"🫐"],[/cherr/,"🍒"],[/grape(?!fruit)/,"🍇"],[/banana|plantain/,"🍌"],[/mango/,"🥭"],[/avocado/,"🥑"],[/kiwi/,"🥝"],[/melon/,"🍈"],[/coconut/,"🥥"],[/lemon|lime/,"🍋"],[/orange|clementine|mandarin|grapefruit/,"🍊"],[/tomato/,"🍅"],[/carrot/,"🥕"],[/broccoli|cauliflower/,"🥦"],[/mushroom/,"🍄"],[/garlic/,"🧄"],[/onion|shallot/,"🧅"],[/chilli/,"🌶️"],[/pepper/,"🫑"],[/cucumber|courgette/,"🥒"],[/aubergine/,"🍆"],[/sweetcorn/,"🌽"],[/chestnut/,"🌰"],[/ginger/,"🫚"],[/\bpea\b|bean|mangetout/,"🫛"]];
function kindOf(p){const n=norm(p.name);if(/orange|lemon|lime|clementine|mandarin|grapefruit/.test(n))return "citrus";if(/basil|coriander|dill|mint|parsley|sorrel|lettuce|rocket|spinach|kale|cress|cabbage|greens|chard|salad|chicory|pak choi/.test(n))return "leaf";return isFruit(p)?"fruit":"veg";}
function emojiOf(p){const n=norm(p.name),hit=EMOJI.find(([r])=>r.test(n));return hit?hit[1]:{citrus:"🍊",leaf:"🥬",fruit:"🧺",veg:"🌱"}[kindOf(p)];}
const NAME_HUE=[[/red cabbage|red onion|beetroot|plum|fig/,[300,60]],[/rhubarb|dragon|lychee/,[340,80]],[/raspberr|redcurrant|radish|pomegranate|cranberr/,[355,80]],[/squash|pumpkin|apricot|persimmon/,[28,90]],[/blackberr|blackcurrant|elderberr|loganberr|tayberr|damson|passion/,[270,60]],[/parsnip|swede|turnip|celeriac|artichoke|date/,[42,55]]];
const EMOJI_HUE=[["🍎🍓🍒🍅🌶🍉",[355,85]],["🥕🍊🥭🍑🍠",[28,95]],["🍋🍌🍍🌽",[50,95]],["🍇🍆🫐",[270,65]],["🥔🧄🧅🥥🌰🍄🫚",[35,50]],["🥦🥒🥑🥝🫛🫑🥬🍈🍐🌱",[110,50]]];
function hueOf(p){const n=norm(p.name),byName=NAME_HUE.find(([r])=>r.test(n));if(byName)return byName[1];const e=Array.from(emojiOf(p))[0],hit=EMOJI_HUE.find(([set])=>set.includes(e));return hit?hit[1]:[35,40];}
function card(p){
 const m=p.months?.[viewedMonth],priority=p.organicPriority==="high";
 const on=state.items.some(i=>i.produceId===p.id&&!i.ticked);
 const el=document.createElement("article");el.className="produce-card";
 const [hue,sat]=hueOf(p);el.style.setProperty("--tint",`hsl(${hue} ${sat}% 93%)`);el.style.setProperty("--edge",`hsl(${hue} ${sat}% 79%)`);
 const row=document.createElement("div");row.className="card-row";
 const icon=document.createElement("span");icon.className="card-emoji";icon.textContent=emojiOf(p);icon.setAttribute("aria-hidden","true");
 const more=document.createElement("button");more.type="button";more.className="card-main";more.setAttribute("aria-expanded","false");
 const h=document.createElement("span");h.className="item-title";h.textContent=p.name;
 const origin=document.createElement("span");origin.className="origin-cue";origin.textContent=(m?.origin||"See origin notes").split(" — ")[0]+(m?.verification?" · unverified":"");
 const tags=document.createElement("span");tags.className="badge-row";
 [m?.status==="peak"?"Peak now":m&&"In season",priority&&"Organic priority"].filter(Boolean).forEach(t=>{const x=document.createElement("span");x.className="mini-badge";x.textContent=t;tags.append(x)});
 const cue=document.createElement("span");cue.className="details-cue";cue.textContent="Details ▾";
 more.append(h,origin,tags,cue);
 const add=document.createElement("button");add.type="button";add.className="btn-add-item"+(on?" in-list":"");add.textContent=on?"✓":"+";add.setAttribute("aria-label",(on?"On your list: ":"Add to list: ")+p.name);add.addEventListener("click",()=>addItem(p.name,"Fresh Produce",p.id));
 row.append(icon,more,add);
 const detail=document.createElement("div");detail.className="card-detail";detail.hidden=true;
 const lines=[
  ["Season",m?.origin||"No UK season listed for this month"],
  ["Evidence confidence",m?.verification?"Low for this month’s origin (unverified draft lead)":p.evidenceConfidence||"Not recorded"],
  ["UK import partners",(p.commonUkImportOrigins||[]).join(", ")||"Not recorded"],
  ["Notes",p.notes||"None"],
  ["Organic priority",organicLabel(p)],
  ["Buying direction",p.buyingDirection||"Compare the labelled origin, freshness and growing method."],
  ["Origin evidence",p.originEvidenceType||"No product-specific import ranking in this release."],
  ["Handling",p.skinHandlingNote||"Wash produce before preparation and follow normal food-hygiene practice."],
  ["Evidence note",p.evidenceNote||"No additional evidence note recorded."],
  ["Sources",(p.sourceIds||[]).join(", ")||"Not recorded"]
 ];
 lines.forEach(([k,v])=>{const d=document.createElement("p");d.className="detail-line";const b=document.createElement("b");b.textContent=k+": ";d.append(b,document.createTextNode(v));detail.append(d)});
 more.addEventListener("click",()=>{detail.hidden=!detail.hidden;more.setAttribute("aria-expanded",String(!detail.hidden))});
 el.append(row,detail);return el;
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
  return !q||[p.name,...(p.altNames||[])].some(n=>norm(n).includes(q));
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
 const items=DATA.produce.filter(p=>!q||[p.name,...(p.altNames||[])].some(n=>norm(n).includes(q))).filter(p=>(p.commonUkImportOrigins?.length||Object.keys(p.months||{}).length));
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
const COLOURS={"Fresh Produce":["#e3f3df","#4e9a45"],"Bakery":["#fff0cc","#d99a12"],"Chilled & Dairy":["#e0edff","#3f7fd6"],"Meat & Fish":["#ffe1e4","#d65368"],"Freezer":["#d9f4f4","#1f9a9e"],"Cupboard":["#fbe5d6","#c4672f"],"Drinks":["#eee3fb","#8a5ac2"],"Household":["#e5e9ef","#66758c"],"Other":["#eeebe6","#8d8478"]};
function paint(el,aisle){const [pale,strong]=COLOURS[aisle]||COLOURS.Other;el.style.setProperty("--pale",pale);el.style.setProperty("--strong",strong);}
function renderStaples(){
 const root=$("staplesChips");root.innerHTML="";
 const all=[...DATA.staples,...CATALOGUE.filter(c=>state.staples.includes(c.id)||state.favourites.includes(c.id)).map(c=>({name:c.name,aisle:c.aisle,catalogueId:c.id}))];
 const unique=[...new Map(all.map(x=>[norm(x.name),x])).values()];
 AISLE_ORDER.forEach(aisle=>{const group=unique.filter(x=>x.aisle===aisle);if(!group.length)return;
  const title=document.createElement("h3");title.textContent=aisle;const wrap=document.createElement("div");wrap.className="staples-chips";
  group.forEach(x=>{const c=CATALOGUE.find(z=>z.id===x.catalogueId)||CATALOGUE.find(z=>norm(z.name)===norm(x.name));
   const on=state.items.some(i=>!i.ticked&&(norm(i.name)===norm(x.name)||(c?.produceId&&i.produceId===c.produceId)));
   const b=document.createElement("button");b.type="button";b.className="staple-chip";paint(b,aisle);b.textContent=(on?"✓ ":"+ ")+x.name;b.setAttribute("aria-pressed",String(on));
   b.addEventListener("click",()=>addItem(x.name,x.aisle,c?.produceId,c));wrap.append(b)});
  root.append(title,wrap);});
}
function findExact(text){const t=norm(text);for(const v of [t,t.replace(/s$/,""),t.replace(/es$/,"")]){const hit=CATALOGUE.find(c=>norm(c.name)===v)||CATALOGUE.find(c=>c.aliases.includes(v));if(hit)return hit;}return null;}
function parseList(text){return text.split(/\n/).map(l=>l.replace(/^\s*\[[^\]]*\]\s*[^:]+:/,"")).join("\n").split(/[\n,;•]+/).map(l=>l.replace(/^\s*(?:[-*–·▪☐✓]+|\d+[.)](?=\s))\s*/,"").replace(/[.!]+$/,"").trim()).filter(Boolean).map(raw=>{
 const bare=raw.replace(/^\d+\s*(?:x\s+|x(?=[a-z])|\s)/i,"");const exact=findExact(raw),cat=exact||findExact(bare);
 return {cat,label:!exact&&bare!==raw?raw:(cat?.name||raw),aisle:cat?.aisle||"Other"};});}
let pending=[];
function resetPaste(){pending=[];$("pasteRows").innerHTML="";$("pasteGo").textContent="Check list";}
function previewPaste(){
 pending=parseList($("pasteText").value);const root=$("pasteRows");root.innerHTML="";
 pending.forEach(p=>{p.keep=true;const row=document.createElement("div");row.className="paste-row";paint(row,p.aisle);
  const label=document.createElement("label"),box=document.createElement("input");box.type="checkbox";box.checked=true;box.addEventListener("change",()=>{p.keep=box.checked;count()});label.append(box,document.createTextNode(p.label));
  const sel=document.createElement("select");sel.setAttribute("aria-label","Aisle for "+p.label);AISLE_ORDER.forEach(a=>sel.add(new Option(a,a,false,a===p.aisle)));sel.addEventListener("change",()=>{p.aisle=sel.value;paint(row,p.aisle)});
  row.append(label,sel);root.append(row);});
 count();
}
function count(){const n=pending.filter(p=>p.keep).length;$("pasteGo").textContent=`Add ${n} item${n===1?"":"s"}`;}
function submitPaste(){
 if(!pending.length){previewPaste();return;}
 const chosen=pending.filter(p=>p.keep);chosen.forEach(p=>addItem(p.label,p.aisle,p.cat?.produceId||null,p.cat,p.label));
 $("pasteSheet").close();$("pasteText").value="";resetPaste();toast(`Pasted ${chosen.length} item${chosen.length===1?"":"s"}`);
}
function renderList(){
 renderStaples();
 const remaining=state.items.filter(i=>!i.ticked).length,ticked=state.items.length-remaining;
 $("navBadge").textContent=remaining;$("navBadge").classList.toggle("hidden",!remaining);
 $("listSummary").textContent=state.items.length?`${remaining} left to grab · ${ticked} done`:"Your list is empty";
 $("clearTickedBtn").classList.toggle("hidden",!ticked);
 const root=$("listGroups");root.innerHTML="";
 if(!state.items.length){root.innerHTML='<div class="empty-state">Your list is empty. Add seasonal produce or tap a weekly staple above.</div>';return;}
 const mode=$("listViewMode")?.value||"aisle";
 const active=state.items.filter(i=>!i.ticked),done=state.items.filter(i=>i.ticked);
 const sortItems=arr=>arr.sort((a,b)=>mode==="flat"?a.name.localeCompare(b.name):(()=>{const ai=SUBCATEGORY_ORDER[a.aisle]||[],as=ai.indexOf(a.subcategory),bs=ai.indexOf(b.subcategory);return (as<0?99:as)-(bs<0?99:bs)||a.name.localeCompare(b.name)})());
 const makeRow=item=>{
  const row=document.createElement("div");row.className="list-row"+(item.ticked?" done-row":"");paint(row,item.aisle);
  const b=document.createElement("button");b.className="list-item"+(item.ticked?" ticked":"");b.setAttribute("aria-pressed",String(item.ticked));
  const circle=document.createElement("span");circle.className="circle-check";circle.textContent="✓";
  const textWrap=document.createElement("span");textWrap.style.minWidth="0";const text=document.createElement("span");text.className="list-item-name";text.textContent=item.name;textWrap.append(text);
  if(item.quantity){const q=document.createElement("small");q.className="list-item-note";q.textContent=" · "+item.quantity+(item.unit?" "+item.unit:"");textWrap.append(q)}
  b.append(circle,textWrap);b.addEventListener("click",()=>{item.ticked=!item.ticked;save();renderList();renderSeason()});
  const edit=document.createElement("select");edit.className="row-aisle-select";edit.setAttribute("aria-label","Change aisle for "+item.name);AISLE_ORDER.forEach(a=>{const op=document.createElement("option");op.value=a;op.textContent=a;op.selected=a===item.aisle;edit.append(op)});edit.addEventListener("change",()=>editAisle(item,edit.value));
  const fav=document.createElement("button");fav.className="row-fav"+(item.isFavourite?" active":"");fav.textContent="★";fav.setAttribute("aria-label",item.isFavourite?"Remove favourite":"Add favourite");fav.addEventListener("click",()=>{item.isFavourite=!item.isFavourite;const id=item.catalogueItemId;if(id){state.favourites=state.favourites.filter(x=>x!==id);if(item.isFavourite)state.favourites.push(id);}save();renderList()});
  const del=document.createElement("button");del.className="btn-remove-row";del.textContent="×";del.setAttribute("aria-label","Remove "+item.name);del.addEventListener("click",()=>{state.items=state.items.filter(x=>x.id!==item.id);save();renderList();renderSeason();toast("Removed "+item.name)});
  row.append(b,edit,fav,del);return row;
 };
 const groups=mode==="flat"?[{aisle:"All items",items:sortItems([...active])}]:AISLE_ORDER.map(aisle=>({aisle,items:sortItems(active.filter(i=>i.aisle===aisle))})).filter(g=>g.items.length);
 groups.forEach(g=>{if(!g.items.length)return;const group=document.createElement("section");group.className="aisle-card";paint(group,g.aisle);const head=document.createElement("div");head.className="aisle-header";head.innerHTML=`<span>${g.aisle}</span><span>${g.items.length}</span>`;group.append(head);let last="";g.items.forEach(item=>{if(mode==="aisle"&&item.subcategory&&item.subcategory!==last){const sub=document.createElement("div");sub.className="list-subhead";sub.textContent=item.subcategory;group.append(sub);last=item.subcategory;}group.append(makeRow(item));});root.append(group);});
 if(done.length){const section=document.createElement("section");section.className="done-section";const toggle=document.createElement("button");toggle.className="done-toggle";toggle.innerHTML=`<span>✓ Done · ${done.length}</span><span>Show / hide</span>`;const content=document.createElement("div");content.className="done-items";content.hidden=true;done.forEach(i=>content.append(makeRow(i)));toggle.addEventListener("click",()=>content.hidden=!content.hidden);section.append(toggle,content);root.append(section);}
}
function showScreen(id){
 document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));
 document.querySelectorAll(".nav-tab").forEach(b=>b.classList.toggle("active",b.dataset.screen===id));
 if(id==="guideScreen")renderGuide();if(id==="organicScreen")renderOrganic();if(id==="originsScreen")renderOrigins();if(id==="sourcesScreen")renderSources();
}
function init(){
 renderMonthPicker();renderSeason();renderGuide();renderOrganic();renderOrigins();renderSources();renderList();
 $("regularsBtn").addEventListener("click",()=>$("regularsSheet").showModal());
 $("pasteBtn").addEventListener("click",()=>$("pasteSheet").showModal());
 $("pasteText").addEventListener("input",resetPaste);
 $("pasteGo").addEventListener("click",submitPaste);
 document.querySelectorAll(".nav-tab").forEach(b=>b.addEventListener("click",()=>showScreen(b.dataset.screen)));
 document.querySelector("[data-home]").addEventListener("click",e=>{e.preventDefault();showScreen("seasonScreen")});
 document.querySelectorAll("[data-screen]").forEach(b=>b.addEventListener("click",()=>showScreen(b.dataset.screen)));
 $("restoreHiddenBtn").addEventListener("click",()=>{state.hiddenIds=[];save();renderSeason();toast("Hidden produce restored")});
 $("filterStrip").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;document.querySelectorAll(".filter-pill").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});renderSeason()});
 $("produceSearch").addEventListener("input",e=>{search=e.target.value;renderSeason()});
 $("originSearch").addEventListener("input",e=>{originSearch=e.target.value;renderOrigins()});
 $("quickAddInput").addEventListener("input",renderSuggestions);
 $("quickAddInput").addEventListener("keydown",e=>{if(e.key==="Escape"){$("suggestionList").hidden=true;return;}if(e.key==="Enter"){const first=$("suggestionList").querySelector("button");if(first&&!$("suggestionList").hidden){e.preventDefault();first.click();}}});
 document.addEventListener("click",e=>{if(!e.target.closest(".autocomplete-wrap")){$("suggestionList").hidden=true;$("quickAddInput").setAttribute("aria-expanded","false");}});
 $("quickAddForm").addEventListener("submit",e=>{e.preventDefault();const name=$("quickAddInput").value.trim();if(!name)return;const match=suggestionsFor(name)[0];if(match&&norm(match.name)===norm(name)){addItem(match.name,$("quickAddAisle").value||match.aisle,match.produceId,match);}else{addItem(name,$("quickAddAisle").value||"Other");}$("quickAddInput").value="";$("suggestionList").hidden=true;$("quickAddAisle").value="";});
 $("listViewMode").addEventListener("change",renderList);
 $("clearTickedBtn").addEventListener("click",()=>{state.items=state.items.filter(i=>!i.ticked);save();renderList();renderSeason();toast("Cleared ticked items")});
}
state.items=state.items.map(i=>DUPES[i.produceId]?{...i,produceId:DUPES[i.produceId]}:i).map(i=>{const cat=CATALOGUE.find(c=>c.produceId&&c.produceId===i.produceId)||CATALOGUE.find(c=>norm(c.name)===norm(i.name));return {...i,aisle:AISLE_ORDER.includes(i.aisle)?i.aisle:(cat?.aisle||"Other"),subcategory:i.subcategory||cat?.subcategory||"Uncategorised",catalogueItemId:i.catalogueItemId||cat?.id||null,isFavourite:!!i.isFavourite};});
init();
})();
