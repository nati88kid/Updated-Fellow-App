// ==========================================
// FINANCE STATE & HELPERS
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
      dropdown.innerHTML += `<div onclick="selectPayMember('${safeName}')" class="px-3 py-3 text-sm text-white hover:bg-blue-600 cursor-pointer border-b border-slate-600 last:border-0">${m.FullName}</div>`;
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
    if (hList) hList.innerHTML = '<p class="text-sm text-slate-500 italic py-6 text-center">Search for a member to view their profile.</p>';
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
  document.getElementById('pay-card-status').className = `text-[9px] font-black uppercase px-2 py-0.5 rounded border mt-1.5 inline-block ${stat.style} ${stat.style.replace('bg-', 'border-')}`;

  if (stat.style.includes('green')) topBar.className = "absolute top-0 left-0 w-full h-1 bg-green-500 shadow-[0_0_10px_rgba(34,197,94,1)]";
  else if (stat.style.includes('red')) topBar.className = "absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,1)]";
  else topBar.className = "absolute top-0 left-0 w-full h-1 bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,1)]";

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
      <div class="bg-red-900/30 border border-red-800/50 rounded-xl p-3 flex justify-between items-center gap-3">
        <div class="flex items-start gap-3">
          <i class="fa-solid fa-triangle-exclamation text-red-400 mt-1"></i>
          <div>
            <p class="text-sm font-bold text-red-400 leading-tight">${stat.monthsBehind} month unpaid bill</p>
            <p class="text-[10px] text-red-300 mt-0.5">Balance needs updating.</p>
          </div>
        </div>
        <button onclick="sendPaymentReminder('${safeName}', 'monthly', ${stat.monthsBehind})" class="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition shadow flex items-center gap-1.5 shrink-0">
          <i class="fa-solid fa-paper-plane"></i> Remind
        </button>
      </div>`;
  } else {
    wCont.innerHTML = "";
  }

  let lifetimeTotal = 0;
  myP.forEach(p => lifetimeTotal += Number(p.Amount));
  document.getElementById('pay-card-lifetime').innerText = lifetimeTotal + " CZK";

  hList.innerHTML = "";
  if (myP.length === 0) {
    hList.innerHTML = `<p class="text-sm text-slate-500 italic py-2 text-center">No payment history yet.</p>`;
  } else {
    [...myP].sort((a, b) => cleanMonthString(b.AppliedMonth).localeCompare(cleanMonthString(a.AppliedMonth))).forEach(p => {
      const pMonth = cleanMonthString(p.AppliedMonth);
      const safeMember = String(p.MemberName).replace(/'/g, "\\'");
      hList.innerHTML += `<div class="bg-slate-800 rounded-lg p-3 border border-slate-700 flex justify-between items-center shadow-sm"><div><p class="font-bold text-sm text-white">${formatMonthText(pMonth)}</p><p class="text-xs text-slate-400">${p.Amount} CZK</p></div><button onclick="confirmAction('Delete this payment record?', function(){ deletePayment('${safeMember}', '${pMonth}'); })" class="text-slate-500 hover:text-red-400 p-2 transition"><i class="fa-solid fa-trash-can"></i></button></div>`;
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
    list.innerHTML = `<p class="text-sm text-slate-500 italic py-2 text-center">No gives yet. Be the first!</p>`;
    return;
  }

  [...appData.gives].sort((a, b) => new Date(b.GiveDate) - new Date(a.GiveDate)).forEach(g => {
    const safeName = String(g.GiverName).replace(/'/g, "\\'");
    list.innerHTML += `<div class="bg-slate-800 rounded-lg p-3 border border-slate-700 flex justify-between items-center"><div><p class="font-bold text-sm text-white">${g.GiverName}</p><p class="text-xs text-slate-400">${formatCustomDate(g.GiveDate)}</p></div><div class="flex items-center gap-3"><span class="font-bold text-blue-400 text-sm">+${g.Amount} CZK</span><button onclick="confirmAction('Delete this generosity gift?', function(){ deleteGive(${g.Amount}, '${safeName}'); })" class="text-slate-500 hover:text-red-400"><i class="fa-solid fa-trash-can"></i></button></div></div>`;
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
  if (elYtdPay) elYtdPay.innerText = ytdPay + " CZK";
  if (elYtdGive) elYtdGive.innerText = ytdGive + " CZK";

  // Monthly Breakdown
  const mMap = {};
  appData.payments.forEach(p => {
    let m = cleanMonthString(p.AppliedMonth);
    if (!m) m = "Unknown";
    if (!mMap[m]) mMap[m] = { t: 0, m: [] };
    mMap[m].t += Number(p.Amount);
    mMap[m].m.push({ n: p.MemberName, a: p.Amount });
  });

  const allMonths = Object.keys(mMap).sort();
  let maxMonthVol = 0;
  allMonths.forEach(m => { if (mMap[m].t > maxMonthVol) maxMonthVol = mMap[m].t; });

  const accList = document.getElementById('reports-monthly-list');
  if (accList) {
    accList.innerHTML = "";
    const displayMonths = allMonths.slice(0, reportLimitMonths);

    if (displayMonths.length === 0) {
      accList.innerHTML = '<p class="text-sm text-slate-500 italic p-4 text-center">No payment data yet.</p>';
    } else {
      displayMonths.forEach(m => {
        let sHTML = "";
        mMap[m].m.forEach(mem => {
          sHTML += `<div class="flex justify-between items-center text-sm py-1.5 border-b border-slate-700/50 last:border-0"><span class="text-slate-300">${mem.n}</span><span class="text-white font-bold">${mem.a} CZK</span></div>`;
        });
        const pct = maxMonthVol > 0 ? (mMap[m].t / maxMonthVol) * 100 : 0;
        accList.innerHTML += `
        <div class="relative border-b border-slate-700 cursor-pointer hover:bg-slate-700/50 transition overflow-hidden group" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <div class="absolute top-0 left-0 h-full bg-blue-900/30 border-r border-blue-500/30 transition-all duration-500" style="width: ${pct}%"></div>
          <div class="p-4 flex justify-between items-center relative z-10">
            <p class="font-bold text-white text-sm group-hover:text-blue-300 transition">${formatMonthText(m)}</p>
            <p class="font-black text-blue-400 text-sm">${mMap[m].t} CZK <i class="fa-solid fa-chevron-down ml-2 text-xs text-slate-500 group-hover:text-blue-400 transition"></i></p>
          </div>
        </div>
        <div class="hidden p-4 bg-slate-900/50 flex flex-col gap-1 border-b border-slate-700 shadow-inner">${sHTML}</div>`;
      });

      if (allMonths.length > reportLimitMonths) {
        accList.innerHTML += `<button onclick="reportLimitMonths += 5; renderReportsTab();" class="w-full text-center py-4 text-xs text-blue-400 font-bold uppercase tracking-wider hover:bg-slate-700/50 transition">Load More</button>`;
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

  const allGives = Object.keys(gMap).sort();
  let maxGiveVol = 0;
  allGives.forEach(m => { if (gMap[m].t > maxGiveVol) maxGiveVol = gMap[m].t; });

  const gList = document.getElementById('reports-giving-list');
  if (gList) {
    gList.innerHTML = "";
    const displayGives = allGives.slice(0, reportLimitGives);

    if (allGives.length === 0) {
      gList.innerHTML = '<p class="text-sm text-slate-500 italic p-4 text-center">No giving recorded yet.</p>';
    } else {
      displayGives.forEach(m => {
        let sHTML = "";
        gMap[m].m.sort((a, b) => new Date(b.d) - new Date(a.d)).forEach(mem => {
          sHTML += `<div class="flex justify-between items-center text-sm py-1.5 border-b border-slate-700/50 last:border-0"><div><span class="text-slate-300 block">${mem.n}</span><span class="text-[9px] text-slate-500 uppercase">${formatCustomDate(mem.d)}</span></div><span class="text-white font-bold">${mem.a} CZK</span></div>`;
        });
        const pct = maxGiveVol > 0 ? (gMap[m].t / maxGiveVol) * 100 : 0;
        gList.innerHTML += `
        <div class="relative border-b border-slate-700 cursor-pointer hover:bg-slate-700/50 transition overflow-hidden group" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <div class="absolute top-0 left-0 h-full bg-green-900/20 border-r border-green-500/30 transition-all duration-500" style="width: ${pct}%"></div>
          <div class="p-4 flex justify-between items-center relative z-10">
            <p class="font-bold text-white text-sm group-hover:text-green-300 transition">${formatMonthText(m)}</p>
            <p class="font-black text-green-400 text-sm">${gMap[m].t} CZK <i class="fa-solid fa-chevron-down ml-2 text-xs text-slate-500 group-hover:text-green-400 transition"></i></p>
          </div>
        </div>
        <div class="hidden p-4 bg-slate-900/50 flex flex-col gap-1 border-b border-slate-700 shadow-inner">${sHTML}</div>`;
      });

      if (allGives.length > reportLimitGives) {
        gList.innerHTML += `<button onclick="reportLimitGives += 5; renderReportsTab();" class="w-full text-center py-4 text-xs text-green-400 font-bold uppercase tracking-wider hover:bg-slate-700/50 transition">Load More</button>`;
      }
    }
  }

  // Campaign Summaries
  const cList = document.getElementById('reports-campaigns-list');
  if (cList) {
    cList.innerHTML = "";
    const allCampaigns = appData.campaigns || [];
    if (allCampaigns.length === 0) {
      cList.innerHTML = '<p class="text-sm text-slate-500 italic p-4 text-center">No active campaigns to report.</p>';
    } else {
      allCampaigns.forEach(c => {
        const eventPayments = (appData.campaignPayments || []).filter(p => p.CampaignName === c.CampaignName);
        const totalCollected = eventPayments.reduce((sum, p) => sum + Number(p.Amount), 0);

        let sHTML = "";
        if (eventPayments.length === 0) {
          sHTML = '<p class="text-xs text-slate-500 italic py-2 text-center">No payments recorded yet.</p>';
        } else {
          eventPayments.forEach(p => {
            sHTML += `<div class="flex justify-between items-center text-sm py-1.5 border-b border-slate-700/50 last:border-0"><span class="text-slate-300">${p.PayerName}</span><span class="text-white font-bold">${p.Amount} CZK</span></div>`;
          });
        }

        cList.innerHTML += `
        <div class="relative border-b border-slate-700 cursor-pointer hover:bg-slate-700/50 transition group" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <div class="p-4 flex justify-between items-center relative z-10">
            <div>
              <p class="font-bold text-white text-sm group-hover:text-purple-300 transition">${c.CampaignName}</p>
              <p class="text-[10px] text-slate-400 uppercase mt-0.5">Deadline: ${c.DeadlineDate}</p>
            </div>
            <p class="font-black text-purple-400 text-sm">${totalCollected} CZK <i class="fa-solid fa-chevron-down ml-2 text-xs text-slate-500 group-hover:text-purple-400 transition"></i></p>
          </div>
        </div>
        <div class="hidden p-4 bg-slate-900/50 flex flex-col gap-1 border-b border-slate-700 shadow-inner">${sHTML}</div>`;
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

  appData.expenses.forEach(e => {
    sp += Number(e.Amount);
    if (eList) {
      const safeReason = String(e.Reason).replace(/'/g, "\\'");
      eList.innerHTML += `<div class="bg-slate-800 rounded-lg p-3 border border-slate-700 flex justify-between items-center mb-2 shadow-sm"><div><p class="font-bold text-sm text-white">${e.Reason}</p><p class="text-xs text-slate-400">${formatCustomDate(e.ExpenseDate)}</p></div><div class="flex items-center gap-3"><span class="font-bold text-red-400 text-sm">-${e.Amount} CZK</span><button onclick="confirmAction('Delete this expense record?', function(){ deleteExpense(${e.Amount}, '${safeReason}'); })" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button></div></div>`;
    }
  });

  const totalIncome = coll + given + campTotal;
  const currentBal = totalIncome - sp;

  const formatBal = (val, type) => {
    const isVis = balVisibility[type];
    const icon = isVis ? 'fa-eye-slash' : 'fa-eye';
    const displayVal = isVis ? val + ' CZK' : '*** CZK';
    return `${displayVal} <button onclick="toggleBal('${type}')" class="text-slate-500 hover:text-slate-300 ml-2 text-sm transition-colors"><i class="fa-solid ${icon}"></i></button>`;
  };

  const elColl = document.getElementById('bal-collected');
  const elGiven = document.getElementById('bal-given');
  const elInc = document.getElementById('bal-total-income');
  const elSp = document.getElementById('bal-spent');
  const elCur = document.getElementById('bal-current');

  if (elColl) elColl.innerHTML = formatBal(coll, 'collected');
  if (elGiven) elGiven.innerHTML = formatBal(given, 'given');
  if (elInc) elInc.innerHTML = formatBal(totalIncome, 'collected');
  if (elSp) elSp.innerHTML = formatBal(sp, 'spent');
  if (elCur) elCur.innerHTML = formatBal(currentBal, 'current');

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
    list.innerHTML = '<p class="text-xs text-slate-500 italic text-center py-4">No active special events.</p>';
    return;
  }

  activeEvents.forEach(c => {
    const safeName = String(c.CampaignName).replace(/'/g, "\\'");
    const eventPayments = (appData.campaignPayments || []).filter(p => p.CampaignName === c.CampaignName);
    const totalCollected = eventPayments.reduce((sum, p) => sum + Number(p.Amount), 0);

    list.innerHTML += `
      <div onclick="openCampaignCollection('${safeName}')" class="bg-slate-800 rounded-xl p-4 border border-slate-700 cursor-pointer hover:border-purple-500 transition shadow-md flex justify-between items-center group">
        <div>
          <h4 class="font-bold text-white text-md group-hover:text-purple-400 transition">${c.CampaignName}</h4>
          <p class="text-[10px] text-slate-400 uppercase mt-1"><i class="fa-solid fa-clock mr-1"></i> Deadline: ${c.DeadlineDate}</p>
        </div>
        <div class="text-right flex items-center gap-3">
          <div>
            <p class="text-sm font-black text-green-400">${totalCollected} CZK</p>
            <p class="text-[10px] text-slate-500 uppercase">Collected</p>
          </div>
          <button onclick="event.stopPropagation(); confirmAction('Delete this entire event?', function(){ deleteCampaign('${safeName}'); })" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </div>
    `;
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
  document.getElementById('btn-toggle-unpaid').innerText = "Show Unpaid Members";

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
  document.getElementById('collection-campaign-total').innerText = `Total Collected: ${totalCollected} CZK`;

  if (showingUnpaid) {
    const paidNames = eventPayments.map(p => String(p.PayerName).toLowerCase().trim());
    const unpaidMembers = (appData.members || []).filter(m => !paidNames.includes(String(m.FullName).toLowerCase().trim()));

    if (unpaidMembers.length === 0) {
      list.innerHTML = '<p class="text-xs text-slate-500 italic text-center py-4">Everyone has paid!</p>';
    } else {
      const safeCampaign = String(currentActiveCampaign).replace(/'/g, "\\'");
      list.innerHTML = `<button onclick="sendBulkCampaignReminder('${safeCampaign}')" class="w-full mb-4 bg-red-900/40 hover:bg-red-600 border border-red-700 text-red-200 hover:text-white font-bold py-3 rounded-lg text-sm transition flex justify-center items-center gap-2 shadow-lg"><i class="fa-solid fa-paper-plane"></i> Remind All Unpaid (${unpaidMembers.length})</button>`;

      unpaidMembers.forEach(m => {
        list.innerHTML += `<div class="bg-slate-800/50 rounded-lg p-3 mb-2 border border-red-900/30 flex justify-between items-center"><span class="text-sm text-slate-300">${m.FullName}</span><span class="text-[10px] text-red-400 font-bold uppercase bg-red-900/20 px-2 py-1 rounded">Unpaid</span></div>`;
      });
    }
  } else {
    if (eventPayments.length === 0) {
      list.innerHTML = '<p class="text-xs text-slate-500 italic text-center py-4">No payments recorded yet.</p>';
    } else {
      eventPayments.forEach(p => {
        const safeCamp = String(p.CampaignName).replace(/'/g, "\\'");
        const safePayer = String(p.PayerName).replace(/'/g, "\\'");
        list.innerHTML += `
        <div class="bg-slate-800 rounded-lg p-3 border border-slate-700 flex justify-between items-center shadow-sm">
          <div><p class="text-sm text-white font-bold">${p.PayerName}</p></div>
          <div class="flex items-center gap-4">
            <span class="text-sm font-black text-green-400">${p.Amount} CZK</span>
            <button onclick="confirmAction('Delete this event payment?', function(){ deleteCampaignPayment('${safeCamp}', '${safePayer}', ${p.Amount}); })" class="text-slate-500 hover:text-red-400 transition"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>`;
      });
    }
  }
}

function toggleUnpaidMembers() {
  showingUnpaid = !showingUnpaid;
  document.getElementById('btn-toggle-unpaid').innerText = showingUnpaid ? "Show Received Payments" : "Show Unpaid Members";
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
      dropdown.innerHTML += `<div onclick="selectCampaignPayer('${safeName}')" class="px-3 py-2 text-sm text-white hover:bg-purple-600 cursor-pointer border-b border-slate-600 last:border-0">${m.FullName}</div>`;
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
