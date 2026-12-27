// ==========================================
// MEMBERS DIRECTORY & PROFILE MANAGEMENT
// ==========================================
function getMemberStatus(name) {
  const myPayments = appData.payments.filter(p => String(p.MemberName).toLowerCase() === String(name).toLowerCase());
  const mInfo = appData.members.find(m => String(m.FullName).toLowerCase() === String(name).toLowerCase());
  const defaultJoin = (mInfo && mInfo.JoinMonth && String(mInfo.JoinMonth).includes('-')) ? String(mInfo.JoinMonth).trim() : "2026-07";

  let maxDate;
  if (myPayments.length === 0) {
    const jParts = defaultJoin.split('-');
    maxDate = new Date(parseInt(jParts[0]), parseInt(jParts[1]) - 2, 1);
  } else {
    const validMonths = myPayments.map(p => cleanMonthString(p.AppliedMonth)).filter(m => m !== "");
    if (validMonths.length === 0) {
      return { text: "Data error", style: "text-slate-600 bg-slate-100 border-slate-200", monthsBehind: 0 };
    }
    const parts = validMonths.sort().reverse()[0].split('-');
    maxDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
  }

  const curDate = new Date(CURRENT_MONTH_STR + "-01");
  const diffMonths = (maxDate.getFullYear() - curDate.getFullYear()) * 12 + (maxDate.getMonth() - curDate.getMonth());

  if (diffMonths === 0) return { text: "Up to date", style: "text-emerald-700 bg-emerald-50 border-emerald-200", monthsBehind: 0 };
  if (diffMonths < 0) return { text: `${Math.abs(diffMonths)} mo overdue`, style: "text-red-700 bg-red-50 border-red-200", monthsBehind: Math.abs(diffMonths) };
  return { text: `${diffMonths} mo advance`, style: "text-emerald-700 bg-emerald-50 border-emerald-200", monthsBehind: 0 };
}

function avatarHTML(m, sizeClasses) {
  const nameParts = String(m.FullName || "?").trim().split(" ");
  let initials = nameParts[0].charAt(0).toUpperCase();
  if (nameParts.length > 1) {
    initials += nameParts[1].charAt(0).toUpperCase();
  }

  if (m.PhotoUrl) {
    return `<img src="${m.PhotoUrl}" class="${sizeClasses} rounded-full object-cover border border-slate-200 shrink-0" alt="">`;
  }
  return `<div class="${sizeClasses} rounded-full bg-[#E6F0F0] border border-[#0F3D3E]/15 flex items-center justify-center font-bold text-[#0F3D3E] tracking-wider shrink-0">${initials}</div>`;
}

function renderMembersTab() {
  const listUI = document.getElementById('members-list-ui');
  if (!listUI) return;
  listUI.innerHTML = "";

  const searchInput = document.getElementById('member-search-input');
  const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";
  const filteredMembers = appData.members.filter(m => String(m.FullName).toLowerCase().includes(searchTerm));

  if (filteredMembers.length === 0) {
    listUI.innerHTML = `<div class="swiss-card p-6 text-slate-400 text-sm text-center">No members found.</div>`;
    return;
  }

  filteredMembers.forEach(m => {
    const name = m.FullName;
    const status = getMemberStatus(name);
    const safeName = String(name).replace(/'/g, "\\'");
    listUI.innerHTML += `
      <div onclick="openEditModal('${safeName}')" class="swiss-card p-3.5 flex items-center justify-between gap-3 hover:border-[#0F3D3E]/40 cursor-pointer transition">
        <div class="flex items-center gap-3 min-w-0">
          ${avatarHTML(m, "w-11 h-11 text-sm")}
          <div class="min-w-0">
            <h3 class="font-bold text-slate-900 text-sm truncate">${name}</h3>
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full border mt-1 inline-block ${status.style}">${status.text}</span>
          </div>
        </div>
        <i class="fa-solid fa-chevron-right text-slate-300 text-xs pr-1"></i>
      </div>`;
  });
}

function validateNewMember() {
  const name = document.getElementById('new-member-name').value.trim();
  const email = document.getElementById('new-member-email').value.trim();
  const typeElement = document.querySelector('input[name="new-member-status"]:checked');
  const btn = document.getElementById('btn-add-member');

  if (name.length > 0 && email.includes('@') && typeElement) {
    btn.disabled = false;
    btn.className = "mt-2 w-full swiss-btn-primary font-bold py-3 rounded-xl text-sm shadow-xs";
  } else {
    btn.disabled = true;
    btn.className = "mt-2 w-full bg-slate-200 text-slate-400 cursor-not-allowed font-bold py-3 rounded-xl text-sm transition";
  }
}

async function addMember() {
  const name = document.getElementById('new-member-name').value;
  const email = document.getElementById('new-member-email').value;
  const typeElement = document.querySelector('input[name="new-member-status"]:checked');
  if (!name.trim()) return alert("Enter a name!");

  const joinMonth = typeElement.value === "NEW" ? CURRENT_MONTH_STR : "2026-07";
  setStatus("Registering member...", false, true);
  const res = await apiCall('addMember', { fullName: name, email: email, joinMonth: joinMonth });

  if (res.ok === false && res.error !== "Request timed out") {
    document.getElementById('error-msg').innerText = res.error;
    document.getElementById('error-modal').classList.remove('hidden');
    document.getElementById('confirm-modal').classList.add('hidden');
  } else {
    document.getElementById('new-member-name').value = "";
    document.getElementById('new-member-email').value = "";
    document.querySelectorAll('input[name="new-member-status"]').forEach(r => r.checked = false);
    document.getElementById('confirm-modal').classList.add('hidden');
    validateNewMember();
    loadAllData();
  }
}

function buildDobSelects() {
  const daySel = document.getElementById('edit-dob-day');
  const monSel = document.getElementById('edit-dob-month');
  if (!daySel || !monSel) return;

  daySel.innerHTML = '<option value="">Day</option>';
  for (let d = 1; d <= 31; d++) {
    daySel.innerHTML += `<option value="${String(d).padStart(2, '0')}">${d}</option>`;
  }

  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  monSel.innerHTML = '<option value="">Month</option>';
  months.forEach((m, i) => {
    monSel.innerHTML += `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`;
  });
}

function openEditModal(name) {
  pendingPhotoUpload = null;
  const m = appData.members.find(x => String(x.FullName).toLowerCase() === String(name).toLowerCase());
  if (!m) return;

  document.getElementById('edit-old-name').value = m.FullName;
  document.getElementById('edit-new-name').value = m.FullName;
  document.getElementById('edit-new-email').value = m.Email || "";

  let savedPhone = String(m.Phone || "");
  if (savedPhone.startsWith("+420-")) savedPhone = savedPhone.replace("+420-", "");
  else if (savedPhone.startsWith("+420")) savedPhone = savedPhone.replace("+420", "");
  document.getElementById('edit-new-phone').value = savedPhone;

  document.getElementById('edit-new-city').value = m.City || "";
  document.getElementById('edit-join-month').value = m.JoinMonth || "2026-07";

  const b = String(m.Birthday || "").trim().split("T")[0];
  const parts = b.split("-");
  if (parts.length === 3) {
    document.getElementById('edit-dob-month').value = parts[1];
    document.getElementById('edit-dob-day').value = parts[2];
  } else if (parts.length === 2) {
    document.getElementById('edit-dob-month').value = parts[0];
    document.getElementById('edit-dob-day').value = parts[1];
  } else {
    document.getElementById('edit-dob-month').value = "";
    document.getElementById('edit-dob-day').value = "";
  }

  const av = document.getElementById('edit-avatar');
  if (m.PhotoUrl) av.innerHTML = `<img src="${m.PhotoUrl}" class="w-full h-full object-cover" alt="">`;
  else av.innerText = String(m.FullName).trim().charAt(0).toUpperCase();

  document.getElementById('photo-status').innerText = "Profile Picture";

  const roleContainer = document.getElementById('admin-role-container');
  if (roleContainer) {
    if (currentUserEmail === "ethiochristians.czech@gmail.com") {
      roleContainer.classList.remove('hidden');
      document.getElementById('edit-new-role').value = m.Role || "";
    } else {
      roleContainer.classList.add('hidden');
      document.getElementById('edit-new-role').value = "";
    }
  }

  document.getElementById('edit-modal').classList.remove('hidden');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.add('hidden');
}

async function saveEditMember() {
  const oldName = document.getElementById('edit-old-name').value;
  const newName = document.getElementById('edit-new-name').value;
  const newEmail = document.getElementById('edit-new-email').value;
  const rawPhone = document.getElementById('edit-new-phone').value.trim();
  const newPhone = rawPhone !== "" ? "+420-" + rawPhone : "";
  const newCity = document.getElementById('edit-new-city').value;
  const d = document.getElementById('edit-dob-day').value;
  const mo = document.getElementById('edit-dob-month').value;

  let birthday = "";
  if (mo && d) birthday = `${mo}-${d}`;
  else if (mo || d) return alert("Please choose both month and day.");
  if (!newName.trim()) return alert("Name cannot be blank");

  const newJoinMonth = document.getElementById('edit-join-month').value;
  const roleDropdown = document.getElementById('edit-new-role');
  const newRole = roleDropdown ? roleDropdown.value : "";

  await apiCall('editMember', {
    oldName: oldName,
    newName: newName,
    newEmail: newEmail,
    birthday: birthday,
    newPhone: newPhone,
    newCity: newCity,
    joinMonth: newJoinMonth,
    role: newRole
  });

  if (pendingPhotoUpload !== null) {
    uploadPhoto(pendingPhotoUpload);
    pendingPhotoUpload = null;
  }

  closeEditModal();
  loadAllData();
}

// ==========================================
// PROFILE PHOTO & WEBCAM UPLOAD
// ==========================================
let pendingPhotoUpload = null;

function photoPicked(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  document.getElementById('photo-status').innerText = "Preparing photo...";

  const img = new Image();
  const reader = new FileReader();
  reader.onload = () => { img.src = reader.result; };
  reader.readAsDataURL(file);

  img.onload = () => {
    const MAX = 512;
    let w = img.width, h = img.height;
    if (w > h && w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
    else if (h >= w && h > MAX) { w = Math.round(w * MAX / h); h = MAX; }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);

    pendingPhotoUpload = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    document.getElementById('edit-avatar').innerHTML = `<img src="data:image/jpeg;base64,${pendingPhotoUpload}" class="w-full h-full object-cover" alt="">`;
    document.getElementById('photo-status').innerText = "Photo preview ready! Click 'Update' to save.";
    inputEl.value = "";
  };
}

async function uploadPhoto(base64) {
  const memberName = document.getElementById('edit-old-name').value;
  const status = document.getElementById('photo-status');
  status.innerText = "Uploading to Google Drive...";

  try {
    const resp = await fetch(SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'uploadPhoto', memberName: memberName, imageBase64: base64 }),
      headers: { "Content-Type": "text/plain;charset=utf-8" }
    });
    const res = await resp.json();
    if (res.ok) {
      status.innerText = "✓ Photo saved!";
      document.getElementById('edit-avatar').innerHTML = `<img src="${res.photoUrl}" class="w-full h-full object-cover" alt="">`;
      loadAllData();
    } else {
      status.innerText = "X " + (res.error || "Upload failed");
    }
  } catch (err) {
    status.innerText = "X Upload error. Check connection.";
  }
}

let webcamStream = null;

function openCameraUI() {
  if (/Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    alert("Mobile Tip: Taking live photos can cause phones to restart the app. Please take the photo with your phone's camera FIRST, then click 'Gallery' to select it!");
    return;
  }

  const modal = document.getElementById('webcam-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })
    .then(function(stream) {
      webcamStream = stream;
      const video = document.getElementById('webcam-video');
      video.srcObject = stream;
      video.play();
    })
    .catch(function() {
      alert("Could not access camera. Please check browser permissions.");
      stopWebcam();
    });
}

function stopWebcam() {
  if (webcamStream) {
    webcamStream.getTracks().forEach(track => track.stop());
    webcamStream = null;
  }
  const modal = document.getElementById('webcam-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function captureWebcam() {
  document.getElementById('photo-status').innerText = "Preparing photo...";
  const video = document.getElementById('webcam-video');
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

  const MAX = 512;
  let w = canvas.width, h = canvas.height;
  if (w > h && w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
  else if (h >= w && h > MAX) { w = Math.round(w * MAX / h); h = MAX; }

  const resizeCanvas = document.createElement('canvas');
  resizeCanvas.width = w;
  resizeCanvas.height = h;
  resizeCanvas.getContext('2d').drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);

  stopWebcam();
  pendingPhotoUpload = resizeCanvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  document.getElementById('edit-avatar').innerHTML = `<img src="data:image/jpeg;base64,${pendingPhotoUpload}" class="w-full h-full object-cover" alt="">`;
  document.getElementById('photo-status').innerText = "Photo preview ready! Click 'Update' to save.";
}
