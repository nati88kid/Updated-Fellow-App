// ==========================================
// 1. DASHBOARD HERO CAROUSEL (UPCOMING PROGRAMS)
// ==========================================
function renderUpcomingWidget() {
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.childNodes.forEach(node => {
      if (node.nodeType === 3 && node.nodeValue.trim() === '>') {
        node.nodeValue = '';
      }
    });
    const welcomeBox = tab.querySelector('.bg-slate-800.text-center.mb-6');
    if (welcomeBox && welcomeBox.innerText.includes('Welcome')) {
      welcomeBox.style.display = 'none';
    }
  });

  const widgets = document.querySelectorAll('.upcoming-events-widget');
  if (widgets.length === 0) return;

  let firstName = "Member";
  if (window.isGuestMode) {
    firstName = "Guest";
  } else if (currentUserEmail) {
    const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail.trim().toLowerCase());
    if (myProfile) firstName = String(myProfile.FullName).split(' ')[0];
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const nextWeeks = new Date(now);
  nextWeeks.setDate(now.getDate() + 14);

  const upcoming = (appData.programs || []).filter(p => {
    const pDate = new Date(p.Date);
    pDate.setHours(0, 0, 0, 0);
    return pDate >= now && pDate <= nextWeeks;
  }).sort((a, b) => new Date(a.Date) - new Date(b.Date));

  let widgetHTML = `
    <div class="mb-4 mt-2 px-1">
      <h2 class="text-2xl font-black text-white tracking-tight">Hi, ${firstName}! <span class="text-xl inline-block origin-bottom-right hover:animate-bounce cursor-pointer">👋</span></h2>
      <p class="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-wider">Upcoming Programs</p>
    </div>
  `;

  if (upcoming.length === 0) {
    widgetHTML += `
      <div class="bg-slate-800/50 rounded-3xl p-6 border border-slate-700 border-dashed text-center mb-6 shadow-inner">
        <div class="bg-slate-800 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-500 shadow-md"><i class="fa-solid fa-calendar-xmark text-xl"></i></div>
        <p class="text-sm font-bold text-slate-300">No events scheduled</p>
        <p class="text-xs text-slate-500 mt-1">Check back later for updates.</p>
      </div>
    `;
  } else {
    widgetHTML += `<div class="flex overflow-x-auto gap-5 pb-6 snap-x snap-mandatory poster-scroll">`;

    const themes = [
      { bg: "from-blue-700 to-slate-900", border: "border-blue-500/50", icon: "fa-church" },
      { bg: "from-purple-700 to-slate-900", border: "border-purple-500/50", icon: "fa-hands-praying" },
      { bg: "from-teal-700 to-slate-900", border: "border-teal-500/50", icon: "fa-users-rays" },
      { bg: "from-orange-700 to-slate-900", border: "border-orange-500/50", icon: "fa-fire-flame-curved" }
    ];

    upcoming.forEach((p, index) => {
      const theme = themes[index % themes.length];

      let cleanTime = String(p.StartTime);
      if (cleanTime.includes('T')) {
        const timeParts = cleanTime.split('T')[1].split(':');
        cleanTime = timeParts[0] + ':' + timeParts[1];
      }

      let locIcon = "fa-location-dot text-red-400";
      if (p.Location === 'Online') locIcon = "fa-globe text-blue-400";
      else if (p.Location === 'Brno') locIcon = "fa-map-pin text-orange-400";

      let titleText = 'Fellowship Time';
      if (String(p.Type).includes('Prayer')) titleText = 'Join us in Prayer';
      else if (String(p.Type).includes('Special')) titleText = 'Special Event';

      const dObj = new Date(p.Date);
      const monthStr = dObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();
      const dayStr = String(dObj.getDate()).padStart(2, '0');

      widgetHTML += `
        <div class="w-[220px] h-[300px] snap-center rounded-2xl relative overflow-hidden shadow-[0_10px_25px_rgba(0,0,0,0.6)] shrink-0 bg-gradient-to-b ${theme.bg} border ${theme.border} flex flex-col group cursor-pointer hover:scale-[1.02] transition-transform">
          <div class="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
            <i class="fa-solid ${theme.icon} text-9xl text-white"></i>
          </div>
          <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none"></div>

          <div class="absolute -top-1 -right-1 z-50">
            <div class="relative flex items-center justify-center w-16 h-16">
              <i class="fa-solid fa-burst absolute text-orange-500 text-6xl animate-ping opacity-60"></i>
              <i class="fa-solid fa-fire absolute text-red-600 text-4xl animate-pulse opacity-80"></i>
              <span class="relative z-10 bg-gradient-to-br from-red-600 to-yellow-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-2xl border border-yellow-300 animate-pulse">NEW</span>
            </div>
          </div>

          <div class="relative z-10 bg-black/40 backdrop-blur-md w-16 h-16 rounded-br-2xl border-b border-r border-white/20 flex flex-col items-center justify-center shadow-lg">
            <span class="text-[10px] font-bold text-white/70">${monthStr}</span>
            <span class="text-xl font-black text-white leading-none">${dayStr}</span>
          </div>

          <div class="flex-grow relative z-10"></div>

          <div class="relative z-10 p-4 pt-0">
            <span class="bg-white/20 text-white text-[9px] font-black uppercase px-2 py-1 rounded backdrop-blur-md mb-2 inline-block shadow-sm border border-white/20">${p.Type}</span>
            <h4 class="text-xl font-black text-white mb-2 leading-tight drop-shadow-lg">${titleText}</h4>
            <div class="flex items-center gap-2 mt-1">
              <p class="text-sm font-bold text-white/90"><i class="fa-solid fa-clock text-white/50 w-4"></i> ${cleanTime}</p>
            </div>
            <div class="flex items-center gap-2 mt-1">
              <p class="text-sm font-bold text-white/90"><i class="fa-solid ${locIcon} w-4"></i> ${p.Location}</p>
            </div>
          </div>
        </div>
      `;
    });
    widgetHTML += `</div>`;
  }

  widgets.forEach(w => w.innerHTML = widgetHTML);
}

// ==========================================
// 2. PROGRAM MANAGER (ADMIN SCHEDULER)
// ==========================================
let activeProgramRoles = [];

const PROGRAM_TEMPLATES = {
  "Friday Fellowship": { loc: "Prague", start: "19:00", end: "22:00", roles: ["Prayer", "Worship", "Bible Study"] },
  "Monday Online Prayer": { loc: "Online", start: "20:00", end: "21:00", roles: ["Prayer", "Online Moderator"] },
  "Saturday Monthly Program": { loc: "Online", start: "20:00", end: "21:30", roles: ["Prayer", "Worship", "Word of God", "Online Moderator"] },
  "Special Event": { loc: "Prague", start: "18:00", end: "20:00", roles: [""] }
};

function renderProgramsTab() {
  const list = document.getElementById('programs-list-ui');
  if (!list) return;
  list.innerHTML = "";

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const futurePrograms = (appData.programs || []).filter(p => {
    const pDate = new Date(p.Date);
    pDate.setHours(0, 0, 0, 0);
    return pDate >= now;
  });

  if (futurePrograms.length === 0) {
    list.innerHTML = '<p class="text-sm text-slate-500 italic text-center py-6">No upcoming programs scheduled.</p>';
    return;
  }

  const sortedProgs = [...futurePrograms].sort((a, b) => new Date(a.Date) - new Date(b.Date));

  sortedProgs.forEach(p => {
    const rolesObj = p.Assignments ? JSON.parse(p.Assignments) : [];
    const rolesHTML = rolesObj.map(r => `<span class="bg-slate-700 text-[10px] px-2 py-0.5 rounded mr-1">${r.role}: ${r.name}</span>`).join("");
    const safeId = String(p.EventID).replace(/'/g, "\\'");

    let icon = "fa-location-dot text-red-400";
    if (p.Location === 'Online') icon = "fa-globe text-blue-400";
    if (p.Location === 'Brno') icon = "fa-map-pin text-orange-400";

    let cleanTime = String(p.StartTime);
    if (cleanTime.includes('T')) {
      const timeParts = cleanTime.split('T')[1].split(':');
      cleanTime = timeParts[0] + ':' + timeParts[1];
    }

    list.innerHTML += `
    <div onclick="openProgramModal('${safeId}')" class="bg-slate-800 rounded-xl p-4 border border-slate-700 cursor-pointer hover:border-purple-400 transition shadow mb-3">
      <div class="flex justify-between items-start mb-2">
        <div>
          <h3 class="font-bold text-white text-md">${p.Type}</h3>
          <p class="text-xs text-slate-400 mt-1"><i class="fa-solid ${icon} mr-1"></i>${p.Location} &bull; ${formatCustomDate(p.Date)} (${cleanTime})</p>
        </div>
        <div class="bg-purple-900/40 text-purple-400 p-2 rounded-lg text-sm"><i class="fa-solid fa-pen"></i></div>
      </div>
      <div class="flex flex-wrap gap-y-1 mt-3 border-t border-slate-700/50 pt-2">${rolesHTML}</div>
    </div>`;
  });
}

function updateProgramRoleSuggestions() {
  const type = document.getElementById('prog-type').value;
  const tpl = PROGRAM_TEMPLATES[type];
  const datalist = document.getElementById('prog-role-suggestions');
  if (!tpl || !datalist) return;

  const suggestions = type === 'Special Event'
    ? ["Prayer", "Worship", "Word of God", "Usher", "Coordinator"]
    : tpl.roles;
  datalist.innerHTML = suggestions.map(r => `<option value="${r}"></option>`).join('');
}

function changeProgramType() {
  const type = document.getElementById('prog-type').value;
  const tpl = PROGRAM_TEMPLATES[type];
  if (tpl) {
    document.getElementById('prog-location').value = tpl.loc;
    document.getElementById('prog-start').value = tpl.start;
    document.getElementById('prog-end').value = tpl.end;
    updateProgramRoleSuggestions();
  }
}

function openProgramModal(eventId = null) {
  document.getElementById('prog-name-dropdown').classList.add('hidden');
  document.getElementById('prog-guest-email-container').classList.add('hidden');

  if (eventId) {
    const p = appData.programs.find(x => x.EventID === eventId);
    if (!p) return;

    let cleanStart = String(p.StartTime || "");
    if (cleanStart.includes('T')) cleanStart = cleanStart.split('T')[1].substring(0, 5);
    let cleanEnd = String(p.EndTime || "");
    if (cleanEnd.includes('T')) cleanEnd = cleanEnd.split('T')[1].substring(0, 5);

    document.getElementById('prog-event-id').value = p.EventID;
    document.getElementById('prog-type').value = p.Type;
    document.getElementById('prog-location').value = p.Location;
    document.getElementById('prog-date').value = String(p.Date).split('T')[0];
    document.getElementById('prog-start').value = cleanStart;
    document.getElementById('prog-end').value = cleanEnd;
    activeProgramRoles = p.Assignments ? JSON.parse(p.Assignments) : [];
    document.getElementById('btn-delete-prog').classList.remove('hidden');
    updateProgramRoleSuggestions();
  } else {
    document.getElementById('prog-event-id').value = "";
    document.getElementById('prog-date').value = "";
    document.getElementById('btn-delete-prog').classList.add('hidden');
    activeProgramRoles = [];
    changeProgramType();
  }

  document.getElementById('prog-add-name').value = "";
  document.getElementById('prog-add-role').value = "";
  document.getElementById('prog-add-email').value = "";
  updateProgramRosterUI();
  document.getElementById('program-modal').classList.remove('hidden');
}

function filterProgNames() {
  const input = document.getElementById('prog-add-name');
  const dropdown = document.getElementById('prog-name-dropdown');
  const guestContainer = document.getElementById('prog-guest-email-container');
  const searchTerm = input.value.trim().toLowerCase();
  dropdown.innerHTML = "";

  if (!searchTerm) {
    dropdown.classList.add('hidden');
    guestContainer.classList.add('hidden');
    return;
  }

  const matches = appData.members.filter(m => String(m.FullName).toLowerCase().includes(searchTerm));
  if (matches.length > 0) {
    guestContainer.classList.add('hidden');
    dropdown.classList.remove('hidden');
    matches.forEach(m => {
      const safeName = String(m.FullName).replace(/'/g, "\\'");
      const safeEmail = String(m.Email || "").replace(/'/g, "\\'");
      dropdown.innerHTML += `<div onclick="selectProgName('${safeName}', '${safeEmail}')" class="px-3 py-2 text-sm text-white hover:bg-purple-600 cursor-pointer border-b border-slate-600 last:border-0">${m.FullName}</div>`;
    });
  } else {
    dropdown.classList.add('hidden');
    guestContainer.classList.remove('hidden');
  }
}

function selectProgName(name, email) {
  document.getElementById('prog-add-name').value = name;
  document.getElementById('prog-add-name').dataset.email = email;
  document.getElementById('prog-name-dropdown').classList.add('hidden');
  document.getElementById('prog-guest-email-container').classList.add('hidden');
}

function addPersonToProgram() {
  const nameInput = document.getElementById('prog-add-name');
  const roleInput = document.getElementById('prog-add-role');
  const emailInput = document.getElementById('prog-add-email');
  const name = nameInput.value.trim();
  const role = roleInput.value.trim();
  if (!name || !role) return alert("Please enter both a name and a role!");

  const isMember = appData.members.find(m => m.FullName.toLowerCase() === name.toLowerCase());
  const email = isMember ? (isMember.Email || "") : emailInput.value.trim();

  activeProgramRoles.push({ role: role, name: name, email: email });

  nameInput.value = "";
  roleInput.value = "";
  emailInput.value = "";
  nameInput.dataset.email = "";
  document.getElementById('prog-guest-email-container').classList.add('hidden');
  updateProgramRosterUI();
}

function removePersonFromProgram(idx) {
  activeProgramRoles.splice(idx, 1);
  updateProgramRosterUI();
}

function updateProgramRosterUI() {
  const list = document.getElementById('prog-roster-list-ui');
  list.innerHTML = "";

  activeProgramRoles.forEach((r, idx) => {
    list.innerHTML += `
    <div class="bg-slate-800 border border-slate-700 rounded-lg p-3 flex justify-between items-center">
      <div>
        <p class="text-sm font-bold text-slate-300">${r.name}</p>
        <p class="text-[10px] uppercase font-bold text-purple-400 mt-0.5">${r.role}</p>
      </div>
      <button onclick="confirmAction('Remove this person from the event roster?', function(){ removePersonFromProgram(${idx}); })" class="text-slate-500 hover:text-red-400 p-2"><i class="fa-solid fa-trash-can"></i></button>
    </div>`;
  });

  if (activeProgramRoles.length === 0) {
    list.innerHTML = `<p class="text-xs text-slate-500 italic text-center py-4">No one added to this roster yet.</p>`;
  }
  document.getElementById('prog-roster-count').innerText = activeProgramRoles.length;
}

document.addEventListener('click', function(event) {
  if (event.target.id !== 'prog-add-name') {
    const d = document.getElementById('prog-name-dropdown');
    if (d) d.classList.add('hidden');
  }
});

async function saveProgramDetails() {
  const id = document.getElementById('prog-event-id').value;
  const date = document.getElementById('prog-date').value;
  const type = document.getElementById('prog-type').value;
  const loc = document.getElementById('prog-location').value;
  const start = document.getElementById('prog-start').value;
  const end = document.getElementById('prog-end').value;

  if (!date) return alert("Please select a date for the program.");

  const selectedDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (selectedDate < today) {
    return alert("You cannot schedule an event in the past. Please select today or a future date.");
  }

  setStatus("Saving Event...", false, true);
  await apiCall('saveProgram', {
    eventId: id,
    date: date,
    type: type,
    location: loc,
    startTime: start,
    endTime: end,
    assignments: JSON.stringify(activeProgramRoles)
  });

  closeModal('program');
  loadAllData();
}

async function deleteProgram() {
  const id = document.getElementById('prog-event-id').value;
  await apiCall('deleteProgram', { eventId: id });
  closeModal('program');
  loadAllData();
}
