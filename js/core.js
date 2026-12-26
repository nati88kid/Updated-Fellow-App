// ==========================================
// 1. FIREBASE & BACKEND CONFIGURATION
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyC3R8uqfkiAn_W35vk85PEuQ1yYtLHJXeE",
  authDomain: "ethiopian-fellowship-cr.firebaseapp.com",
  projectId: "ethiopian-fellowship-cr",
  storageBucket: "ethiopian-fellowship-cr.firebasestorage.app",
  messagingSenderId: "764367575772",
  appId: "1:764367575772:web:5449ade8df3d3d8c623219",
  measurementId: "G-R6PW6QDRK3"
};
firebase.initializeApp(firebaseConfig);

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxFfgiyQHNMXenOboPjlhnNSVkm5MR0pyH_OoXMW5QVeoDpEK-6g95Hts8wvq_sqYzj/exec";

// ==========================================
// 2. SHARED APP STATE
// ==========================================
const _today = new Date();
const CURRENT_MONTH_STR = _today.getFullYear() + "-" + String(_today.getMonth() + 1).padStart(2, "0");

let ADMIN_EMAILS = ["ethiochristians.czech@gmail.com"];
let currentUserEmail = "";
window.isGuestMode = false;

let appData = {
  members: [],
  payments: [],
  expenses: [],
  gives: [],
  groups: [],
  ministries: [],
  programs: [],
  campaigns: [],
  campaignPayments: [],
  gallery: []
};

// ==========================================
// 3. DATE, MODAL & STATUS HELPERS
// ==========================================
function formatCustomDate(dateString) {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[d.getMonth()]}-${String(d.getDate()).padStart(2, '0')}-${d.getFullYear()}`;
}

function cleanMonthString(val) {
  let s = String(val || "").trim();
  if (s.includes('T')) {
    let d = new Date(s);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return s;
}

function formatMonthText(yyyyMM) {
  let safeStr = cleanMonthString(yyyyMM);
  if (!safeStr || !safeStr.includes('-')) return safeStr || "Unknown";
  const [y, m] = safeStr.split('-');
  const d = new Date(parseInt(y), parseInt(m) - 1);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[d.getMonth()]}-${y}`;
}

function closeModal(type) {
  document.getElementById(`${type}-modal`).classList.add('hidden');
}

let pendingAction = null;

function confirmAction(message, actionCallback) {
  document.getElementById('confirm-msg').innerHTML = message;
  pendingAction = actionCallback;
  document.getElementById('confirm-modal').classList.remove('hidden');
}

function closeConfirmModal() {
  document.getElementById('confirm-modal').classList.add('hidden');
  pendingAction = null;
}

const confirmYesBtn = document.getElementById('btn-confirm-yes');
if (confirmYesBtn) {
  confirmYesBtn.onclick = function() {
    if (pendingAction) pendingAction();
    closeConfirmModal();
  };
}

function setStatus(msg, isError = false, isLoading = false) {
  const el = document.getElementById('sync-status');
  if (!el) return;
  if (isLoading) el.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-blue-400"></i> ${msg}`;
  else if (isError) el.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-red-400"></i> ${msg}`;
  else el.innerHTML = `<i class="fa-solid fa-check text-green-400"></i> ${msg}`;
}

// ==========================================
// 4. GOOGLE SHEETS API & SYNC ENGINE
// ==========================================
function apiCall(action, params = {}) {
  setStatus("Syncing...", false, true);

  const loader = document.getElementById('global-loading-screen');
  if (loader) loader.classList.remove('hidden');

  return new Promise((resolve) => {
    const cbName = 'jsonp_' + Date.now() + '_' + Math.round(Math.random() * 1e6);
    const script = document.createElement('script');
    let done = false;

    const cleanup = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      delete window[cbName];
      if (script.parentNode) script.parentNode.removeChild(script);
      if (loader) loader.classList.add('hidden');
    };

    window[cbName] = (data) => {
      cleanup();
      setStatus("Synced with Google Sheet");
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      setStatus("Network error", true);
      resolve({ ok: false, error: "Network error" });
    };

    const timer = setTimeout(() => {
      cleanup();
      setStatus("Timed out", true);
      resolve({ ok: false, error: "Request timed out" });
    }, 30000);

    let url = `${SCRIPT_URL}?action=${encodeURIComponent(action)}&callback=${cbName}`;
    for (const key in params) url += `&${key}=${encodeURIComponent(params[key])}`;

    script.src = url;
    document.body.appendChild(script);
  });
}

async function loadAllData() {
  const res = await apiCall('getAll');

  if (res && res.ok) {
    appData = {
      members: res.members || [],
      payments: res.payments || [],
      expenses: res.expenses || [],
      gives: res.gives || [],
      groups: res.groups || [],
      ministries: res.ministries || [],
      programs: res.programs || [],
      campaigns: res.campaigns || [],
      campaignPayments: res.campaignPayments || [],
      gallery: res.gallery || []
    };

    appData.members.sort((a, b) => String(a.FullName || "").localeCompare(String(b.FullName || "")));

    // Dynamic Admin assigner based on Role column
    ADMIN_EMAILS = ["ethiochristians.czech@gmail.com"];
    appData.members.forEach(m => {
      if (String(m.Role) === "Admin" && m.Email) {
        ADMIN_EMAILS.push(String(m.Email).trim().toLowerCase());
      }
    });

    renderAll();
    applySecurityRules();

    if (res.version) setStatus("Synced - " + res.version);
    else setStatus("Synced with Google Sheet");
  } else {
    setStatus("Sync error, please check connection.", true);
    document.getElementById('sync-error-msg').innerText = res ? res.error : "Network request timed out. Please try again.";
    document.getElementById('sync-error-modal').classList.remove('hidden');
  }
}

function renderAll() {
  try {
    renderMembersTab();
    renderPayTab();
    renderGiveTab();
    renderReportsTab();
    renderBalanceTab();
    renderGroupsTab();
    renderMinistriesTab();
    renderProgramsTab();
    renderGallery();
    renderCampaignsTab();
    renderUpcomingWidget();
  } catch (error) {
    console.error(error);
    setStatus("UI Error: " + error.message, true);
  }
}

// ==========================================
// 5. NAVIGATION
// ==========================================
function goHome() {
  const campView = document.getElementById('campaigns-collection-view');
  if (campView && !campView.classList.contains('hidden')) {
    closeCampaignCollection();
    return;
  }

  let activeTab = "";
  document.querySelectorAll('.tab-content').forEach(e => {
    if (e.classList.contains('active')) activeTab = e.id;
  });

  const adminTools = [
    'tab-members', 'tab-contribution', 'tab-give', 'tab-reports',
    'tab-balance', 'tab-campaigns', 'tab-groups', 'tab-ministries',
    'tab-programs', 'tab-announcements'
  ];

  if (ADMIN_EMAILS.includes(currentUserEmail) && adminTools.includes(activeTab)) {
    openAppSection('admin-portal');
  } else {
    forceHome();
  }
}

function forceHome() {
  document.getElementById('bottom-nav-bar').style.display = 'none';
  document.getElementById('btn-home').classList.add('hidden');
  document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
  applySecurityRules();
}

function openAppSection(section) {
  document.getElementById('btn-home').classList.remove('hidden');
  const navBar = document.getElementById('bottom-nav-bar');

  if (section === 'finance') {
    navBar.style.display = 'flex';
    switchTab('contribution');
  } else {
    navBar.style.display = 'none';
    switchTab(section);
    if (section === 'announcements' && typeof changeAnnounceTarget === 'function') {
      changeAnnounceTarget();
    }
  }
}

function openGiveTab() {
  switchTab('give');
}

function switchTab(t) {
  document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
  const target = document.getElementById('tab-' + t);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(e => e.classList.remove('active'));
  const navBtn = document.getElementById('nav-' + t);
  if (navBtn) navBtn.classList.add('active');
}

// ==========================================
// 6. APP BOOTUP & PWA SERVICE WORKER
// ==========================================
window.onload = function() {
  if (typeof buildDobSelects === 'function') buildDobSelects();
  loadAllData();
};

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
