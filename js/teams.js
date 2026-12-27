// ==========================================
// SHARED TEAM & DROPDOWN LOGIC
// ==========================================
let activeGroupEdit = { name: "", coordinator: "", members: [] };
let activeMinistryEdit = { name: "", coordinator: "", members: [] };

function filterNames(type) {
  const input = type === 'giver'
    ? document.getElementById('new-give-name')
    : document.getElementById(`${type}-add-name`);
  const dropdown = type === 'giver'
    ? document.getElementById('giver-dropdown')
    : document.getElementById(`${type}-name-dropdown`);

  if (!input || !dropdown) return;
  const searchTerm = input.value.toLowerCase();
  dropdown.innerHTML = "";

  const matches = appData.members.filter(m => String(m.FullName).toLowerCase().includes(searchTerm));
  if (matches.length > 0) {
    dropdown.classList.remove('hidden');
    matches.forEach(m => {
      const safeName = String(m.FullName).replace(/'/g, "\\'");
      dropdown.innerHTML += `<div onclick="selectName('${type}', '${safeName}')" class="px-3 py-2 text-sm text-white hover:bg-blue-600 cursor-pointer border-b border-slate-600 last:border-0">${m.FullName}</div>`;
    });
  } else {
    dropdown.classList.add('hidden');
  }
}

function selectName(type, name) {
  const input = type === 'giver'
    ? document.getElementById('new-give-name')
    : document.getElementById(`${type}-add-name`);
  const dropdown = type === 'giver'
    ? document.getElementById('giver-dropdown')
    : document.getElementById(`${type}-name-dropdown`);

  if (input) input.value = name;
  if (dropdown) dropdown.classList.add('hidden');
}

document.addEventListener('click', function(event) {
  if (event.target.id !== 'group-add-name') {
    const d = document.getElementById('group-name-dropdown');
    if (d) d.classList.add('hidden');
  }
  if (event.target.id !== 'ministry-add-name') {
    const d = document.getElementById('ministry-name-dropdown');
    if (d) d.classList.add('hidden');
  }
  if (event.target.id !== 'new-give-name') {
    const d = document.getElementById('giver-dropdown');
    if (d) d.classList.add('hidden');
  }
});

function addPersonToTeam(type) {
  const name = document.getElementById(`${type}-add-name`).value.trim();
  const role = document.getElementById(`${type}-add-role`).value;
  if (!name) return alert("Enter a name first!");

  const teamState = (type === 'group') ? activeGroupEdit : activeMinistryEdit;
  if (role === 'Coordinator') {
    if (teamState.coordinator && teamState.coordinator !== name) {
      if (!teamState.members.includes(teamState.coordinator)) teamState.members.push(teamState.coordinator);
    }
    teamState.coordinator = name;
    teamState.members = teamState.members.filter(m => m !== name);
  } else {
    if (teamState.coordinator === name) return alert("This person is already the Leader/Coordinator!");
    if (!teamState.members.includes(name)) teamState.members.push(name);
  }

  document.getElementById(`${type}-add-name`).value = "";
  if (type === 'group') updateGroupUI();
  else updateMinistryUI();
}

// ==========================================
// 1. SMALL GROUPS
// ==========================================
function renderGroupsTab() {
  const list = document.getElementById('groups-list-ui');
  if (!list) return;
  list.innerHTML = "";

  if ((appData.groups || []).length === 0) {
    list.innerHTML = `<p class="text-sm text-slate-500 italic text-center py-6">No groups created yet.</p>`;
    return;
  }

  appData.groups.forEach(g => {
    const gName = g.GroupName || "Unnamed Group";
    const mems = g.MembersList ? String(g.MembersList).split(',').filter(m => m !== "") : [];
    const coord = g.Coordinator || "Unassigned";
    const safeName = String(gName).replace(/'/g, "\\'");
    list.innerHTML += `<div onclick="openGroupModal('${safeName}')" class="bg-slate-800 rounded-xl p-4 border border-slate-700 flex justify-between items-center cursor-pointer hover:border-teal-400 transition shadow mb-3"><div><h3 class="font-bold text-white text-lg">${gName}</h3><p class="text-xs text-slate-400 mt-1"><span class="text-teal-400"><i class="fa-solid fa-star"></i> ${coord}</span> • ${mems.length} Members</p></div><i class="fa-solid fa-chevron-right text-slate-500"></i></div>`;
  });
}

async function createNewGroup() {
  const name = document.getElementById('new-group-name').value.trim();
  if (!name) return;
  if ((appData.groups || []).some(g => String(g.GroupName).toLowerCase() === name.toLowerCase())) {
    return alert("Group already exists!");
  }
  setStatus("Creating...", false, true);
  await apiCall('saveGroup', { groupName: name, coordinator: "", membersStr: "" });
  document.getElementById('new-group-name').value = "";
  loadAllData();
}

function openGroupModal(groupName) {
  const g = (appData.groups || []).find(x => x.GroupName === groupName);
  if (!g) return;
  activeGroupEdit.name = g.GroupName;
  activeGroupEdit.coordinator = g.Coordinator || "";
  activeGroupEdit.members = g.MembersList ? String(g.MembersList).split(',').map(m => m.trim()).filter(m => m) : [];
  document.getElementById('modal-group-name').innerText = g.GroupName;
  document.getElementById('group-add-name').value = "";
  updateGroupUI();
  document.getElementById('group-modal').classList.remove('hidden');
}

function removePersonFromGroup(name, isCoord) {
  confirmAction(`Remove ${name} from this group?`, function() {
    if (isCoord) activeGroupEdit.coordinator = "";
    else activeGroupEdit.members = activeGroupEdit.members.filter(m => m !== name);
    updateGroupUI();
  });
}

function updateGroupUI() {
  const memList = document.getElementById('group-members-list-ui');
  memList.innerHTML = "";
  let count = 0;

  if (activeGroupEdit.coordinator) {
    count++;
    const safeC = String(activeGroupEdit.coordinator).replace(/'/g, "\\'");
    memList.innerHTML += `<div class="bg-teal-900/40 border border-teal-700/50 rounded-lg p-3 flex justify-between items-center shadow"><div><p class="text-sm font-bold text-white">${activeGroupEdit.coordinator}</p><p class="text-[10px] uppercase font-bold text-teal-400 mt-0.5"><i class="fa-solid fa-star mr-1"></i>Coordinator</p></div><button onclick="removePersonFromGroup('${safeC}', true)" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button></div>`;
  }

  activeGroupEdit.members.forEach(m => {
    count++;
    const safeM = String(m).replace(/'/g, "\\'");
    memList.innerHTML += `<div class="bg-slate-800 border border-slate-700 rounded-lg p-3 flex justify-between items-center"><div><p class="text-sm font-bold text-slate-300">${m}</p><p class="text-[10px] uppercase font-bold text-slate-500 mt-0.5">Member</p></div><button onclick="removePersonFromGroup('${safeM}', false)" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button></div>`;
  });

  if (count === 0) {
    memList.innerHTML = `<p class="text-xs text-slate-500 italic text-center py-4">No one added to this roster yet.</p>`;
  }
  document.getElementById('group-mem-count').innerText = count;
}

async function saveGroupDetails() {
  await apiCall('saveGroup', {
    groupName: activeGroupEdit.name,
    coordinator: activeGroupEdit.coordinator,
    membersStr: activeGroupEdit.members.join(',')
  });
  closeModal('group');
  loadAllData();
}

async function deleteGroup() {
  await apiCall('deleteGroup', { groupName: activeGroupEdit.name });
  closeModal('group');
  loadAllData();
}

// ==========================================
// 2. MINISTRY GROUPS
// ==========================================
function renderMinistriesTab() {
  const list = document.getElementById('ministries-list-ui');
  if (!list) return;
  list.innerHTML = "";

  if ((appData.ministries || []).length === 0) {
    list.innerHTML = `<p class="text-sm text-slate-500 italic text-center py-6">No ministries found.</p>`;
    return;
  }

  appData.ministries.forEach(g => {
    const gName = g.GroupName || "Unnamed Ministry";
    const mems = g.MembersList ? String(g.MembersList).split(',').filter(m => m !== "") : [];
    const coord = g.Coordinator || "Unassigned";
    const safeName = String(gName).replace(/'/g, "\\'");
    list.innerHTML += `<div onclick="openMinistryModal('${safeName}')" class="bg-slate-800 rounded-xl p-4 border border-slate-700 flex justify-between items-center cursor-pointer hover:border-indigo-400 transition shadow mb-3"><div><h3 class="font-bold text-white text-lg">${gName}</h3><p class="text-xs text-slate-400 mt-1"><span class="text-indigo-400"><i class="fa-solid fa-star"></i> ${coord}</span> • ${mems.length} Members</p></div><i class="fa-solid fa-chevron-right text-slate-500"></i></div>`;
  });
}

async function createNewMinistry() {
  const name = document.getElementById('new-ministry-name').value.trim();
  if (!name) return;
  if ((appData.ministries || []).some(g => String(g.GroupName).toLowerCase() === name.toLowerCase())) {
    return alert("Ministry already exists!");
  }
  setStatus("Creating...", false, true);
  await apiCall('saveMinistry', { groupName: name, coordinator: "", membersStr: "" });
  document.getElementById('new-ministry-name').value = "";
  loadAllData();
}

function openMinistryModal(groupName) {
  const g = (appData.ministries || []).find(x => x.GroupName === groupName);
  if (!g) return;
  activeMinistryEdit.name = g.GroupName;
  activeMinistryEdit.coordinator = g.Coordinator || "";
  activeMinistryEdit.members = g.MembersList ? String(g.MembersList).split(',').map(m => m.trim()).filter(m => m) : [];

  document.getElementById('modal-ministry-name').innerText = g.GroupName;
  document.getElementById('ministry-add-name').value = "";
  updateMinistryUI();

  const roleSelect = document.getElementById('ministry-add-role');
  if (groupName.toLowerCase() === 'finance') {
    roleSelect.style.display = 'none';
    roleSelect.value = 'Member';
  } else {
    roleSelect.style.display = 'block';
  }

  document.getElementById('ministry-modal').classList.remove('hidden');
}

function removePersonFromMinistry(name, isCoord) {
  confirmAction(`Remove ${name} from this ministry?`, function() {
    if (isCoord) activeMinistryEdit.coordinator = "";
    else activeMinistryEdit.members = activeMinistryEdit.members.filter(m => m !== name);
    updateMinistryUI();
  });
}

function updateMinistryUI() {
  const memList = document.getElementById('ministry-members-list-ui');
  memList.innerHTML = "";
  let count = 0;

  const protectedGroups = ["worship", "prayer", "media", "sound", "natanium", "finance"];
  const isProtected = protectedGroups.includes(activeMinistryEdit.name.toLowerCase());

  if (isProtected) {
    document.getElementById('btn-delete-ministry').classList.add('hidden');
    document.getElementById('btn-cancel-ministry').classList.replace('w-1/3', 'w-1/2');
    document.getElementById('btn-save-ministry').classList.replace('w-1/3', 'w-1/2');
  } else {
    document.getElementById('btn-delete-ministry').classList.remove('hidden');
    document.getElementById('btn-cancel-ministry').classList.replace('w-1/2', 'w-1/3');
    document.getElementById('btn-save-ministry').classList.replace('w-1/2', 'w-1/3');
  }

  if (activeMinistryEdit.coordinator) {
    count++;
    const safeC = String(activeMinistryEdit.coordinator).replace(/'/g, "\\'");
    memList.innerHTML += `<div class="bg-indigo-900/40 border border-indigo-700/50 rounded-lg p-3 flex justify-between items-center shadow"><div><p class="text-sm font-bold text-white">${activeMinistryEdit.coordinator}</p><p class="text-[10px] uppercase font-bold text-indigo-400 mt-0.5"><i class="fa-solid fa-star mr-1"></i>Leader</p></div><button onclick="removePersonFromMinistry('${safeC}', true)" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button></div>`;
  }

  activeMinistryEdit.members.forEach(m => {
    count++;
    const safeM = String(m).replace(/'/g, "\\'");
    memList.innerHTML += `<div class="bg-slate-800 border border-slate-700 rounded-lg p-3 flex justify-between items-center"><div><p class="text-sm font-bold text-slate-300">${m}</p><p class="text-[10px] uppercase font-bold text-slate-500 mt-0.5">Member</p></div><button onclick="removePersonFromMinistry('${safeM}', false)" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button></div>`;
  });

  if (count === 0) {
    memList.innerHTML = `<p class="text-xs text-slate-500 italic text-center py-4">No one added to this roster yet.</p>`;
  }
  document.getElementById('ministry-mem-count').innerText = count;
}

async function saveMinistryDetails() {
  await apiCall('saveMinistry', {
    groupName: activeMinistryEdit.name,
    coordinator: activeMinistryEdit.coordinator,
    membersStr: activeMinistryEdit.members.join(',')
  });
  closeModal('ministry');
  loadAllData();
}

async function deleteMinistry() {
  await apiCall('deleteMinistry', { groupName: activeMinistryEdit.name });
  closeModal('ministry');
  loadAllData();
}

// ==========================================
// 3. COORDINATOR TEAM ROOM & EMAIL
// ==========================================
function openCoordinatorTeam(groupName, type) {
  document.getElementById('btn-home').classList.add('hidden');
  switchTab('coord-manage');

  document.getElementById('coord-manage-title').innerText = groupName;
  const typeText = document.getElementById('coord-manage-type');

  let teamData;
  if (type === 'group') {
    teamData = appData.groups.find(g => String(g.GroupName) === groupName);
    typeText.innerText = "Small Group";
    typeText.className = "text-xs font-bold text-teal-400 uppercase tracking-wider mt-1";
  } else {
    teamData = appData.ministries.find(m => String(m.GroupName) === groupName);
    typeText.innerText = "Ministry Group";
    typeText.className = "text-xs font-bold text-indigo-400 uppercase tracking-wider mt-1";
  }
  if (!teamData) return;

  const membersList = [];
  if (teamData.Coordinator) membersList.push({ name: String(teamData.Coordinator).trim(), role: 'Leader' });

  if (teamData.MembersList) {
    const normalMems = String(teamData.MembersList).split(',').map(m => m.trim()).filter(m => m !== "");
    normalMems.forEach(m => membersList.push({ name: m, role: 'Member' }));
  }
  document.getElementById('coord-manage-count').innerText = membersList.length;

  const rosterDiv = document.getElementById('coord-manage-roster');
  rosterDiv.innerHTML = "";

  if (membersList.length === 0) {
    rosterDiv.innerHTML = `<p class="text-sm text-slate-500 italic text-center py-6">No members found in this roster.</p>`;
    return;
  }

  membersList.forEach(person => {
    const directoryInfo = appData.members.find(m => String(m.FullName).toLowerCase() === person.name.toLowerCase());
    const phoneStr = directoryInfo && directoryInfo.Phone ? String(directoryInfo.Phone) : "";
    let cleanPhone = phoneStr;
    if (cleanPhone && !cleanPhone.startsWith("+420")) cleanPhone = "+420" + cleanPhone;

    const phoneButtonHTML = cleanPhone
      ? `<a href="tel:${cleanPhone}" class="bg-slate-700 hover:bg-slate-600 text-white p-3 rounded-xl border border-slate-600 transition shadow"><i class="fa-solid fa-phone"></i></a>`
      : `<button disabled class="bg-slate-800 text-slate-600 p-3 rounded-xl border border-slate-700"><i class="fa-solid fa-phone-slash"></i></button>`;

    const avatar = directoryInfo && directoryInfo.PhotoUrl
      ? `<img src="${directoryInfo.PhotoUrl}" class="w-12 h-12 rounded-full object-cover border-2 border-slate-600 bg-slate-700">`
      : `<div class="w-12 h-12 rounded-full bg-slate-700 border-2 border-slate-600 flex items-center justify-center font-bold text-slate-300 text-lg">${person.name.charAt(0)}</div>`;

    rosterDiv.innerHTML += `
      <div class="bg-slate-800 rounded-xl p-3 border border-slate-700 flex justify-between items-center shadow-sm">
        <div class="flex items-center gap-3">
          ${avatar}
          <div>
            <h4 class="font-bold text-white text-sm">${person.name}</h4>
            <p class="text-[10px] uppercase font-bold text-slate-400 mt-0.5">${person.role}</p>
          </div>
        </div>
        ${phoneButtonHTML}
      </div>
    `;
  });
}

function openCoordinatorEmail() {
  const groupName = document.getElementById('coord-manage-title').innerText;
  const groupTypeStr = document.getElementById('coord-manage-type').innerText;

  document.getElementById('coord-email-group-name').value = groupName;
  document.getElementById('coord-email-group-type').value = groupTypeStr;
  document.getElementById('coord-email-target-text').innerText = "Sending to all members of " + groupName;

  document.getElementById('coord-email-subject').value = "";
  document.getElementById('coord-email-message').value = "";
  document.getElementById('coord-email-modal').classList.remove('hidden');
}

async function sendCoordinatorEmail() {
  const groupName = document.getElementById('coord-email-group-name').value;
  const groupTypeStr = document.getElementById('coord-email-group-type').value;
  const subject = document.getElementById('coord-email-subject').value.trim();
  const message = document.getElementById('coord-email-message').value.trim();
  if (!subject || !message) return alert("Please enter both a subject and a message.");

  const apiType = (groupTypeStr === "Small Group") ? "Specific Small Group" : "Specific Ministry Group";
  document.getElementById('coord-email-modal').classList.add('hidden');
  setStatus("Sending secure team email...", false, true);

  const res = await apiCall('sendAnnouncement', {
    type: apiType,
    targetName: groupName,
    subject: subject,
    message: message
  });

  if (res.ok) {
    alert("Success! Your email was securely delivered to " + res.count + " team members.");
  } else {
    alert("Email Failed: " + res.error);
  }
}
