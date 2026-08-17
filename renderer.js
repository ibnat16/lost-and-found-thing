let data = { items: [], claims: [] };

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

async function loadData() {
  data = await window.campusFind.getData();
  renderDashboard();
  renderItems();
  renderClaims();
  renderAdmin();
}

function showPage(page) {
  $$(".page").forEach(x => x.classList.remove("active"));
  $("#" + page).classList.add("active");
  $$(".nav-btn").forEach(x => x.classList.toggle("active", x.dataset.page === page));

  const titles = {
    dashboard:["Dashboard","Find what was lost. Return what was found."],
    "report-lost":["Report Lost Item","Create a new lost-item report."],
    "report-found":["Report Found Item","Create a new found-item report."],
    items:["Browse Items","Search and filter campus reports."],
    claims:["Claims","Track your submitted claim requests."],
    admin:["Admin Panel","Manage reports and claims."]
  };
  $("#page-title").textContent = titles[page][0];
  $("#page-subtitle").textContent = titles[page][1];
}

$$(".nav-btn").forEach(btn => btn.addEventListener("click",()=>showPage(btn.dataset.page)));
$$("[data-page-link]").forEach(btn => btn.addEventListener("click",()=>showPage(btn.dataset.pageLink)));
$("#quick-report").addEventListener("click",()=>showPage("report-lost"));

function renderDashboard() {
  const lost=data.items.filter(x=>x.type==="Lost").length;
  const found=data.items.filter(x=>x.type==="Found").length;
  const claimed=data.items.filter(x=>x.status==="Claimed").length;
  const pending=data.claims.filter(x=>x.status==="Pending").length;
  $("#lost-count").textContent=lost;
  $("#found-count").textContent=found;
  $("#claimed-count").textContent=claimed;
  $("#pending-count").textContent=pending;

  $("#recent-items").innerHTML=data.items.slice(0,6).map(card).join("") || empty("No reports yet.");
}

function card(item) {
  return `<div class="item-card">
    <span class="badge ${item.type.toLowerCase()}">${item.type}</span>
    ${item.status==="Claimed"?'<span class="badge claimed">CLAIMED</span>':''}
    <h3>${esc(item.name)}</h3>
    <p>📍 ${esc(item.location)}</p>
    <p>📅 ${esc(item.date)}</p>
    <p>${esc(item.description)}</p>
    <div class="item-actions">
      <button class="small-btn" onclick="details(${item.id})">View Details</button>
      ${item.status!=="Claimed"?`<button class="small-btn" onclick="claim(${item.id})">Claim</button>`:""}
    </div>
  </div>`;
}

function renderItems() {
  const q=($("#search").value||"").toLowerCase();
  const type=$("#type-filter").value;
  const cat=$("#category-filter").value;
  const loc=($("#location-filter").value||"").toLowerCase();

  const filtered=data.items.filter(x =>
    (!q || [x.name,x.description,x.location].join(" ").toLowerCase().includes(q)) &&
    (type==="All" || x.type===type) &&
    (cat==="All" || x.category===cat) &&
    (!loc || x.location.toLowerCase().includes(loc))
  );
  $("#all-items").innerHTML=filtered.map(card).join("") || empty("No matching items found.");
}

["search","type-filter","category-filter","location-filter"].forEach(id=>$("#"+id).addEventListener("input",renderItems));

function details(id) {
  const x=data.items.find(i=>i.id===id);
  $("#modal-content").innerHTML=`
    <h2>${esc(x.name)}</h2>
    <p><b>Type:</b> ${x.type}</p>
    <p><b>Category:</b> ${esc(x.category)}</p>
    <p><b>Location:</b> ${esc(x.location)}</p>
    <p><b>Date:</b> ${esc(x.date)}</p>
    <p><b>Contact:</b> ${esc(x.contact)}</p>
    <p><b>Status:</b> ${x.status}</p>
    <p><b>Description:</b><br>${esc(x.description)}</p>
    ${x.status!=="Claimed"?`<button class="primary" onclick="claim(${x.id})">Claim This Item</button>`:""}
  `;
  openModal();
}

function claim(id) {
  const x=data.items.find(i=>i.id===id);
  $("#modal-content").innerHTML=`
    <h2>Claim ${esc(x.name)}</h2>
    <form id="claim-form">
      <label>Your Name<input name="claimantName" required></label>
      <label>Your Email<input name="claimantEmail" type="email" required></label>
      <label>Proof / Message<textarea name="message" placeholder="Give information that proves the item belongs to you."></textarea></label>
      <button class="primary" type="submit">Submit Claim</button>
    </form>`;
  $("#claim-form").addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    const res=await window.campusFind.claimItem({
      itemId:id, claimantName:f.get("claimantName"), claimantEmail:f.get("claimantEmail"), message:f.get("message")
    });
    alert(res.ok?"Claim submitted successfully!":"Could not submit claim.");
    closeModal(); await loadData(); showPage("claims");
  });
  openModal();
}

["lost-form","found-form"].forEach(id=>{
  $("#"+id).addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    await window.campusFind.addItem({
      type:e.target.dataset.type,
      name:f.get("name"), category:f.get("category"), description:f.get("description"),
      location:f.get("location"), date:f.get("date"), contact:f.get("contact")
    });
    e.target.reset();
    alert("Report submitted successfully!");
    await loadData(); showPage("items");
  });
});

function renderClaims() {
  $("#claims-list").innerHTML=data.claims.length ? data.claims.map(c=>{
    const item=data.items.find(x=>x.id===c.itemId);
    return `<div class="claim-row"><div><b>${esc(item?.name||"Deleted Item")}</b><p class="muted">${esc(c.claimantName)} · ${esc(c.claimantEmail)}</p><small>${esc(c.message)}</small></div><span class="status ${c.status.toLowerCase()}">${c.status}</span></div>`;
  }).join("") : empty("No claim requests yet.");
}

function renderAdmin() {
  $("#admin-items").innerHTML=data.items.length ? data.items.map(x=>`
    <div class="admin-row">
      <div><b>#${x.id} ${esc(x.name)}</b><div class="muted">${x.type} · ${esc(x.location)} · ${x.status}</div></div>
      <div class="actions"><button class="small-btn" onclick="details(${x.id})">View</button>${x.status!=="Claimed"?`<button class="small-btn" onclick="claim(${x.id})">Claim</button>`:""}<button class="small-btn" onclick="deleteItem(${x.id})">Delete</button></div>
    </div>`).join("") : empty("No reports.");

  $("#admin-claims").innerHTML=data.claims.length ? data.claims.map(c=>`
    <div class="admin-row">
      <div><b>Claim #${c.id}</b><div class="muted">${esc(c.claimantName)} · Item #${c.itemId}</div></div>
      <div class="actions">
        <span class="status ${c.status.toLowerCase()}">${c.status}</span>
        ${c.status==="Pending"?`<button class="small-btn" onclick="updateClaim(${c.id},'Approved')">Approve</button><button class="small-btn" onclick="updateClaim(${c.id},'Rejected')">Reject</button>`:""}
      </div>
    </div>`).join("") : empty("No claims.");
}

async function updateClaim(id,status) {
  await window.campusFind.updateClaim({claimId:id,status});
  await loadData();
}

async function deleteItem(id) {
  if(confirm("Delete this report?")) {
    await window.campusFind.deleteItem(id);
    await loadData();
  }
}

$("#reset-data").addEventListener("click",async()=>{
  if(confirm("Reset all demo data?")) { await window.campusFind.resetData(); await loadData(); }
});

$("#close-modal").addEventListener("click",closeModal);
$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal()});
function openModal(){ $("#modal").classList.remove("hidden"); }
function closeModal(){ $("#modal").classList.add("hidden"); }
function empty(text){return `<div class="muted" style="padding:30px;text-align:center">${text}</div>`}
function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}

loadData();
