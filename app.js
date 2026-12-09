const $ = id => document.getElementById(id);
let bags = [];
let editIndex = -1;

function parseCSV(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (quoted && c === '"' && n === '"') { field += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) { row.push(field); field = ""; }
    else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && n === '\n') i++;
      row.push(field); if (row.some(v => v !== "")) rows.push(row);
      row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const headers = rows.shift().map(h => h.replace(/^\uFEFF/, ""));
  return rows.map(cols => Object.fromEntries(headers.map((h, i) => [h, cols[i] || ""])))
    .map((b, i) => ({ id: i + 1, brand: b.brand, series: b.bag_name, colorway: b.colorway,
      year: b.year, speed: b.speed, break_in: b.break_in, stamp_type: b.stamp_type,
      value: b.value, status: b.status, notes: b.notes }));
}
function persist() { localStorage.setItem("bagvault", JSON.stringify(bags)); }
function clearForm() {
  ["brand","series","colorway","year","speed","break_in","stamp_type","value","notes"].forEach(id => $(id).value = "");
  $("status").value = "Owned"; editIndex = -1;
  $("formTitle").textContent = "Add Bag"; $("saveBtn").textContent = "Save Bag";
}
function render() {
  const q = $("search").value.toLowerCase();
  const filter = String($("filterStatus").value || "").trim();
  const visible = bags.map((b, i) => ({...b, _index:i, status:String(b.status || "").trim()})).filter(b =>
    (!filter || b.status === filter) &&
    Object.values(b).join(" ").toLowerCase().includes(q));
  const counts = bags.reduce((a,b) => (a[b.status]=(a[b.status]||0)+1,a), {});
  $("stats").innerHTML = [
    ["TOTAL SETS", bags.length, "in your vault"],
    ["OWNED", counts.Owned || 0, "in collection"],
    ["FOR SALE", counts["For Sale"] || 0, "active listings"],
    ["SOLD", counts.Sold || 0, "moved on"]
  ].map(([label, value, note], i) => `<div class="stat-card"><span>${label}</span><strong>${value}</strong><small>${note}</small><b class="stat-number">0${i+1}</b></div>`).join("");
  $("list").innerHTML = visible.map(b => `
    <article class="item">
      <div class="itemhead"><div><span class="item-brand">${escapeHTML(b.brand)}</span><strong>${escapeHTML(b.series)}</strong></div><span class="badge status-${escapeHTML(String(b.status).toLowerCase().replace(/[^a-z]+/g,"-"))}">${escapeHTML(b.status)}</span></div>
      <div class="meta">${[b.colorway,b.year,b.speed && "Speed "+b.speed,b.break_in && "Break-in: "+b.break_in,b.stamp_type].filter(Boolean).map(escapeHTML).join(" <span>·</span> ")}</div>
      ${b.value ? `<div class="value-line">EST. VALUE <strong>${escapeHTML(b.value)}</strong></div>` : ""}
      ${b.notes ? `<p class="meta note-text">${escapeHTML(b.notes)}</p>` : ""}
      <div class="actions"><button type="button" onclick="editBag(${b._index})">Edit details</button><button type="button" class="delete-btn" onclick="deleteBag(${b._index})">Delete</button></div>
    </article>`).join("") || "<p>No matching bags.</p>";
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function editBag(i) {
  const b = bags[i]; editIndex = i;
  ["brand","series","colorway","year","speed","break_in","stamp_type","value","status","notes"].forEach(id => $(id).value = b[id] || "");
  $("formTitle").textContent = "Edit Bag"; $("saveBtn").textContent = "Update Bag";
  window.scrollTo({top:0,behavior:"smooth"});
}
function deleteBag(i) {
  if (confirm("Delete this bag from your inventory?")) { bags.splice(i,1); persist(); render(); }
}
$("saveBtn").addEventListener("click", () => {
  const b = {};
  ["brand","series","colorway","year","speed","break_in","stamp_type","value","status","notes"].forEach(id => b[id] = $(id).value.trim());
  if (!b.brand || !b.series) { alert("Please enter a brand and bag name."); return; }
  if (editIndex >= 0) bags[editIndex] = {...bags[editIndex], ...b}; else bags.push({id:Date.now(), ...b});
  persist(); clearForm(); render();
});
$("search").addEventListener("input", render);
$("filterStatus").addEventListener("change", render);
$("filterStatus").addEventListener("input", render);

async function init() {
  const saved = localStorage.getItem("bagvault");
  if (saved) {
    try { bags = JSON.parse(saved); } catch { bags = []; }
  } else {
    try {
      const response = await fetch("inventory.csv");
      if (!response.ok) throw new Error("Inventory file could not be loaded");
      bags = parseCSV(await response.text()); persist();
    } catch (error) {
      console.error(error); bags = [];
      $("list").textContent = "Could not load inventory.csv. Please refresh or check the published site.";
    }
  }
  render();
}
init();
