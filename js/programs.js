// ==========================================
// 1. SOFT SWISS HOME: 7-DAY CALENDAR & SPOTLIGHT
// ==========================================
let selectedCalendarKey = null;

function toDateKey(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return `${val.getFullYear()}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.substring(0, 10);
  const d = new Date(s);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function cleanTimeStr(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (s.includes('T')) {
    const parts = s.split('T')[1].split(':');
    return `${parts[0]}:${parts[1]}`;
  }
  return s.substring(0, 5);
}

function getGreetingText() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function selectCalendarDay(dateKey) {
  selectedCalendarKey = dateKey;
  renderUpcomingWidget();
}

function renderUpcomingWidget() {
  const widgets = document.querySelectorAll('.upcoming-events-widget');
  if (widgets.length === 0) return;

  // User first name
  let firstName = "Friend";
  if (window.isGuestMode) {
    firstName = "Guest";
  } else if (currentUserEmail) {
    const myProfile = appData.members.find(
      m => String(m.Email).trim().toLowerCase() === currentUserEmail.trim().toLowerCase()
    );
    if (myProfile && myProfile.FullName) {
      firstName = String(myProfile.FullName).trim().split(' ')[0];
    }
  }

  // Build 7-day strip starting from today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toDateKey(today);

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthFull = today.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const stripDays = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    stripDays.push({
      key: toDateKey(d),
      dayLabel: dayNames[d.getDay()],
      dayNum: d.getDate(),
      isToday: i === 0
    });
  }

  // Filter upcoming programs (today onward)
  const upcoming = (appData.programs || [])
    .filter(p => {
      const k = toDateKey(p.Date);
      return k && k >= todayKey;
    })
    .sort((a, b) => toDateKey(a.Date).localeCompare(toDateKey(b.Date)));

  // Map programs by date key
  const eventsByDate = {};
  upcoming.forEach(p => {
    const k = toDateKey(p.Date);
    if (!eventsByDate[k]) eventsByDate[k] = [];
    eventsByDate[k].push(p);
  });

  // Default selection: first day in the 7-day strip that has an event, else today
  const stripKeys = stripDays.map(d => d.key);
  if (!selectedCalendarKey || !stripKeys.includes(selectedCalendarKey)) {
    const firstEventDay = stripDays.find(d => eventsByDate[d.key]);
    selectedCalendarKey = firstEventDay ? firstEventDay.key : todayKey;
  }

  const selectedEvents = eventsByDate[selectedCalendarKey] || [];
  const nextOverall = upcoming.length > 0 ? upcoming[0] : null;

  // 1. Clean Greeting Header
  let html = `
    <div class="mb-5">
      <p class="text-[11px] font-bold uppercase tracking-widest text-slate-400">${monthFull}</p>
      <h2 class="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">${getGreetingText()}, ${firstName}</h2>
    </div>
  `;

  // 2. Interactive 7-Day Calendar Strip
  html += `
    <div class="swiss-card p-3 mb-5">
      <div class="grid grid-cols-7 gap-1">
  `;
  stripDays.forEach(d => {
    const isSelected = d.key === selectedCalendarKey;
    const hasEvent = Boolean(eventsByDate[d.key]);
    const btnClasses = isSelected
      ? "bg-[#0F3D3E] text-white shadow-sm"
      : "bg-transparent text-slate-700 hover:bg-slate-100";
    const labelColor = isSelected ? "text-teal-200" : "text-slate-400";
    const dotColor = isSelected ? "bg-teal-300" : "bg-[#0F3D3E]";

    html += `
      <button onclick="selectCalendarDay('${d.key}')" class="flex flex-col items-center justify-center py-2.5 rounded-2xl transition ${btnClasses}">
        <span class="text-[10px] font-bold uppercase ${labelColor}">${d.dayLabel}</span>
        <span class="text-sm font-extrabold mt-0.5 leading-none">${d.dayNum}</span>
        <span class="w-1.5 h-1.5 rounded-full mt-1.5 ${hasEvent ? dotColor : 'bg-transparent'}"></span>
      </button>
    `;
  });
  html += `
      </div>
    </div>
  `;

  // 3. Spotlight Event Card
  if (selectedEvents.length > 0) {
    selectedEvents.forEach(ev => {
      const startStr = cleanTimeStr(ev.StartTime);
      const endStr = cleanTimeStr(ev.EndTime);
      const timeRange = endStr ? `${startStr} – ${endStr}` : startStr;

      let locBadge = "fa-location-dot";
      if (ev.Location === "Online") locBadge = "fa-globe";
      else if (ev.Location === "Brno") locBadge = "fa-map-pin";

      let subtitle = "Weekly Gathering";
      if (String(ev.Type).includes("Prayer")) subtitle = "United Prayer Session";
      else if (String(ev.Type).includes("Special")) subtitle = "Special Fellowship Event";
      else if (String(ev.Type).includes("Saturday")) subtitle = "Monthly Gathering";

      html += `
        <div class="bg-[#0F3D3E] text-white rounded-[22px] p-5 shadow-md mb-4 relative overflow-hidden">
          <div class="flex items-center justify-between mb-3">
            <span class="text-[10px] font-bold uppercase tracking-widest bg-white/15 text-teal-100 px-2.5 py-1 rounded-full">${subtitle}</span>
            <span class="text-xs font-semibold text-teal-200">${formatCustomDate(ev.Date)}</span>
          </div>
          <h3 class="text-xl font-extrabold tracking-tight leading-snug mb-4">${ev.Type}</h3>
          <div class="flex flex-wrap items-center gap-4 text-xs font-semibold text-teal-50/90 pt-3 border-t border-white/15">
            <span class="flex items-center gap-1.5"><i class="fa-regular fa-clock text-teal-300"></i> ${timeRange || "TBA"}</span>
            <span class="flex items-center gap-1.5"><i class="fa-solid ${locBadge} text-teal-300"></i> ${ev.Location || "Prague"}</span>
          </div>
        </div>
      `;
    });
  } else {
    html += `
      <div class="swiss-card p-5 mb-4 text-center">
        <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
          <i class="fa-regular fa-calendar text-base"></i>
        </div>
        <p class="text-sm font-bold text-slate-800">No gathering on ${formatCustomDate(selectedCalendarKey)}</p>
        <p class="text-xs text-slate-500 mt-0.5">${nextOverall ? `Next up: ${nextOverall.Type} on ${formatCustomDate(nextOverall.Date)}` : "Check back soon for upcoming schedules."}</p>
        ${nextOverall && stripKeys.includes(toDateKey(nextOverall.Date)) ? `
          <button onclick="selectCalendarDay('${toDateKey(nextOverall.Date)}')" class="mt-3 text-xs font-bold text-[#0F3D3E] bg-[#E6F0F0] hover:bg-[#d5e7e7] px-3.5 py-1.5 rounded-full transition">
            Jump to Next Gathering <i class="fa-solid fa-arrow-right ml-1 text-[10px]"></i>
          </button>
        ` : ''}
      </div>
    `;
  }

  // 4. Compact Upcoming List (next events beyond selected day)
  const otherUpcoming = upcoming.filter(p => toDateKey(p.Date) !== selectedCalendarKey).slice(0, 3);
  if (otherUpcoming.length > 0) {
    html += `
      <div class="mb-6">
        <p class="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">Coming Up Next</p>
        <div class="space-y-2">
    `;
    otherUpcoming.forEach(p => {
      const pKey = toDateKey(p.Date);
      const inStrip = stripKeys.includes(pKey);
      const clickAttr = inStrip ? `onclick="selectCalendarDay('${pKey}')"` : '';
      const cursorClass = inStrip ? 'cursor-pointer hover:border-[#0F3D3E]/40' : '';
      const dObj = new Date(pKey + "T00:00:00");
      const mShort = dObj.toLocaleString('en-US', { month: 'short' }).toUpperCase();
      const dNum = String(dObj.getDate()).padStart(2, '0');

      html += `
        <div ${clickAttr} class="swiss-card p-3 flex items-center gap-3.5 transition ${cursorClass}">
          <div class="w-11 h-11 rounded-xl bg-[#E6F0F0] text-[#0F3D3E] flex flex-col items-center justify-center shrink-0">
            <span class="text-[9px] font-bold leading-none">${mShort}</span>
            <span class="text-sm font-extrabold leading-tight">${dNum}</span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-bold text-slate-900 truncate">${p.Type}</p>
            <p class="text-xs text-slate-500 mt-0.5">${cleanTimeStr(p.StartTime)} &bull; ${p.Location}</p>
          </div>
        </div>
      `;
    });
    html += `
        </div>
      </div>
    `;
  }

  widgets.forEach(w => w.innerHTML = html);
}

// ==========================================
// 2. ADMIN SCHEDULE MANAGER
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

  const todayKey = toDateKey(new Date());
  const futurePrograms = (appData.programs || []).filter(p => toDateKey(p.Date) >= todayKey);

  if (futurePrograms.length === 0) {
    list.innerHTML = '<div class="swiss-card p-6 text-center text-sm text-slate-500">No upcoming programs scheduled.</div>';
    return;
  }

  const sortedProgs = [...futurePrograms].sort((a, b) => toDateKey(a.Date).localeCompare(toDateKey(b.Date)));

  sortedProgs.forEach(p => {
    const rolesObj = p.Assignments ? JSON.parse(p.Assignments) : [];
    const rolesHTML = rolesObj.length > 0
      ? rolesObj.map(r => `<span class="bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">${r.role}: ${r.name}</span>`).join("")
      : `<span class="text-xs text-slate-400 italic">No roles assigned yet</span>`;

    const safeId = String(p.EventID).replace(/'/g, "\\'");
    let icon = "fa-location-dot text-[#0F3D3E]";
    if (p.Location === 'Online') icon = "fa-globe text-blue-600";
    if (p.Location === 'Brno') icon = "fa-map-pin text-amber-600";

    list.innerHTML += `
      <div onclick="openProgramModal('${safeId}')" class="swiss-card p-4 cursor-pointer hover:border-[#0F3D3E]/40 transition mb-3">
        <div class="flex justify-between items-start mb-2.5">
          <div>
            <h3 class="font-bold text-slate-900 text-base">${p.Type}</h3>
            <p class="text-xs text-slate-500 mt-1"><i class="fa-solid ${icon} mr-1"></i>${p.Location} &bull; ${formatCustomDate(p.Date)} (${cleanTimeStr(p.StartTime)})</p>
          </div>
          <div class="w-8 h-8 rounded-xl bg-[#E6F0F0] text-[#0F3D3E] flex items-center justify-center text-xs shrink-0">
            <i class="fa-solid fa-pen"></i>
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5 pt-2.5 border-t border-slate-100">${rolesHTML}</div>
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

    document.getElementById('prog-event-id').value = p.EventID;
    document.getElementById('prog-type').value = p.Type;
    document.getElementById('prog-location').value = p.Location;
    document.getElementById('prog-date').value = toDateKey(p.Date);
    document.getElementById('prog-start').value = cleanTimeStr(p.StartTime);
    document.getElementById('prog-end').value = cleanTimeStr(p.EndTime);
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
      dropdown.innerHTML += `<div onclick="selectProgName('${safeName}', '${safeEmail}')" class="px-3 py-2.5 text-sm text-slate-800 hover:bg-[#E6F0F0] cursor-pointer border-b border-slate-100 last:border-0">${m.FullName}</div>`;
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
      <div class="bg-white border border-slate-200 rounded-xl p-3 flex justify-between items-center">
        <div>
          <p class="text-sm font-bold text-slate-900">${r.name}</p>
          <p class="text-[10px] uppercase font-bold text-[#0F3D3E] mt-0.5">${r.role}</p>
        </div>
        <button onclick="confirmAction('Remove this person from the event roster?', function(){ removePersonFromProgram(${idx}); })" class="text-slate-400 hover:text-red-500 p-2"><i class="fa-solid fa-trash-can"></i></button>
      </div>`;
  });

  if (activeProgramRoles.length === 0) {
    list.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-4">No one added to this roster yet.</p>`;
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

  const todayKey = toDateKey(new Date());
  if (date < todayKey) {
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
