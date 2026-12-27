// ==========================================
// 1. BROADCAST / ANNOUNCEMENT WIZARD
// ==========================================
let selectedAnnounceMembers = [];

function updateLivePreview() {
  const subject = document.getElementById('announce-subject').value;
  const message = document.getElementById('announce-message').value;

  document.getElementById('live-preview-subject').innerText = subject ? "Subject: " + subject : "Subject: ...";

  const previewBody = document.getElementById('live-preview-body');
  if (message) {
    previewBody.innerHTML = message.replace(/\n/g, '<br>');
  } else {
    previewBody.innerText = "Your message will appear here...";
  }
  updateAnnouncePreview();
}

function changeAnnounceTarget() {
  const type = document.getElementById('announce-target-type').value;
  const container = document.getElementById('announce-specific-container');
  const label = document.getElementById('announce-specific-label');
  const input = document.getElementById('announce-specific-input');
  const select = document.getElementById('announce-specific-select');
  const previewEl = document.getElementById('announce-recipient-preview');
  const tagsContainer = document.getElementById('announce-selected-members');

  input.value = "";
  select.innerHTML = "";
  selectedAnnounceMembers = [];
  if (tagsContainer) tagsContainer.innerHTML = "";
  if (previewEl) previewEl.classList.add('hidden');

  if (type.includes("Specific")) {
    container.classList.remove('hidden');
    if (type === "Specific Member") {
      if (label) label.innerText = "Search for Member(s)";
      input.classList.remove('hidden');
      select.classList.add('hidden');
    } else if (type === "Specific City") {
      if (label) label.innerText = "Select City";
      input.classList.add('hidden');
      select.classList.remove('hidden');
      const cities = [...new Set(appData.members.map(m => String(m.City || "").trim()).filter(c => c !== ""))];
      if (cities.length === 0) {
        select.innerHTML = `<option value="">No cities registered yet</option>`;
      } else {
        select.innerHTML = `<option value="">-- Choose a City --</option>`;
        cities.forEach(c => select.innerHTML += `<option value="${c}">${c}</option>`);
      }
    } else if (type === "Specific Small Group") {
      if (label) label.innerText = "Select Small Group";
      input.classList.add('hidden');
      select.classList.remove('hidden');
      select.innerHTML = `<option value="">-- Choose a Group --</option>`;
      appData.groups.forEach(g => select.innerHTML += `<option value="${g.GroupName}">${g.GroupName}</option>`);
    } else if (type === "Specific Ministry Group") {
      if (label) label.innerText = "Select Ministry";
      input.classList.add('hidden');
      select.classList.remove('hidden');
      select.innerHTML = `<option value="">-- Choose a Ministry --</option>`;
      appData.ministries.forEach(m => select.innerHTML += `<option value="${m.GroupName}">${m.GroupName}</option>`);
    }
  } else {
    container.classList.add('hidden');
  }
  updateAnnouncePreview();
}

function filterAnnounceTarget() {
  const input = document.getElementById('announce-specific-input');
  const dropdown = document.getElementById('announce-name-dropdown');
  const searchTerm = input.value.trim().toLowerCase();
  dropdown.innerHTML = "";
  if (!searchTerm) { dropdown.classList.add('hidden'); return; }

  const matches = appData.members.filter(m =>
    String(m.FullName).toLowerCase().includes(searchTerm) && !selectedAnnounceMembers.includes(m.FullName)
  );

  if (matches.length > 0) {
    dropdown.classList.remove('hidden');
    matches.forEach(m => {
      const safeName = String(m.FullName).replace(/'/g, "\\'");
      dropdown.innerHTML += `<div onclick="selectAnnounceName('${safeName}')" class="px-3.5 py-2.5 text-sm text-slate-800 hover:bg-[#E6F0F0] cursor-pointer border-b border-slate-100 last:border-0">${m.FullName}</div>`;
    });
  } else {
    dropdown.classList.add('hidden');
  }
}

function renderAnnounceMemberTags() {
  const container = document.getElementById('announce-selected-members');
  if (!container) return;
  container.innerHTML = "";
  selectedAnnounceMembers.forEach(name => {
    const safeName = String(name).replace(/'/g, "\\'");
    container.innerHTML += `<div class="bg-[#E6F0F0] border border-[#0F3D3E]/20 text-[#0F3D3E] text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-2">${name} <button onclick="removeAnnounceMember('${safeName}')" class="hover:text-red-600"><i class="fa-solid fa-xmark"></i></button></div>`;
  });
}

function selectAnnounceName(name) {
  if (!selectedAnnounceMembers.includes(name)) {
    selectedAnnounceMembers.push(name);
  }
  document.getElementById('announce-specific-input').value = "";
  document.getElementById('announce-name-dropdown').classList.add('hidden');
  renderAnnounceMemberTags();
  updateAnnouncePreview();
}

function removeAnnounceMember(name) {
  selectedAnnounceMembers = selectedAnnounceMembers.filter(m => m !== name);
  renderAnnounceMemberTags();
  updateAnnouncePreview();
}

function updateAnnouncePreview() {
  const typeEl = document.getElementById('announce-target-type');
  const previewEl = document.getElementById('announce-recipient-preview');
  if (!typeEl || !previewEl) return;

  const type = typeEl.value;
  let targetName = "";

  if (type === "Specific City" || type === "Specific Small Group" || type === "Specific Ministry Group") {
    targetName = document.getElementById('announce-specific-select').value;
  }

  if (type === "Specific Member" && selectedAnnounceMembers.length === 0) {
    previewEl.classList.add('hidden');
    return;
  }
  if (type.includes("Specific") && type !== "Specific Member" && !targetName) {
    previewEl.classList.add('hidden');
    return;
  }

  let recipients = [];
  if (type === "All Members") {
    recipients = appData.members;
  } else if (type === "Specific Member") {
    recipients = appData.members.filter(m => selectedAnnounceMembers.includes(m.FullName));
  } else if (type === "Specific City") {
    recipients = appData.members.filter(m => String(m.City).toLowerCase() === targetName.toLowerCase());
  } else if (type === "All Small Groups" || type === "All Ministry Groups") {
    const targetTable = type === "All Small Groups" ? appData.groups : appData.ministries;
    let allNames = [];
    targetTable.forEach(g => {
      if (g.Coordinator) allNames.push(String(g.Coordinator).trim());
      if (g.MembersList) allNames = allNames.concat(String(g.MembersList).split(',').map(n => n.trim()));
    });
    recipients = appData.members.filter(m => allNames.some(n => String(n).toLowerCase() === String(m.FullName).toLowerCase()));
  } else if (type === "Specific Small Group" || type === "Specific Ministry Group") {
    const targetTable = type === "Specific Small Group" ? appData.groups : appData.ministries;
    const group = targetTable.find(g => String(g.GroupName).toLowerCase() === targetName.toLowerCase());
    if (group) {
      let names = [];
      if (group.Coordinator) names.push(String(group.Coordinator).trim());
      if (group.MembersList) names = names.concat(String(group.MembersList).split(',').map(n => n.trim()));
      recipients = appData.members.filter(m => names.some(n => String(n).toLowerCase() === String(m.FullName).toLowerCase()));
    }
  }

  recipients = recipients.filter(m => m.Email && m.Email.includes('@'));
  if (recipients.length === 0) {
    previewEl.innerHTML = "<span class='text-red-600'><i class='fa-solid fa-triangle-exclamation mr-1'></i>No valid emails found.</span>";
    previewEl.classList.remove('hidden');
    return;
  }

  let firstNames = recipients.map(m => String(m.FullName).trim().split(' ')[0]);
  firstNames = [...new Set(firstNames)];
  previewEl.innerHTML = `<span class='text-[#0F3D3E] font-bold'>Recipients (${firstNames.length}):</span> <span class='text-slate-600 font-medium'>${firstNames.join(', ')}</span>`;
  previewEl.classList.remove('hidden');
}

document.addEventListener('click', function(event) {
  if (event.target.id !== 'announce-specific-input') {
    const d = document.getElementById('announce-name-dropdown');
    if (d) d.classList.add('hidden');
  }
});

async function sendAnnouncement() {
  const type = document.getElementById('announce-target-type').value;
  const subject = document.getElementById('announce-subject').value.trim();
  const message = document.getElementById('announce-message').value.trim();
  let targetName = "";

  if (type === "Specific Member") {
    if (selectedAnnounceMembers.length === 0) return alert("Please search and select at least one member.");
    targetName = selectedAnnounceMembers.join(',');
  } else if (type === "Specific City" || type === "Specific Small Group" || type === "Specific Ministry Group") {
    targetName = document.getElementById('announce-specific-select').value;
  }

  if (!subject || !message) return alert("A Subject and Message are required!");
  if (type.includes("Specific") && type !== "Specific Member" && !targetName) return alert("Please select your specific target from the menu.");

  setStatus("Sending Broadcast...", false, true);
  const res = await apiCall('sendAnnouncement', { type: type, targetName: targetName, subject: subject, message: message });

  if (res.ok) {
    alert("Success! The announcement was securely delivered to " + res.count + " members.");
    document.getElementById('announce-subject').value = "";
    document.getElementById('announce-message').value = "";
    document.getElementById('announce-target-type').value = "All Members";
    changeAnnounceTarget();
  } else {
    alert("Email Failed: " + res.error);
  }
  loadAllData();
}

// ==========================================
// 2. ONE-CLICK & BULK PAYMENT REMINDERS
// ==========================================
function sendBulkCampaignReminder(campaignName) {
  const eventPayments = (appData.campaignPayments || []).filter(p => p.CampaignName === campaignName);
  const paidNames = eventPayments.map(p => String(p.PayerName).toLowerCase().trim());

  const unpaidMembers = (appData.members || []).filter(m =>
    !paidNames.includes(String(m.FullName).toLowerCase().trim()) &&
    m.Email && m.Email.includes('@')
  );

  if (unpaidMembers.length === 0) {
    alert("Could not find any unpaid members with valid email addresses.");
    return;
  }

  const targetNames = unpaidMembers.map(m => m.FullName).join(',');
  const count = unpaidMembers.length;
  const subject = `Ethiopian Fellowship - ${campaignName} Collection Reminder`;
  const body = `Greetings,\n\nWe hope you are doing well!\n\nThis is a gentle reminder regarding the special collection for "${campaignName}".\n\nIf you plan to contribute, please coordinate with the event coordinator or finance team at your earliest convenience.\n\nBlessings,\nFellowship Team`;
  const previewBody = body.replace(/\n/g, '<br>');

  const confirmText = `
    <div class="text-left mb-3">
      <p class="text-xs text-slate-600 mb-1"><span class="font-bold text-[#0F3D3E]">To:</span> ${count} Unpaid Members</p>
      <p class="text-xs text-slate-600"><span class="font-bold text-[#0F3D3E]">Subject:</span> ${subject}</p>
    </div>
    <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-left text-xs text-slate-700 mb-4 max-h-40 overflow-y-auto leading-relaxed">
      ${previewBody}
    </div>
    <p class="text-sm font-bold text-slate-900 text-center">Send this reminder to all ${count} members?</p>
  `;

  confirmAction(confirmText, async function() {
    setStatus("Sending bulk emails...", false, true);
    const res = await apiCall('sendAnnouncement', {
      type: "Specific Member",
      targetName: targetNames,
      subject: subject,
      message: body
    });

    if (res.ok) {
      setStatus("Emails delivered!", false, false);
      alert("Success! Reminder securely sent to " + res.count + " members.");
    } else {
      alert("Failed to send emails: " + res.error);
      setStatus("Failed to send", true, false);
    }
  });
}

function sendPaymentReminder(memberName, type, extraData = "") {
  const member = appData.members.find(m => String(m.FullName).toLowerCase().trim() === String(memberName).toLowerCase().trim());

  if (!member || !member.Email || !member.Email.includes('@')) {
    alert(`Cannot send reminder: No valid email address found for ${memberName}.`);
    return;
  }

  let subject = "";
  let body = "";
  const firstName = String(memberName).split(' ')[0];

  if (type === 'monthly') {
    const monthsBehind = extraData;
    subject = "Ethiopian Fellowship - Monthly Contribution Reminder";
    body = `Hi ${firstName},\n\nWe hope you are doing well!\n\nThis is a friendly reminder regarding your monthly fellowship contribution balance (${monthsBehind} month(s) unpaid).\n\nPlease get in touch with the finance team to update your account when you have a moment.\n\nBlessings,\nFinance Team`;
  } else if (type === 'campaign') {
    const campaignName = extraData;
    subject = `Ethiopian Fellowship - ${campaignName} Collection Reminder`;
    body = `Hi ${firstName},\n\nWe hope you are doing well!\n\nThis is a gentle reminder regarding the special collection for "${campaignName}".\n\nIf you plan to contribute, please coordinate with the event coordinator or finance team at your earliest convenience.\n\nBlessings,\nFellowship Team`;
  }

  const previewBody = body.replace(/\n/g, '<br>');
  const confirmText = `
    <div class="text-left mb-3">
      <p class="text-xs text-slate-600 mb-1"><span class="font-bold text-[#0F3D3E]">To:</span> ${member.Email}</p>
      <p class="text-xs text-slate-600"><span class="font-bold text-[#0F3D3E]">Subject:</span> ${subject}</p>
    </div>
    <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-left text-xs text-slate-700 mb-4 max-h-40 overflow-y-auto leading-relaxed">
      ${previewBody}
    </div>
    <p class="text-sm font-bold text-slate-900 text-center">Send this email now?</p>
  `;

  confirmAction(confirmText, async function() {
    setStatus("Sending secure email...", false, true);
    const res = await apiCall('sendAnnouncement', {
      type: "Specific Member",
      targetName: member.FullName,
      subject: subject,
      message: body
    });

    if (res.ok) {
      setStatus("Email delivered!", false, false);
      alert("Reminder securely sent to " + memberName);
    } else {
      alert("Failed to send email: " + res.error);
      setStatus("Failed to send", true, false);
    }
  });
}
