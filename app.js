const $ = id => document.getElementById(id);
let bags = [], editIndex = -1, activeView = "dashboard";
const fields = ["brand","series","colorway","year","speed","break_in","stamp_type","status","notes"];
function parseCSV(text) {
  const rows=[]; let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(quoted&&c==='"'&&n==='"'){field+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===','&&!quoted){row.push(field);field="";}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&n==='\n')i++;row.push(field);if(row.some(v=>v!==""))rows.push(row);row=[];field="";}else field+=c;}
  if(field||row.length){row.push(field);rows.push(row);}const headers=rows.shift().map(h=>h.replace(/^\uFEFF/,""));
  return rows.map((cols,i)=>{const b=Object.fromEntries(headers.map((h,j)=>[h,cols[j]||""]));return{id:i+1,brand:b.brand,series:b.bag_name,colorway:b.colorway,year:b.year,speed:b.speed,break_in:b.break_in,stamp_type:b.stamp_type,value:b.value,status:b.status,notes:b.notes};});
}
function persist(){localStorage.setItem("bagvault",JSON.stringify(bags));}
function money(n){return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n);}
function escapeHTML(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function counts(){return bags.reduce((a,b)=>{const s=String(b.status||"").trim();a[s]=(a[s]||0)+1;return a;},{})}
function bagCard(b,i){return `<article class="bag-item"><div class="bag-thumb"><span>${escapeHTML((b.brand||"B").slice(0,1))}</span><i></i></div><div class="bag-info"><span class="item-brand">${escapeHTML(b.brand)}</span><strong>${escapeHTML(b.series)}</strong><div class="meta">${[b.colorway,b.year,b.speed&&"Speed "+b.speed,b.stamp_type].filter(Boolean).map(escapeHTML).join(" · ")}</div></div><div class="bag-side"><span class="badge status-${escapeHTML(String(b.status).toLowerCase().replace(/[^a-z]+/g,"-"))}">${escapeHTML(b.status)}</span><div class="actions"><button type="button" onclick="editBag(${i})">Edit</button><button type="button" class="delete-btn" onclick="deleteBag(${i})">Delete</button></div></div></article>`;}
function renderDashboard(){
 const c=counts(), owned=c.Owned||0, sale=c["For Sale"]||0, sold=c.Sold||0;
 $("stats").innerHTML=[[bags.length,"TOTAL BAGS","In your vault","total"],[owned,"OWNED","In your collection","owned"],[sale,"FOR SALE","Active listings","sale"],[sold,"SOLD","Completed sales","sold"]].map(([v,l,n,k])=>`<article class="stat-card stat-${k}"><span>${l}</span><strong>${v}</strong><small>${n}</small><b class="stat-watermark">${k==="total"?"BV":k==="owned"?"▦":k==="sale"?"↗":"✓"}</b></article>`).join("");
 const uniqueCount=key=>new Set(bags.map(b=>String(b[key]||"").trim()).filter(Boolean)).size;
 $("brandCount").textContent=uniqueCount("brand");$("styleCount").textContent=uniqueCount("series");$("stampCount").textContent=uniqueCount("stamp_type");
 const total=bags.length||1;
 $("statusBreakdown").innerHTML=[["Owned",owned,"#00D1B2"],["For Sale",sale,"#2962FF"],["Sold",sold,"#8A2BE2"],["Discarded",c.Discarded||0,"#687080"]].map(([label,n,color])=>`<div class="break-row"><div><span>${label}</span><strong>${n}</strong></div><div class="break-track"><i style="width:${n/total*100}%;background:${color}"></i></div></div>`).join("");
 $("recentList").innerHTML=bags.slice(-4).reverse().map(b=>bagCard(b,bags.indexOf(b))).join("")||'<p class="empty">Your newest bags will show up here.</p>';
}
function renderLists(){
 const q=$("search").value.toLowerCase(), filter=$("filterStatus").value;
 const clear=$("clearFilters");if(clear)clear.hidden=!(q.trim()||filter);
 const matches=bags.map((b,i)=>({...b,_index:i})).filter(b=>(!filter||b.status===filter)&&Object.values(b).join(" ").toLowerCase().includes(q));
 $("list").innerHTML=matches.map(b=>bagCard(b,b._index)).join("")||'<p class="empty">No matching bags. Try changing your search or filter.</p>';
 const sale=bags.map((b,i)=>({...b,_index:i})).filter(b=>b.status==="For Sale");
 $("forSaleList").innerHTML=sale.map(b=>bagCard(b,b._index)).join("")||'<p class="empty">No bags currently listed for sale.</p>';
 const sold=bags.map((b,i)=>({...b,_index:i})).filter(b=>b.status==="Sold").reverse();
 $("salesList").innerHTML=sold.map(b=>bagCard(b,b._index)).join("")||'<p class="empty">No sold bags in your history yet.</p>';
}
function render(){renderDashboard();renderLists();}
function showView(view){activeView=view;["dashboard","collection","for-sale","sales"].forEach(v=>{const el=$(v==="dashboard"?"dashboardPage":v==="collection"?"collectionPage":v==="for-sale"?"forSalePage":"salesPage");el.hidden=v!==view;});document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("formPanel").hidden=true;window.scrollTo({top:0,behavior:"smooth"});}
function openForm(index=-1){editIndex=index;const b=index>=0?bags[index]:{};fields.forEach(id=>$(id).value=b[id]||"");$("status").value=b.status||"Owned";$("formTitle").textContent=index>=0?"Edit bag":"Add a bag";$("saveBtn").textContent=index>=0?"Save changes":"Save bag to collection";$("formPanel").hidden=false;$("formPanel").scrollIntoView({behavior:"smooth",block:"start"});}
function closeForm(){$("formPanel").hidden=true;editIndex=-1;}
function editBag(i){showView("collection");openForm(i);}
function deleteBag(i){if(confirm("Delete this bag from your inventory?")){bags.splice(i,1);persist();render();}}
$("saveBtn").addEventListener("click",()=>{const b={};fields.forEach(id=>b[id]=$(id).value.trim());if(!b.brand||!b.series){alert("Please enter a brand and bag name.");return;}if(editIndex>=0)bags[editIndex]={...bags[editIndex],...b};else bags.push({id:Date.now(),...b});persist();closeForm();render();showView("collection");});
$("search").addEventListener("input",renderLists);$("filterStatus").addEventListener("change",renderLists);$("clearFilters").addEventListener("click",()=>{$("search").value="";$("filterStatus").value="";renderLists();$("search").focus();});
document.querySelectorAll("[data-view]").forEach(el=>el.addEventListener("click",()=>showView(el.dataset.view)));
["topAdd","quickAdd","collectionAdd","saleAdd"].forEach(id=>$(id).addEventListener("click",()=>openForm()));
$("closeForm").addEventListener("click",closeForm);
async function init(){const saved=localStorage.getItem("bagvault");if(saved){try{bags=JSON.parse(saved);}catch{bags=[];}}else{try{const r=await fetch("inventory.csv");if(!r.ok)throw new Error("Inventory unavailable");bags=parseCSV(await r.text());persist();}catch(e){console.error(e);}}render();showView("dashboard");}
init();