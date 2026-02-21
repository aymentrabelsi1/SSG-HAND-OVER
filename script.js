/* Shift Handover (7–7) — FINAL — offline/localStorage */

const DEFAULT_STAFF = ["Aymen","Sunil","Chandra","Pratima","Henry","Laxman","Ramesh"];

// All items: Count + Condition (Good / Not Good / Missing)
const ITEMS = [
  { key: "logbook", label: "Log book" },

  { key: "keysLocker", label: "Keys locker" },
  { key: "otherKeys", label: "Other keys" }, // ✅ extra section

  { key: "landlinePhone", label: "Landline phone (device)" },
  { key: "mobilePhone", label: "Mobile phone" },
  { key: "mobileCharger", label: "Mobile charger" },
  { key: "powerExtension", label: "Power extension" },
  { key: "torch", label: "Torch" },
  { key: "button", label: "Button (security stick)" },
  { key: "tvScreen", label: "TV screen" },
  { key: "safeBox", label: "Safe box" },
  { key: "bloodPressure", label: "Blood pressure" },
  { key: "fan", label: "Fan" },
  { key: "beachPhone", label: "Beach phone" },
  { key: "housekeepingPhone", label: "Housekeeping phone" }
];

const LOST_FOUND_ITEM_PRESETS = [
  "Phone","Charger","Wallet","Keys","Sunglasses","Watch","Bag","Room key card","Money","Clothes","Earbuds","Other"
];
const LOST_FOUND_WHERE_PRESETS = [
  "Lobby","Beach","Restaurant","Toilet","Pool area","Corridor","Staff area","Outside","Other"
];

const STORAGE_KEY = "shift_handover_logs_final_v2";
const THEME_KEY = "shift_theme_v1";
const STAFF_KEY = "handover_staff_list_v1";

const DEFAULT_SHOW_LIMIT = 10;

// ===== DOM =====
const dateInput = document.getElementById("dateInput");
const timeInput = document.getElementById("timeInput");
const dayBtn = document.getElementById("dayBtn");
const nightBtn = document.getElementById("nightBtn");
const shiftPill = document.getElementById("shiftPill");
const outgoingSelect = document.getElementById("outgoingSelect");
const incomingSelect = document.getElementById("incomingSelect");
const handoverSentence = document.getElementById("handoverSentence");
const themeToggleBtn = document.getElementById("themeToggleBtn");

const itemsGrid = document.getElementById("itemsGrid");

const camWorkingSelect = document.getElementById("camWorkingSelect");
const camNotWorkingSelect = document.getElementById("camNotWorkingSelect");

const landlineNumber = document.getElementById("landlineNumber");
const landlineSeg = document.getElementById("landlineSeg");

const otherInPositionText = document.getElementById("otherInPositionText");

const lfItemNamePreset = document.getElementById("lfItemNamePreset");
const lfItemNameOther = document.getElementById("lfItemNameOther");
const lfWhere = document.getElementById("lfWhere");
const lfFoundBy = document.getElementById("lfFoundBy");
const lfTime = document.getElementById("lfTime");
const lfAddBtn = document.getElementById("lfAddBtn");
const lfList = document.getElementById("lfList");
const lostFoundCountButtons = document.getElementById("lostFoundCountButtons");

const saveBtn = document.getElementById("saveBtn");
const clearBtn = document.getElementById("clearBtn");
const printBtn = document.getElementById("printBtn");

// Saved Logs controls
const refreshLogsBtn = document.getElementById("refreshLogsBtn");
const toggleViewBtn = document.getElementById("toggleViewBtn");
const clearAllLogsBtn = document.getElementById("clearAllLogsBtn");
const savedLogsList = document.getElementById("savedLogsList");
const logsHint = document.getElementById("logsHint");

// Admin controls
const newStaffInput = document.getElementById("newStaffInput");
const addStaffBtn = document.getElementById("addStaffBtn");
const staffListUI = document.getElementById("staffListUI");
const resetStaffBtn = document.getElementById("resetStaffBtn");

// ===== Runtime data =====
let STAFF = [];

let state = {
  shift: "Day",
  items: {},                 // key -> {count:number, condition:string}
  camerasWorking: 0,
  camerasNotWorking: 0,
  landline: { number: "01", condition: "Good" }, // separate from "landlinePhone" item
  lostFound: { count: 0, items: [] },            // {count, items:[{name,where,foundBy,time}]}
  otherInPositionText: ""
};

let showAllLogs = false;

// ===== Helpers =====
function pad2(n){ return String(n).padStart(2,"0"); }
function todayISO(){
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
}
function nowTimeHHMM(){
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function escapeHTML(s){
  return String(s ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function cryptoRandomId(){
  return (self.crypto?.randomUUID?.() || `id_${Math.random().toString(16).slice(2)}_${Date.now()}`);
}
function normalizeName(name){
  return (name || "").trim().replace(/\s+/g, " ");
}

// ===== Theme =====
function applyTheme(theme){
  document.body.setAttribute("data-theme", theme);
  themeToggleBtn.textContent = (theme === "light") ? "Dark" : "Light";
  localStorage.setItem(THEME_KEY, theme);
}
function initTheme(){
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(saved);
  themeToggleBtn.addEventListener("click", () => {
    const current = document.body.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

// ===== Staff storage =====
function loadStaff(){
  try{
    const saved = JSON.parse(localStorage.getItem(STAFF_KEY) || "null");
    if(Array.isArray(saved) && saved.length) return saved;
  }catch{}
  return [...DEFAULT_STAFF];
}
function saveStaff(list){
  localStorage.setItem(STAFF_KEY, JSON.stringify(list));
}
function fillSelect(selectEl, values, placeholder){
  const current = selectEl.value;
  selectEl.innerHTML = "";

  const opt0 = document.createElement("option");
  opt0.value = "";
  opt0.textContent = placeholder;
  selectEl.appendChild(opt0);

  values.forEach(v => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    selectEl.appendChild(opt);
  });

  if(values.includes(current)) selectEl.value = current;
}
function setStaff(list){
  STAFF = (list || []).map(normalizeName).filter(Boolean);

  fillSelect(outgoingSelect, STAFF, "Select outgoing staff");
  fillSelect(incomingSelect, STAFF, "Select incoming staff");
  fillSelect(lfFoundBy, STAFF, "Found by (staff)");

  if(!STAFF.includes(outgoingSelect.value)) outgoingSelect.value = STAFF[0] ?? "";
  if(!STAFF.includes(incomingSelect.value)) incomingSelect.value = STAFF[1] ?? STAFF[0] ?? "";

  renderStaffListUI();
  updateSentence();
}
function renderStaffListUI(){
  staffListUI.innerHTML = "";
  if(STAFF.length === 0){
    staffListUI.innerHTML = `<div class="muted small">No staff added.</div>`;
    return;
  }

  STAFF.forEach(name => {
    const chip = document.createElement("div");
    chip.className = "staff-chip";

    const left = document.createElement("div");
    left.innerHTML = `<strong>${escapeHTML(name)}</strong>`;

    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "btn danger";
    rmBtn.textContent = "Remove";
    rmBtn.addEventListener("click", () => {
      const ok = confirm(`Remove ${name}?`);
      if(!ok) return;

      const updated = STAFF.filter(n => n !== name);
      saveStaff(updated);
      setStaff(updated);
    });

    chip.appendChild(left);
    chip.appendChild(rmBtn);
    staffListUI.appendChild(chip);
  });
}

// ===== Shift sentence =====
function setShift(shift){
  state.shift = shift;
  if(shift === "Day"){
    shiftPill.textContent = "Day Shift (07:00–19:00)";
    dayBtn.classList.add("primary");
    nightBtn.classList.remove("primary");
  }else{
    shiftPill.textContent = "Night Shift (19:00–07:00)";
    nightBtn.classList.add("primary");
    dayBtn.classList.remove("primary");
  }
  updateSentence();
}
function updateSentence(){
  const dateVal = dateInput.value || todayISO();
  const outgoing = outgoingSelect.value || "____";
  const incoming = incomingSelect.value || "____";
  const shiftFrom = state.shift === "Day" ? "Day" : "Night";
  const shiftTo = state.shift === "Day" ? "Night" : "Day";
  handoverSentence.textContent =
    `I, ${shiftFrom} shift S/O ${outgoing} handover to ${shiftTo} shift S/O ${incoming}, below listed (${dateVal}).`;
}

// ===== Segmented buttons =====
function createSeg(container, options, initialValue, onChange){
  container.innerHTML = "";
  const buttons = [];

  options.forEach(val => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "seg-btn";
    b.textContent = val;
    b.addEventListener("click", () => {
      setActive(val);
      onChange(val);
    });
    container.appendChild(b);
    buttons.push({ val, b });
  });

  function setActive(activeVal){
    buttons.forEach(x => x.b.classList.toggle("active", x.val === activeVal));
  }

  setActive(initialValue);
  return { setActive };
}

function fillNumberSelect(selectEl, min, max, selected){
  selectEl.innerHTML = "";
  for(let i=min; i<=max; i++){
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = String(i);
    selectEl.appendChild(opt);
  }
  selectEl.value = String(selected ?? min);
}

// ===== Items grid =====
function renderItems(){
  itemsGrid.innerHTML = "";

  ITEMS.forEach(item => {
    if(!state.items[item.key]){
      state.items[item.key] = { count: 0, condition: "Good" };
    }

    const wrap = document.createElement("div");
    wrap.className = "item";

    const title = document.createElement("div");
    title.className = "item-title";
    title.innerHTML = `<strong>${item.label}</strong><span>Count + Condition</span>`;
    wrap.appendChild(title);

    const row = document.createElement("div");
    row.className = "grid2";

    // count dropdown 0–20
    const left = document.createElement("div");
    left.innerHTML = `<div class="field-label">Count</div>`;
    const sel = document.createElement("select");
    sel.className = "select";
    for(let i=0;i<=20;i++){
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = String(i);
      sel.appendChild(opt);
    }
    sel.value = String(state.items[item.key].count ?? 0);
    sel.addEventListener("change", () => {
      state.items[item.key].count = Number(sel.value);
    });
    left.appendChild(sel);

    // condition buttons
    const right = document.createElement("div");
    right.innerHTML = `<div class="field-label">Condition</div>`;
    const seg = document.createElement("div");
    seg.className = "seg";
    right.appendChild(seg);

    createSeg(
      seg,
      ["Good","Not Good","Missing"],
      state.items[item.key].condition || "Good",
      (val) => { state.items[item.key].condition = val; }
    );

    row.appendChild(left);
    row.appendChild(right);
    wrap.appendChild(row);

    itemsGrid.appendChild(wrap);
  });
}

// ===== Lost & Found =====
function renderCountButtons(container, min=0, max=20){
  container.innerHTML = "";
  for(let n=min; n<=max; n++){
    const b = document.createElement("button");
    b.type = "button";
    b.className = "count-btn";
    b.textContent = n;
    b.addEventListener("click", () => {
      state.lostFound.count = n;
      updateCountUI(container, n);
    });
    container.appendChild(b);
  }
  updateCountUI(container, state.lostFound.count);
}
function updateCountUI(container, activeNumber){
  container.querySelectorAll(".count-btn").forEach(btn => {
    btn.classList.toggle("active", Number(btn.textContent) === activeNumber);
  });
}

function addLostFoundItem(){
  const preset = lfItemNamePreset.value;
  const otherName = (lfItemNameOther.value || "").trim();
  let name = preset || otherName;

  if(!name){
    alert("Select an item name preset or type a name.");
    return;
  }
  if(name === "Other" && otherName) name = otherName;

  const where = lfWhere.value || "Unknown";
  const foundBy = lfFoundBy.value || "Unknown";
  const time = lfTime.value || nowTimeHHMM();

  state.lostFound.items.push({ name, where, foundBy, time });

  // Keep count in sync if user didn't select it
  state.lostFound.count = state.lostFound.items.length;
  updateCountUI(lostFoundCountButtons, state.lostFound.count);

  lfItemNamePreset.value = "";
  lfItemNameOther.value = "";
  lfWhere.value = "";
  lfFoundBy.value = "";
  lfTime.value = nowTimeHHMM();

  renderLostFoundList();
}

function renderLostFoundList(){
  lfList.innerHTML = "";
  if(state.lostFound.items.length === 0){
    lfList.innerHTML = `<div class="muted small">No lost &amp; found items added.</div>`;
    return;
  }

  state.lostFound.items.forEach((it, idx) => {
    const row = document.createElement("div");
    row.className = "lf-row";

    const left = document.createElement("div");
    left.innerHTML = `
      <div><strong>${escapeHTML(it.name)}</strong></div>
      <div class="meta">Where: ${escapeHTML(it.where)} • Found by: ${escapeHTML(it.foundBy)} • Time: ${escapeHTML(it.time)}</div>
    `;

    const right = document.createElement("div");
    right.className = "rm";
    const rmBtn = document.createElement("button");
    rmBtn.className = "btn danger";
    rmBtn.type = "button";
    rmBtn.textContent = "Remove";
    rmBtn.addEventListener("click", () => {
      state.lostFound.items.splice(idx, 1);
      state.lostFound.count = state.lostFound.items.length;
      updateCountUI(lostFoundCountButtons, state.lostFound.count);
      renderLostFoundList();
    });

    right.appendChild(rmBtn);
    row.appendChild(left);
    row.appendChild(right);
    lfList.appendChild(row);
  });
}

// ===== Logs storage =====
function loadLogs(){
  try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch{ return []; }
}
function saveLogs(logs){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}
function deleteLog(id){
  const ok = confirm("Delete this saved log?");
  if(!ok) return;
  const logs = loadLogs().filter(x => x.id !== id);
  saveLogs(logs);
  renderSavedLogs();
}
function clearAllLogs(){
  const ok = confirm("Delete ALL logs on this browser?");
  if(!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  renderSavedLogs();
}

function collectForm(){
  return {
    id: cryptoRandomId(),
    createdAtISO: new Date().toISOString(),
    date: dateInput.value || todayISO(),
    time: timeInput.value || nowTimeHHMM(),
    shift: state.shift,
    outgoing: outgoingSelect.value || "",
    incoming: incomingSelect.value || "",
    sentence: handoverSentence.textContent || "",
    items: JSON.parse(JSON.stringify(state.items)),
    cameras: { working: state.camerasWorking, notWorking: state.camerasNotWorking },
    landline: {
      number: landlineNumber.value || "01",
      condition: state.landline.condition || "Good"
    },
    lostFound: {
      count: Number(state.lostFound.count ?? 0),
      items: [...(state.lostFound.items || [])]
    },
    otherInPositionText: (state.otherInPositionText || "").trim()
  };
}

function saveLog(){
  const data = collectForm();
  if(!data.outgoing || !data.incoming){
    alert("Please select outgoing and incoming staff.");
    return;
  }

  const logs = loadLogs();
  logs.unshift(data);
  saveLogs(logs);

  alert("Saved!");
  renderSavedLogs();
  savedLogsList.scrollIntoView({ behavior: "smooth", block: "start" });
}

function clearForm(){
  state.shift = "Day";
  state.items = {};
  state.camerasWorking = 0;
  state.camerasNotWorking = 0;
  state.landline = { number: "01", condition: "Good" };
  state.lostFound = { count: 0, items: [] };
  state.otherInPositionText = "";

  dateInput.value = todayISO();
  timeInput.value = nowTimeHHMM();

  outgoingSelect.value = STAFF[0] ?? "";
  incomingSelect.value = STAFF[1] ?? STAFF[0] ?? "";

  setShift("Day");
  renderItems();

  fillNumberSelect(camWorkingSelect, 0, 64, 0);
  fillNumberSelect(camNotWorkingSelect, 0, 64, 0);

  landlineNumber.value = "01";
  createSeg(landlineSeg, ["Good","Not Good","N/A"], "Good", (v) => state.landline.condition = v);

  renderCountButtons(lostFoundCountButtons, 0, 20);
  renderLostFoundList();

  otherInPositionText.value = "";
  updateSentence();
}

// ===== Report output (table) =====
function conditionBadge(cond){
  return `<span class="badge">${escapeHTML(cond || "")}</span>`;
}

function buildItemsTableHTML(itemsObj){
  let rows = "";
  for(const it of ITEMS){
    const v = itemsObj?.[it.key];
    if(!v) continue;
    rows += `
      <tr>
        <td>${escapeHTML(it.label)}</td>
        <td>${Number(v.count ?? 0)}</td>
        <td>${conditionBadge(v.condition)}</td>
      </tr>`;
  }

  return `
    <div class="report">
      <table class="report-table">
        <thead>
          <tr>
            <th style="width:55%;">Item</th>
            <th style="width:15%;">Count</th>
            <th style="width:30%;">Condition</th>
          </tr>
        </thead>
        <tbody>
          ${rows || `<tr><td colspan="3" class="mini">No items recorded.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

function buildLostFoundHTML(lostFound){
  const count = Number(lostFound?.count ?? 0);
  const list = Array.isArray(lostFound?.items) ? lostFound.items : [];

  let rows = "";
  list.forEach((it, idx) => {
    rows += `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHTML(it.name || "")}</td>
        <td>${escapeHTML(it.where || "")}</td>
        <td>${escapeHTML(it.foundBy || "")}</td>
        <td>${escapeHTML(it.time || "")}</td>
      </tr>
    `;
  });

  return `
    <div style="margin-top:12px;">
      <div class="mini"><strong>Lost & Found count:</strong> ${count}</div>
      <div class="report" style="margin-top:8px;">
        <table class="report-table">
          <thead>
            <tr>
              <th style="width:8%;">#</th>
              <th style="width:30%;">Item</th>
              <th style="width:22%;">Where</th>
              <th style="width:22%;">Found by</th>
              <th style="width:18%;">Time</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `<tr><td colspan="5" class="mini">No lost & found items added.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderSavedLogs(){
  const logs = loadLogs();
  savedLogsList.innerHTML = "";

  if(logs.length === 0){
    savedLogsList.innerHTML = `<div class="muted small">No saved logs yet.</div>`;
    logsHint.textContent = "";
    return;
  }

  const visibleLogs = showAllLogs ? logs : logs.slice(0, DEFAULT_SHOW_LIMIT);

  logsHint.textContent = showAllLogs
    ? `Showing ALL logs (${logs.length}).`
    : `Showing latest ${Math.min(DEFAULT_SHOW_LIMIT, logs.length)} logs (total saved: ${logs.length}).`;

  visibleLogs.forEach(log => {
    const card = document.createElement("div");
    card.className = "hist-card";

    const top = document.createElement("div");
    top.className = "top";

    const left = document.createElement("div");
    left.innerHTML = `
      <div><strong>${escapeHTML(log.date)} ${escapeHTML(log.time)}</strong> • ${escapeHTML(log.shift)} Shift</div>
      <div class="muted small">From: ${escapeHTML(log.outgoing)} → To: ${escapeHTML(log.incoming)}</div>
      <div class="muted small">${escapeHTML(log.sentence)}</div>
      <div class="muted small">
        Cameras: ${log.cameras?.working ?? 0} working / ${log.cameras?.notWorking ?? 0} not working
        • Landline: ${escapeHTML(log.landline?.number ?? "01")} (${escapeHTML(log.landline?.condition ?? "Good")})
      </div>
      ${log.otherInPositionText ? `<div class="muted small"><strong>Other in position:</strong> ${escapeHTML(log.otherInPositionText)}</div>` : ""}
    `;

    const right = document.createElement("div");
    right.style.display = "flex";
    right.style.gap = "10px";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteLog(log.id));

    right.appendChild(delBtn);

    top.appendChild(left);
    top.appendChild(right);
    card.appendChild(top);

    // Items table
    const itemsWrap = document.createElement("div");
    itemsWrap.innerHTML = buildItemsTableHTML(log.items || {});
    card.appendChild(itemsWrap);

    // Lost & Found table
    const lfWrap = document.createElement("div");
    lfWrap.innerHTML = buildLostFoundHTML(log.lostFound || {});
    card.appendChild(lfWrap);

    savedLogsList.appendChild(card);
  });
}

// ===== Init =====
(function init(){
  initTheme();

  // Staff list (editable)
  setStaff(loadStaff());

  dateInput.value = todayISO();
  timeInput.value = nowTimeHHMM();

  // shifts
  dayBtn.addEventListener("click", () => setShift("Day"));
  nightBtn.addEventListener("click", () => setShift("Night"));

  dateInput.addEventListener("change", updateSentence);
  outgoingSelect.addEventListener("change", updateSentence);
  incomingSelect.addEventListener("change", updateSentence);

  // other in position
  otherInPositionText.addEventListener("input", () => {
    state.otherInPositionText = otherInPositionText.value;
  });

  // items
  renderItems();

  // cameras
  fillNumberSelect(camWorkingSelect, 0, 64, 0);
  fillNumberSelect(camNotWorkingSelect, 0, 64, 0);
  camWorkingSelect.addEventListener("change", () => state.camerasWorking = Number(camWorkingSelect.value));
  camNotWorkingSelect.addEventListener("change", () => state.camerasNotWorking = Number(camNotWorkingSelect.value));

  // landline
  landlineNumber.value = "01";
  landlineNumber.addEventListener("change", () => state.landline.number = landlineNumber.value);
  createSeg(landlineSeg, ["Good","Not Good","N/A"], "Good", (v) => state.landline.condition = v);

  // lost & found presets
  fillSelect(lfItemNamePreset, LOST_FOUND_ITEM_PRESETS, "Item name (preset)");
  fillSelect(lfWhere, LOST_FOUND_WHERE_PRESETS, "Where found");
  lfTime.value = nowTimeHHMM();

  lfAddBtn.addEventListener("click", addLostFoundItem);
  renderCountButtons(lostFoundCountButtons, 0, 20);
  renderLostFoundList();

  // main buttons
  saveBtn.addEventListener("click", saveLog);
  clearBtn.addEventListener("click", clearForm);
  printBtn.addEventListener("click", () => window.print());

  // saved logs controls
  refreshLogsBtn.addEventListener("click", renderSavedLogs);
  clearAllLogsBtn.addEventListener("click", clearAllLogs);
  toggleViewBtn.addEventListener("click", () => {
    showAllLogs = !showAllLogs;
    toggleViewBtn.textContent = showAllLogs ? "Show Latest 10" : "Show All";
    renderSavedLogs();
  });

  // admin controls
  addStaffBtn.addEventListener("click", () => {
    const name = normalizeName(newStaffInput.value);
    if(!name) return;

    const exists = STAFF.some(n => n.toLowerCase() === name.toLowerCase());
    if(exists){
      alert("This staff name already exists.");
      return;
    }

    const updated = [...STAFF, name];
    saveStaff(updated);
    setStaff(updated);

    newStaffInput.value = "";
    newStaffInput.focus();
  });

  resetStaffBtn.addEventListener("click", () => {
    const ok = confirm("Reset staff list to default names?");
    if(!ok) return;
    saveStaff(DEFAULT_STAFF);
    setStaff(DEFAULT_STAFF);
  });

  // start
  setShift("Day");
  updateSentence();
  renderSavedLogs();
})();