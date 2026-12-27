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
      dropdown.innerHTML += `<div onclick="selectName('${type}', '${safeName}')" class="px-3.5 py-2.5 text-sm text-slate-800 hover:bg-[#E6F0F0] cursor-pointer border-b border-slate-100 last:border-0">${m.FullName}</div>`;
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
    list.innerHTML = `<div class="swiss-card p-6 text-sm text-slate-400 text-center">No small groups created yet.</div>`;
    return;
  }

  appData.groups.forEach(g => {
    const gName = g.GroupName || "Unnamed Group";
    const mems = g.MembersList ? String(g.MembersList).split(',').filter(m => m !== "") : [];
    const coord = g.Coordinator || "Unassigned";
    const safeName = String(gName).replace(/'/g, "\\'");
    list.innerHTML += `
      <div onclick="openGroupModal('${safeName}')" class="swiss-card p-4 flex justify-between items-center cursor-pointer hover:border-[#0F3D3E]/40 transition">
        <div>
          <h3 class="font-bold text-slate-900 text-base">${gName}</h3>
          <p class="text-xs text-slate-500 mt-1"><span class="font-semibold text-[#0F3D3E]"><i class="fa-solid fa-star text-[10px] mr-1"></i>${coord}</span> &bull; ${mems.length} Members</p>
        </div>
        <i class="fa-solid fa-chevron-right text-slate-300 text-xs"></i>
      </div>`;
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
    memList.innerHTML += `
      <div class="bg-[#E6F0F0] border border-[#0F3D3E]/20 rounded-xl p-3 flex justify-between items-center">
        <div>
          <p class="text-sm font-bold text-slate-900">${activeGroupEdit.coordinator}</p>
          <p class="text-[10px] uppercase font-bold text-[#0F3D3E] mt-0.5"><i class="fa-solid fa-star mr-1"></i>Coordinator</p>
        </div>
        <button onclick="removePersonFromGroup('${safeC}', true)" class="text-slate-400 hover:text-red-500 p-2"><i class="fa-solid fa-trash-can"></i></button>
      </div>`;
  }

  activeGroupEdit.members.forEach(m => {
    count++;
    const safeM = String(m).replace(/'/g, "\\'");
    memList.innerHTML += `
      <div class="bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
        <div>
          <p class="text-sm font-semibold text-slate-800">${m}</p>
          <p class="text-[10px] uppercase font-bold text-slate-400 mt-0.5">Member</p>
        </div>
        <button onclick="removePersonFromGroup('${safeM}', false)" class="text-slate-400 hover:text-red-500 p-2"><i class="fa-solid fa-trash-can"></i></button>
      </div>`;
  });

  if (count === 0) {
    memList.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-4">No one added to this roster yet.</p>`;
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
    list.innerHTML = `<div class="swiss-card p-6 text-sm text-slate-400 text-center">No ministries found.</div>`;
    return;
  }

  appData.ministries.forEach(g => {
    const gName = g.GroupName || "Unnamed Ministry";
    const mems = g.MembersList ? String(g.MembersList).split(',').filter(m => m !== "") : [];
    const coord = g.Coordinator || "Unassigned";
    const safeName = String(gName).replace(/'/g, "\\'");
    list.innerHTML += `
      <div onclick="openMinistryModal('${safeName}')" class="swiss-card p-4 flex justify-between items-center cursor-pointer hover:border-[#0F3D3E]/40 transition">
        <div>
          <h3 class="font-bold text-slate-900 text-base">${gName}</h3>
          <p class="text-xs text-slate-500 mt-1"><span class="font-semibold text-[#0F3D3E]"><i class="fa-solid fa-star text-[10px] mr-1"></i>${coord}</span> &bull; ${mems.length} Members</p>
        </div>
        <i class="fa-solid fa-chevron-right text-slate-300 text-xs"></i>
      </div>`;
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
    memList.innerHTML += `
      <div class="bg-[#E6F0F0] border border-[#0F3D3E]/20 rounded-xl p-3 flex justify-between items-center">
        <div>
          <p class="text-sm font-bold text-slate-900">${activeMinistryEdit.coordinator}</p>
          <p class="text-[10px] uppercase font-bold text-[#0F3D3E] mt-0.5"><i class="fa-solid fa-star mr-1"></i>Leader</p>
        </div>
        <button onclick="removePersonFromMinistry('${safeC}', true)" class="text-slate-400 hover:text-red-500 p-2"><i class="fa-solid fa-trash-can"></i></button>
      </div>`;
  }

  activeMinistryEdit.members.forEach(m => {
    count++;
    const safeM = String(m).replace(/'/g, "\\'");
    memList.innerHTML += `
      <div class="bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
        <div>
          <p class="text-sm font-semibold text-slate-800">${m}</p>
          <p class="text-[10px] uppercase font-bold text-slate-400 mt-0.5">Member</p>
        </div>
        <button onclick="removePersonFromMinistry('${safeM}', false)" class="text-slate-400 hover:text-red-500 p-2"><i class="fa-solid fa-trash-can"></i></button>
      </div>`;
  });

  if (count === 0) {
    memList.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-4">No one added to this roster yet.</p>`;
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
  const navBar = document.getElementById('bottom-nav-bar');
  if (navBar) navBar.style.display = 'none';

  const backBtn = document.getElementById('btn-home');
  if (backBtn) backBtn.classList.remove('hidden');

  if (typeof setHeaderTitle === 'function') setHeaderTitle('coord-manage');
  switchTab('coord-manage');

  document.getElementById('coord-manage-title').innerText = groupName;
  const typeText = document.getElementById('coord-manage-type');

  let teamData;
  if (type === 'group') {
    teamData = appData.groups.find(g => String(g.GroupName) === groupName);
    typeText.innerText = "Small Group";
  } else {
    teamData = appData.ministries.find(m => String(m.GroupName) === groupName);
    typeText.innerText = "Ministry Team";
  }
  typeText.className = "text-[11px] font-bold text-[#0F3D3E] uppercase tracking-wider mt-0.5";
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
    rosterDiv.innerHTML = `<div class="swiss-card p-6 text-sm text-slate-400 text-center">No members found in this roster.</div>`;
    return;
  }

  membersList.forEach(person => {
    const directoryInfo = appData.members.find(m => String(m.FullName).toLowerCase() === person.name.toLowerCase());
    const phoneStr = directoryInfo && directoryInfo.Phone ? String(directoryInfo.Phone) : "";
    let cleanPhone = phoneStr;
    if (cleanPhone && !cleanPhone.startsWith("+420")) cleanPhone = "+420" + cleanPhone;

    const phoneButtonHTML = cleanPhone
      ? `<a href="tel:${cleanPhone}" class="bg-[#E6F0F0] hover:bg-[#0F3D3E] text-[#0F3D3E] hover:text-white w-10 h-10 rounded-xl flex items-center justify-center transition"><i class="fa-solid fa-phone text-sm"></i></a>`
      : `<button disabled class="bg-slate-100 text-slate-300 w-10 h-10 rounded-xl flex items-center justify-center"><i class="fa-solid fa-phone-slash text-sm"></i></button>`;

    const avatar = directoryInfo && directoryInfo.PhotoUrl
      ? `<img src="${directoryInfo.PhotoUrl}" class="w-11 h-11 rounded-full object-cover border border-slate-200">`
      : `<div class="w-11 h-11 rounded-full bg-[#E6F0F0] border border-[#0F3D3E]/15 flex items-center justify-center font-bold text-[#0F3D3E] text-sm">${person.name.charAt(0)}</div>`;

    rosterDiv.innerHTML += `
      <div class="swiss-card p-3.5 flex justify-between items-center">
        <div class="flex items-center gap-3">
          ${avatar}
          <div>
            <h4 class="font-bold text-slate-900 text-sm">${person.name}</h4>
            <p class="text-[10px] uppercase font-bold text-slate-400 mt-0.5">${person.role}</p>
          </div>
        </div>
        ${phoneButtonHTML}
      </div>`;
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
