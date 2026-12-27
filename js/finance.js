// ==========================================
// TREASURY STATE & HELPERS
// ==========================================
let reportLimitMonths = 5;
let reportLimitGives = 5;
let balVisibility = { collected: false, given: false, spent: false, current: false };
let currentActiveCampaign = "";
let showingUnpaid = false;
let isSavingCampaignPayment = false;

function toggleBal(type) {
  balVisibility[type] = !balVisibility[type];
  renderBalanceTab();
}

// ==========================================
// 1. MONTHLY CONTRIBUTIONS (PAY TAB)
// ==========================================
function filterPayMembers() {
  const input = document.getElementById('pay-member-search');
  const dropdown = document.getElementById('pay-member-dropdown');
  const searchTerm = input.value.trim().toLowerCase();
  dropdown.innerHTML = "";

  const matches = searchTerm
    ? appData.members.filter(m => String(m.FullName).toLowerCase().includes(searchTerm))
    : appData.members;

  if (matches.length > 0) {
    dropdown.classList.remove('hidden');
    matches.forEach(m => {
      const safeName = String(m.FullName).replace(/'/g, "\\'");
      dropdown.innerHTML += `<div onclick="selectPayMember('${safeName}')" class="px-3.5 py-2.5 text-sm text-slate-800 hover:bg-[#E6F0F0] cursor-pointer border-b border-slate-100 last:border-0">${m.FullName}</div>`;
    });
  } else {
    dropdown.classList.add('hidden');
  }
}

function selectPayMember(name) {
  document.getElementById('pay-member-search').value = "";
  document.getElementById('pay-member-dropdown').classList.add('hidden');
  document.getElementById('pay-selected-member-name').value = name;
  renderPayTab();
}

document.addEventListener('click', function(event) {
  if (event.target.id !== 'pay-member-search') {
    const d = document.getElementById('pay-member-dropdown');
    if (d) d.classList.add('hidden');
    const searchBox = document.getElementById('pay-member-search');
    if (searchBox) searchBox.value = "";
  }
});

function renderPayTab() {
  const activeName = document.getElementById('pay-selected-member-name')?.value;
  const card = document.getElementById('pay-smart-card');
  const controls = document.getElementById('pay-controls');
  const hList = document.getElementById('pay-history-list');

  if (!activeName) {
    if (card) card.classList.add('hidden');
    if (controls) controls.classList.add('hidden');
    if (hList) hList.innerHTML = '<div class="swiss-card p-6 text-sm text-slate-400 text-center">Search for a member above to record or review contributions.</div>';
    return;
  }

  card.classList.remove('hidden');
  controls.classList.remove('hidden');

  const myP = appData.payments.filter(p => String(p.MemberName).toLowerCase() === String(activeName).toLowerCase());

  let nDue;
  if (myP.length > 0) {
    const validMonths = myP.map(p => cleanMonthString(p.AppliedMonth)).filter(m => m !== "");
    if (validMonths.length > 0) {
      const parts = validMonths.sort().reverse()[0].split('-');
      if (parts.length >= 2) {
        let y = parseInt(parts[0]);
        let m = parseInt(parts[1]) + 1;
        if (m > 12) { m = 1; y += 1; }
        nDue = `${y}-${String(m).padStart(2, '0')}`;
      }
    }
  } else {
    const mInfo = appData.members.find(m => String(m.FullName).toLowerCase() === String(activeName).toLowerCase());
    nDue = (mInfo && mInfo.JoinMonth && String(mInfo.JoinMonth).includes('-')) ? String(mInfo.JoinMonth).trim() : "2026-07";
  }

  document.getElementById('pay-card-next-due').innerText = formatMonthText(nDue);

  const stat = getMemberStatus(activeName);
  const wCont = document.getElementById('pay-warning-container');
  const topBar = document.getElementById('pay-card-top-bar');

  document.getElementById('pay-card-name').innerText = activeName;
  document.getElementById('pay-card-status').innerText = stat.text;
  document.getElementById('pay-card-status').className = `text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border mt-1.5 inline-block ${stat.style}`;

  if (stat.style.includes('emerald')) topBar.className = "absolute top-0 left-0 w-full h-1.5 bg-emerald-500";
  else if (stat.style.includes('red')) topBar.className = "absolute top-0 left-0 w-full h-1.5 bg-red-500";
  else topBar.className = "absolute top-0 left-0 w-full h-1.5 bg-[#0F3D3E]";

  const memberInfo = appData.members.find(m => String(m.FullName).toLowerCase() === String(activeName).toLowerCase());
  const avatarDiv = document.getElementById('pay-card-avatar');
  if (memberInfo && memberInfo.PhotoUrl) {
    avatarDiv.innerHTML = `<img src="${memberInfo.PhotoUrl}" class="w-full h-full rounded-full object-cover">`;
  } else {
    avatarDiv.innerHTML = String(activeName).charAt(0).toUpperCase();
  }

  if (stat.monthsBehind >= 3) {
    const safeName = String(activeName).replace(/'/g, "\\'");
    wCont.innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded-xl p-3 flex justify-between items-center gap-3">
        <div class="flex items-start gap-2.5">
          <i class="fa-solid fa-triangle-exclamation text-red-500 mt-0.5"></i>
          <div>
            <p class="text-xs font-bold text-red-700 leading-tight">${stat.monthsBehind} months unpaid</p>
            <p class="text-[11px] text-red-600/80 mt-0.5">Balance needs updating.</p>
          </div>
        </div>
        <button onclick="sendPaymentReminder('${safeName}', 'monthly', ${stat.monthsBehind})" class="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition shadow-xs flex items-center gap-1.5 shrink-0">
          <i class="fa-solid fa-paper-plane"></i> Remind
        </button>
      </div>`;
  } else {
    wCont.innerHTML = "";
  }

  let lifetimeTotal = 0;
  myP.forEach(p => lifetimeTotal += Number(p.Amount));
  document.getElementById('pay-card-lifetime').innerText = lifetimeTotal.toLocaleString() + " CZK";

  hList.innerHTML = "";
  if (myP.length === 0) {
    hList.innerHTML = `<div class="swiss-card p-5 text-sm text-slate-400 text-center">No payment history yet.</div>`;
  } else {
    [...myP].sort((a, b) => cleanMonthString(b.AppliedMonth).localeCompare(cleanMonthString(a.AppliedMonth))).forEach(p => {
      const pMonth = cleanMonthString(p.AppliedMonth);
      const safeMember = String(p.MemberName).replace(/'/g, "\\'");
      hList.innerHTML += `
        <div class="swiss-card p-3.5 flex justify-between items-center">
          <div>
            <p class="font-bold text-sm text-slate-900">${formatMonthText(pMonth)}</p>
            <p class="text-xs font-semibold text-[#0F3D3E]">${Number(p.Amount).toLocaleString()} CZK</p>
          </div>
          <button onclick="confirmAction('Delete this payment record?', function(){ deletePayment('${safeMember}', '${pMonth}'); })" class="text-slate-400 hover:text-red-500 p-2 transition">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>`;
    });
  }
}

async function savePayment() {
  const n = document.getElementById('pay-selected-member-name').value;
  const a = document.getElementById('pay-amount').value;
  if (!n) return alert("Please select a member first.");
  setStatus("Saving Payment...", false, true);
  await apiCall('addPayment', { memberName: n, amount: a });
  loadAllData();
  document.getElementById('pay-member-search').value = "";
}

async function deletePayment(n, m) {
  await apiCall('deletePayment', { memberName: n, appliedMonth: m });
  loadAllData();
}

// ==========================================
// 2. GENEROSITY GIVING (GIVE TAB)
// ==========================================
function renderGiveTab() {
  const list = document.getElementById('give-history-list');
  if (!list) return;
  list.innerHTML = "";

  if (appData.gives.length === 0) {
    list.innerHTML = `<div class="swiss-card p-5 text-sm text-slate-400 text-center">No gifts recorded yet.</div>`;
    return;
  }

  [...appData.gives].sort((a, b) => new Date(b.GiveDate) - new Date(a.GiveDate)).forEach(g => {
    const safeName = String(g.GiverName).replace(/'/g, "\\'");
    list.innerHTML += `
      <div class="swiss-card p-3.5 flex justify-between items-center">
        <div>
          <p class="font-bold text-sm text-slate-900">${g.GiverName}</p>
          <p class="text-xs text-slate-500">${formatCustomDate(g.GiveDate)}</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="font-bold text-emerald-700 text-sm">+${Number(g.Amount).toLocaleString()} CZK</span>
          <button onclick="confirmAction('Delete this generosity gift?', function(){ deleteGive(${g.Amount}, '${safeName}'); })" class="text-slate-400 hover:text-red-500 p-1.5 transition">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>`;
  });
}

async function saveGive() {
  const a = document.getElementById('new-give-amount').value;
  const n = document.getElementById('new-give-name').value;
  if (!a || !n) return alert("Enter amount and giver name");
  await apiCall('addGive', { amount: a, giverName: n });
  document.getElementById('new-give-amount').value = "";
  document.getElementById('new-give-name').value = "";
  loadAllData();
}

async function deleteGive(a, n) {
  await apiCall('deleteGive', { amount: a, giverName: n });
  loadAllData();
}

function filterGivers() {
  filterNames('giver');
}

// ==========================================
// 3. FINANCIAL REPORTS (REPORTS TAB)
// ==========================================
function renderReportsTab() {
  const currentYear = String(new Date().getFullYear());

  let ytdPay = 0;
  appData.payments.forEach(p => {
    if (String(p.AppliedMonth).startsWith(currentYear) || String(p.PaymentDate).startsWith(currentYear)) {
      ytdPay += Number(p.Amount);
    }
  });

  let ytdGive = 0;
  appData.gives.forEach(g => {
    if (String(g.GiveDate).startsWith(currentYear)) {
      ytdGive += Number(g.Amount);
    }
  });

  const elYtdPay = document.getElementById('report-ytd-pay');
  const elYtdGive = document.getElementById('report-ytd-give');
  if (elYtdPay) elYtdPay.innerText = ytdPay.toLocaleString() + " CZK";
  if (elYtdGive) elYtdGive.innerText = ytdGive.toLocaleString() + " CZK";

  // Monthly Breakdown
  const mMap = {};
  appData.payments.forEach(p => {
    let m = cleanMonthString(p.AppliedMonth);
    if (!m) m = "Unknown";
    if (!mMap[m]) mMap[m] = { t: 0, m: [] };
    mMap[m].t += Number(p.Amount);
    mMap[m].m.push({ n: p.MemberName, a: p.Amount });
  });

  const allMonths = Object.keys(mMap).sort().reverse();
  let maxMonthVol = 0;
  allMonths.forEach(m => { if (mMap[m].t > maxMonthVol) maxMonthVol = mMap[m].t; });

  const accList = document.getElementById('reports-monthly-list');
  if (accList) {
    accList.innerHTML = "";
    const displayMonths = allMonths.slice(0, reportLimitMonths);

    if (displayMonths.length === 0) {
      accList.innerHTML = '<p class="text-sm text-slate-400 p-5 text-center">No payment data yet.</p>';
    } else {
      displayMonths.forEach(m => {
        let sHTML = "";
        mMap[m].m.forEach(mem => {
          sHTML += `<div class="flex justify-between items-center text-sm py-1.5 border-b border-slate-200/70 last:border-0"><span class="text-slate-600">${mem.n}</span><span class="text-slate-900 font-bold">${Number(mem.a).toLocaleString()} CZK</span></div>`;
        });
        const pct = maxMonthVol > 0 ? (mMap[m].t / maxMonthVol) * 100 : 0;
        accList.innerHTML += `
          <div class="relative border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition overflow-hidden group" onclick="this.nextElementSibling.classList.toggle('hidden')">
            <div class="absolute top-0 left-0 h-full bg-[#E6F0F0]/75 transition-all duration-500" style="width: ${pct}%"></div>
            <div class="p-4 flex justify-between items-center relative z-10">
              <p class="font-bold text-slate-900 text-sm">${formatMonthText(m)}</p>
              <p class="font-extrabold text-[#0F3D3E] text-sm">${mMap[m].t.toLocaleString()} CZK <i class="fa-solid fa-chevron-down ml-2 text-xs text-slate-400"></i></p>
            </div>
          </div>
          <div class="hidden px-4 py-3 bg-slate-50 flex flex-col gap-1 border-b border-slate-100">${sHTML}</div>`;
      });

      if (allMonths.length > reportLimitMonths) {
        accList.innerHTML += `<button onclick="reportLimitMonths += 5; renderReportsTab();" class="w-full text-center py-3.5 text-xs text-[#0F3D3E] font-bold uppercase tracking-wider hover:bg-slate-50 transition">Load More</button>`;
      }
    }
  }

  // Expandable Giving History
  const gMap = {};
  appData.gives.forEach(g => {
    const d = new Date(g.GiveDate);
    const m = isNaN(d.getTime()) ? "Unknown" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!gMap[m]) gMap[m] = { t: 0, m: [] };
    gMap[m].t += Number(g.Amount);
    gMap[m].m.push({ n: g.GiverName, a: g.Amount, d: g.GiveDate });
  });

  const allGives = Object.keys(gMap).sort().reverse();
  let maxGiveVol = 0;
  allGives.forEach(m => { if (gMap[m].t > maxGiveVol) maxGiveVol = gMap[m].t; });

  const gList = document.getElementById('reports-giving-list');
  if (gList) {
    gList.innerHTML = "";
    const displayGives = allGives.slice(0, reportLimitGives);

    if (allGives.length === 0) {
      gList.innerHTML = '<p class="text-sm text-slate-400 p-5 text-center">No giving recorded yet.</p>';
    } else {
      displayGives.forEach(m => {
        let sHTML = "";
        gMap[m].m.sort((a, b) => new Date(b.d) - new Date(a.d)).forEach(mem => {
          sHTML += `<div class="flex justify-between items-center text-sm py-1.5 border-b border-slate-200/70 last:border-0"><div><span class="text-slate-700 font-medium block">${mem.n}</span><span class="text-[10px] text-slate-400 uppercase">${formatCustomDate(mem.d)}</span></div><span class="text-slate-900 font-bold">${Number(mem.a).toLocaleString()} CZK</span></div>`;
        });
        const pct = maxGiveVol > 0 ? (gMap[m].t / maxGiveVol) * 100 : 0;
        gList.innerHTML += `
          <div class="relative border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition overflow-hidden group" onclick="this.nextElementSibling.classList.toggle('hidden')">
            <div class="absolute top-0 left-0 h-full bg-emerald-50 transition-all duration-500" style="width: ${pct}%"></div>
            <div class="p-4 flex justify-between items-center relative z-10">
              <p class="font-bold text-slate-900 text-sm">${formatMonthText(m)}</p>
              <p class="font-extrabold text-emerald-700 text-sm">${gMap[m].t.toLocaleString()} CZK <i class="fa-solid fa-chevron-down ml-2 text-xs text-slate-400"></i></p>
            </div>
          </div>
          <div class="hidden px-4 py-3 bg-slate-50 flex flex-col gap-1 border-b border-slate-100">${sHTML}</div>`;
      });

      if (allGives.length > reportLimitGives) {
        gList.innerHTML += `<button onclick="reportLimitGives += 5; renderReportsTab();" class="w-full text-center py-3.5 text-xs text-emerald-700 font-bold uppercase tracking-wider hover:bg-slate-50 transition">Load More</button>`;
      }
    }
  }

  // Campaign Summaries
  const cList = document.getElementById('reports-campaigns-list');
  if (cList) {
    cList.innerHTML = "";
    const allCampaigns = appData.campaigns || [];
    if (allCampaigns.length === 0) {
      cList.innerHTML = '<p class="text-sm text-slate-400 p-5 text-center">No active campaigns to report.</p>';
    } else {
      allCampaigns.forEach(c => {
        const eventPayments = (appData.campaignPayments || []).filter(p => p.CampaignName === c.CampaignName);
        const totalCollected = eventPayments.reduce((sum, p) => sum + Number(p.Amount), 0);

        let sHTML = "";
        if (eventPayments.length === 0) {
          sHTML = '<p class="text-xs text-slate-400 italic py-2 text-center">No payments recorded yet.</p>';
        } else {
          eventPayments.forEach(p => {
            sHTML += `<div class="flex justify-between items-center text-sm py-1.5 border-b border-slate-200/70 last:border-0"><span class="text-slate-700">${p.PayerName}</span><span class="text-slate-900 font-bold">${Number(p.Amount).toLocaleString()} CZK</span></div>`;
          });
        }

        cList.innerHTML += `
          <div class="relative border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition" onclick="this.nextElementSibling.classList.toggle('hidden')">
            <div class="p-4 flex justify-between items-center">
              <div>
                <p class="font-bold text-slate-900 text-sm">${c.CampaignName}</p>
                <p class="text-[11px] text-slate-400 mt-0.5">Deadline: ${c.DeadlineDate}</p>
              </div>
              <p class="font-extrabold text-[#0F3D3E] text-sm">${totalCollected.toLocaleString()} CZK <i class="fa-solid fa-chevron-down ml-2 text-xs text-slate-400"></i></p>
            </div>
          </div>
          <div class="hidden px-4 py-3 bg-slate-50 flex flex-col gap-1 border-b border-slate-100">${sHTML}</div>`;
      });
    }
  }
}

// ==========================================
// 4. BALANCE & EXPENSES (BAL & EXP TAB)
// ==========================================
function renderBalanceTab() {
  let coll = 0; appData.payments.forEach(p => coll += Number(p.Amount));
  let given = 0; appData.gives.forEach(g => given += Number(g.Amount));
  let campTotal = 0; (appData.campaignPayments || []).forEach(cp => campTotal += Number(cp.Amount));
  let sp = 0;

  const eList = document.getElementById('expense-history-list');
  if (eList) eList.innerHTML = "";

  if ((appData.expenses || []).length === 0 && eList) {
    eList.innerHTML = `<div class="swiss-card p-5 text-sm text-slate-400 text-center">No expenses logged yet.</div>`;
  } else {
    appData.expenses.forEach(e => {
      sp += Number(e.Amount);
      if (eList) {
        const safeReason = String(e.Reason).replace(/'/g, "\\'");
        eList.innerHTML += `
          <div class="swiss-card p-3.5 flex justify-between items-center mb-2">
            <div>
              <p class="font-bold text-sm text-slate-900">${e.Reason}</p>
              <p class="text-xs text-slate-500">${formatCustomDate(e.ExpenseDate)}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-bold text-red-600 text-sm">-${Number(e.Amount).toLocaleString()} CZK</span>
              <button onclick="confirmAction('Delete this expense record?', function(){ deleteExpense(${e.Amount}, '${safeReason}'); })" class="text-slate-400 hover:text-red-500 p-1.5 transition">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>`;
      }
    });
  }

  const totalIncome = coll + given + campTotal;
  const currentBal = totalIncome - sp;

  const formatBal = (val, type, isDark = false) => {
    const isVis = balVisibility[type];
    const icon = isVis ? 'fa-eye-slash' : 'fa-eye';
    const displayVal = isVis ? val.toLocaleString() + ' CZK' : '••• CZK';
    const btnColor = isDark ? 'text-teal-200/80 hover:text-white' : 'text-slate-400 hover:text-slate-700';
    return `${displayVal} <button onclick="toggleBal('${type}')" class="${btnColor} ml-1.5 text-xs transition-colors"><i class="fa-solid ${icon}"></i></button>`;
  };

  const elColl = document.getElementById('bal-collected');
  const elGiven = document.getElementById('bal-given');
  const elInc = document.getElementById('bal-total-income');
  const elSp = document.getElementById('bal-spent');
  const elCur = document.getElementById('bal-current');

  if (elColl) elColl.innerHTML = formatBal(coll, 'collected', false);
  if (elGiven) elGiven.innerHTML = formatBal(given, 'given', false);
  if (elInc) elInc.innerHTML = formatBal(totalIncome, 'collected', true);
  if (elSp) elSp.innerHTML = formatBal(sp, 'spent', true);
  if (elCur) elCur.innerHTML = formatBal(currentBal, 'current', true);

  const totalVolume = totalIncome + sp;
  let incomePct = 50;
  let expensePct = 50;
  if (totalVolume > 0) {
    incomePct = (totalIncome / totalVolume) * 100;
    expensePct = (sp / totalVolume) * 100;
  }

  const incBar = document.getElementById('bal-bar-income');
  const expBar = document.getElementById('bal-bar-expense');
  if (incBar) incBar.style.width = incomePct + "%";
  if (expBar) expBar.style.width = expensePct + "%";
}

async function saveExpense() {
  const a = document.getElementById('new-exp-amount').value;
  const r = document.getElementById('new-exp-reason').value;
  if (!a || !r) return alert("Enter amount and reason");
  await apiCall('addExpense', { amount: a, reason: r });
  document.getElementById('new-exp-amount').value = "";
  document.getElementById('new-exp-reason').value = "";
  loadAllData();
}

async function deleteExpense(a, r) {
  await apiCall('deleteExpense', { amount: a, reason: r });
  loadAllData();
}

// ==========================================
// 5. SPECIAL EVENTS / CAMPAIGNS (EVENTS TAB)
// ==========================================
function renderCampaignsTab() {
  const list = document.getElementById('active-campaigns-list');
  if (!list) return;
  list.innerHTML = "";

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const activeEvents = (appData.campaigns || []).filter(c => {
    const dDate = new Date(c.DeadlineDate);
    dDate.setHours(0, 0, 0, 0);
    return dDate >= now;
  }).sort((a, b) => new Date(a.DeadlineDate) - new Date(b.DeadlineDate));

  if (activeEvents.length === 0) {
    list.innerHTML = '<div class="swiss-card p-6 text-sm text-slate-400 text-center">No active special events.</div>';
    return;
  }

  activeEvents.forEach(c => {
    const safeName = String(c.CampaignName).replace(/'/g, "\\'");
    const eventPayments = (appData.campaignPayments || []).filter(p => p.CampaignName === c.CampaignName);
    const totalCollected = eventPayments.reduce((sum, p) => sum + Number(p.Amount), 0);

    list.innerHTML += `
      <div onclick="openCampaignCollection('${safeName}')" class="swiss-card p-4 cursor-pointer hover:border-[#0F3D3E]/40 transition flex justify-between items-center group">
        <div class="min-w-0 pr-2">
          <h4 class="font-bold text-slate-900 text-sm group-hover:text-[#0F3D3E] transition truncate">${c.CampaignName}</h4>
          <p class="text-[11px] text-slate-500 mt-1"><i class="fa-regular fa-clock mr-1"></i> Deadline: ${c.DeadlineDate}</p>
        </div>
        <div class="text-right flex items-center gap-3 shrink-0">
          <div>
            <p class="text-sm font-extrabold text-emerald-700">${totalCollected.toLocaleString()} CZK</p>
            <p class="text-[10px] text-slate-400 uppercase font-bold">Collected</p>
          </div>
          <button onclick="event.stopPropagation(); confirmAction('Delete this entire event?', function(){ deleteCampaign('${safeName}'); })" class="text-slate-400 hover:text-red-500 p-2 transition">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>`;
  });
}

async function createNewCampaign() {
  const name = document.getElementById('new-campaign-name').value.trim();
  const date = document.getElementById('new-campaign-date').value;
  if (!name || !date) return alert("Please provide both a name and a deadline date.");

  setStatus("Creating Event...", false, true);
  await apiCall('saveCampaign', { campaignName: name, deadlineDate: date });
  document.getElementById('new-campaign-name').value = "";
  document.getElementById('new-campaign-date').value = "";
  loadAllData();
}

function openCampaignCollection(campaignName) {
  currentActiveCampaign = campaignName;
  showingUnpaid = false;
  document.getElementById('btn-toggle-unpaid').innerText = "Show Unpaid";

  document.getElementById('campaigns-dashboard-view').classList.add('hidden');
  document.getElementById('campaigns-collection-view').classList.remove('hidden');

  document.getElementById('collection-campaign-title').innerText = campaignName;
  renderCampaignRoster();
}

function closeCampaignCollection() {
  currentActiveCampaign = "";
  document.getElementById('campaigns-collection-view').classList.add('hidden');
  document.getElementById('campaigns-dashboard-view').classList.remove('hidden');
}

async function recordCampaignPayment() {
  if (isSavingCampaignPayment) return;

  const name = document.getElementById('campaign-payer-name').value.trim();
  const amount = document.getElementById('campaign-payer-amount').value;
  if (!name || !amount) return alert("Please enter a name and amount.");

  isSavingCampaignPayment = true;
  document.getElementById('campaign-payer-name').value = "";
  document.getElementById('campaign-payer-amount').value = "";

  setStatus("Saving Payment...", false, true);
  await apiCall('addCampaignPayment', { campaignName: currentActiveCampaign, payerName: name, amount: amount });

  await loadAllData();
  renderCampaignRoster();
  isSavingCampaignPayment = false;
}

function renderCampaignRoster() {
  if (!currentActiveCampaign) return;
  const list = document.getElementById('campaign-roster-list');
  list.innerHTML = "";

  const eventPayments = (appData.campaignPayments || []).filter(p => p.CampaignName === currentActiveCampaign);
  const totalCollected = eventPayments.reduce((sum, p) => sum + Number(p.Amount), 0);

  document.getElementById('collection-campaign-title').innerText = currentActiveCampaign;
  document.getElementById('collection-campaign-total').innerText = `Total Collected: ${totalCollected.toLocaleString()} CZK`;

  if (showingUnpaid) {
    const paidNames = eventPayments.map(p => String(p.PayerName).toLowerCase().trim());
    const unpaidMembers = (appData.members || []).filter(m => !paidNames.includes(String(m.FullName).toLowerCase().trim()));

    if (unpaidMembers.length === 0) {
      list.innerHTML = '<div class="swiss-card p-5 text-sm text-emerald-700 font-semibold text-center">Everyone has paid!</div>';
    } else {
      const safeCampaign = String(currentActiveCampaign).replace(/'/g, "\\'");
      list.innerHTML = `<button onclick="sendBulkCampaignReminder('${safeCampaign}')" class="w-full mb-3 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl text-sm transition flex justify-center items-center gap-2 shadow-xs"><i class="fa-solid fa-paper-plane"></i> Remind All Unpaid (${unpaidMembers.length})</button>`;

      unpaidMembers.forEach(m => {
        list.innerHTML += `
          <div class="swiss-card p-3.5 mb-2 flex justify-between items-center">
            <span class="text-sm font-semibold text-slate-800">${m.FullName}</span>
            <span class="text-[10px] text-red-700 font-bold uppercase bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">Unpaid</span>
          </div>`;
      });
    }
  } else {
    if (eventPayments.length === 0) {
      list.innerHTML = '<div class="swiss-card p-5 text-sm text-slate-400 text-center">No payments recorded yet.</div>';
    } else {
      eventPayments.forEach(p => {
        const safeCamp = String(p.CampaignName).replace(/'/g, "\\'");
        const safePayer = String(p.PayerName).replace(/'/g, "\\'");
        list.innerHTML += `
          <div class="swiss-card p-3.5 flex justify-between items-center">
            <p class="text-sm text-slate-900 font-bold">${p.PayerName}</p>
            <div class="flex items-center gap-3">
              <span class="text-sm font-extrabold text-emerald-700">${Number(p.Amount).toLocaleString()} CZK</span>
              <button onclick="confirmAction('Delete this event payment?', function(){ deleteCampaignPayment('${safeCamp}', '${safePayer}', ${p.Amount}); })" class="text-slate-400 hover:text-red-500 p-1.5 transition">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>`;
      });
    }
  }
}

function toggleUnpaidMembers() {
  showingUnpaid = !showingUnpaid;
  document.getElementById('btn-toggle-unpaid').innerText = showingUnpaid ? "Show Paid" : "Show Unpaid";
  renderCampaignRoster();
}

async function deleteCampaign(name) {
  setStatus("Deleting Event...", false, true);
  await apiCall('deleteCampaign', { campaignName: name });
  closeCampaignCollection();
  loadAllData();
}

async function deleteCampaignPayment(cName, pName, amount) {
  setStatus("Deleting Payment...", false, true);
  await apiCall('deleteCampaignPayment', { campaignName: cName, payerName: pName, amount: amount });
  await loadAllData();
  renderCampaignRoster();
}

function filterCampaignPayer() {
  const input = document.getElementById('campaign-payer-name');
  const dropdown = document.getElementById('campaign-payer-dropdown');
  const searchTerm = input.value.trim().toLowerCase();
  dropdown.innerHTML = "";
  if (!searchTerm) { dropdown.classList.add('hidden'); return; }

  const matches = appData.members.filter(m => String(m.FullName).toLowerCase().includes(searchTerm));
  if (matches.length > 0) {
    dropdown.classList.remove('hidden');
    matches.forEach(m => {
      const safeName = String(m.FullName).replace(/'/g, "\\'");
      dropdown.innerHTML += `<div onclick="selectCampaignPayer('${safeName}')" class="px-3.5 py-2.5 text-sm text-slate-800 hover:bg-[#E6F0F0] cursor-pointer border-b border-slate-100 last:border-0">${m.FullName}</div>`;
    });
  } else {
    dropdown.classList.add('hidden');
  }
}

function selectCampaignPayer(name) {
  document.getElementById('campaign-payer-name').value = name;
  document.getElementById('campaign-payer-dropdown').classList.add('hidden');
}

document.addEventListener('click', function(event) {
  if (event.target.id !== 'campaign-payer-name') {
    const d = document.getElementById('campaign-payer-dropdown');
    if (d) d.classList.add('hidden');
  }
});
