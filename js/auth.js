// ==========================================
// FIREBASE AUTHENTICATION & ACCESS CONTROL
// ==========================================
const googleProvider = new firebase.auth.GoogleAuthProvider();

function showAuthError(message) {
  const errorEl = document.getElementById('auth-error');
  if (!errorEl) return;
  errorEl.innerText = message;
  errorEl.classList.remove('hidden');
}

function togglePassword(inputId, iconId) {
  const passInput = document.getElementById(inputId);
  const eyeIcon = document.getElementById(iconId);
  if (passInput.type === 'password') {
    passInput.type = 'text';
    eyeIcon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    passInput.type = 'password';
    eyeIcon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

function loginWithEmail() {
  const email = document.getElementById('auth-email').value.trim();
  const pass = document.getElementById('auth-password').value;
  if (!email || !pass) return showAuthError("Please enter both email and password.");

  firebase.auth().signInWithEmailAndPassword(email, pass)
    .catch((error) => showAuthError(error.message));
}

function signInWithGoogle() {
  firebase.auth().signInWithPopup(googleProvider)
    .catch((error) => {
      alert("Login failed: " + error.message);
    });
}

async function processRegistration() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass = document.getElementById('reg-password').value;
  const errorEl = document.getElementById('reg-error');

  const mTypeElement = document.querySelector('input[name="reg-member-status"]:checked');
  const mType = mTypeElement ? mTypeElement.value : null;

  if (!name || !email || !pass || !mType) {
    errorEl.innerText = "Please fill in all fields and select a Status.";
    return errorEl.classList.remove('hidden');
  }

  const exists = appData.members.some(m => String(m.Email).toLowerCase() === email.toLowerCase());
  if (exists) {
    errorEl.innerText = "An account with this email already exists.";
    return errorEl.classList.remove('hidden');
  }

  firebase.auth().createUserWithEmailAndPassword(email, pass)
    .then(async () => {
      document.getElementById('signup-modal').classList.add('hidden');
      setStatus("Creating directory profile...", false, true);
      const joinMonth = mType === "NEW" ? CURRENT_MONTH_STR : "2026-07";
      await apiCall('addMember', { fullName: name, email: email, joinMonth: joinMonth });
      loadAllData();
    })
    .catch((error) => {
      errorEl.innerText = error.message;
      errorEl.classList.remove('hidden');
    });
}

function loginAsGuest() {
  window.isGuestMode = true;
  currentUserEmail = "guest@local.app";

  document.getElementById('firebase-login-screen').style.display = 'none';
  document.getElementById('nav-user-controls').classList.replace('hidden', 'flex');

  const guestAvatar = "https://ui-avatars.com/api/?name=Guest&background=0F3D3E&color=FFFFFF";
  const navPic = document.getElementById('nav-profile-pic');
  const menuPic = document.getElementById('menu-user-avatar');
  if (navPic) navPic.src = guestAvatar;
  if (menuPic) menuPic.src = guestAvatar;

  forceHome();
  applySecurityRules(true);
  if (typeof renderUpcomingWidget === 'function') renderUpcomingWidget();
  if (typeof renderGallery === 'function') renderGallery();
}

function logOut() {
  closeCommandMenu();
  const modal = document.getElementById('my-profile-modal');
  if (modal) modal.classList.add('hidden');

  if (window.isGuestMode) {
    window.isGuestMode = false;
    currentUserEmail = "";
    document.getElementById('firebase-login-screen').style.display = 'flex';
    document.getElementById('nav-user-controls').classList.replace('flex', 'hidden');
    return;
  }

  firebase.auth().signOut().catch((error) => {
    alert("Error logging out: " + error.message);
  });
}

// ==========================================
// PROFILE AVATAR & MY PROFILE MODAL
// ==========================================
function loadNavProfilePic(firebaseUser) {
  const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === firebaseUser.email.toLowerCase());
  const googlePhoto = firebaseUser.photoURL;
  const appPhoto = myProfile && myProfile.PhotoUrl ? myProfile.PhotoUrl : null;
  const fallbackName = myProfile && myProfile.FullName ? myProfile.FullName.trim() : 'User';
  const fallbackUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=0F3D3E&color=FFFFFF`;
  const finalPhoto = googlePhoto || appPhoto || fallbackUrl;

  ['nav-profile-pic', 'menu-user-avatar'].forEach(id => {
    const imgEl = document.getElementById(id);
    if (!imgEl) return;
    imgEl.onerror = function() {
      this.src = "https://ui-avatars.com/api/?name=User&background=0F3D3E&color=FFFFFF";
    };
    imgEl.src = finalPhoto;
  });
}

function openMyProfile() {
  closeCommandMenu();
  updateMyProfileModal();
  const modal = document.getElementById('my-profile-modal');
  if (modal) modal.classList.remove('hidden');
}

function updateMyProfileModal() {
  if (window.isGuestMode) {
    document.getElementById('my-profile-name').innerText = "Guest Visitor";
    document.getElementById('my-profile-email').innerText = "Guest Mode";
    document.getElementById('my-profile-phone').innerText = "—";
    document.getElementById('my-profile-city').innerText = "—";
    document.getElementById('my-profile-avatar').src = "https://ui-avatars.com/api/?name=Guest&background=0F3D3E&color=FFFFFF";
    document.getElementById('my-profile-total-paid').innerText = "N/A";
    return;
  }

  if (!currentUserEmail) return;
  const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail);

  if (myProfile) {
    document.getElementById('my-profile-name').innerText = myProfile.FullName || "Unknown";
    document.getElementById('my-profile-email').innerText = myProfile.Email || "No Email";

    let phone = myProfile.Phone || "Not provided";
    if (phone && !phone.startsWith("+420") && phone !== "Not provided") phone = "+420 " + phone;
    document.getElementById('my-profile-phone').innerText = phone;
    document.getElementById('my-profile-city').innerText = myProfile.City || "Not provided";

    const fallbackName = myProfile.FullName || 'User';
    const finalPhoto = myProfile.PhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=0F3D3E&color=FFFFFF`;
    document.getElementById('my-profile-avatar').src = finalPhoto;

    let totalPaid = 0;
    const myPayments = appData.payments.filter(p => String(p.MemberName).toLowerCase() === String(myProfile.FullName).toLowerCase());
    myPayments.forEach(p => totalPaid += Number(p.Amount));
    document.getElementById('my-profile-total-paid').innerText = totalPaid.toLocaleString() + " CZK";
  }
}

// ==========================================
// ROLE CHECKS & SOFT SWISS COMMAND MENU BUILDER
// ==========================================
function canUserManageGallery() {
  if (window.isGuestMode || !currentUserEmail) return false;
  if (ADMIN_EMAILS.includes(currentUserEmail)) return true;

  const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail);
  const myName = myProfile ? myProfile.FullName : null;
  if (!myName) return false;

  const mediaGroup = appData.ministries.find(m => String(m.GroupName).trim().toLowerCase() === 'media');
  if (!mediaGroup) return false;

  const coords = String(mediaGroup.Coordinator || "").toLowerCase();
  const mems = String(mediaGroup.MembersList || "").toLowerCase();
  const me = myName.toLowerCase();
  return coords.includes(me) || mems.includes(me);
}

function applySecurityRules(navigateHome = false) {
  if (!currentUserEmail && !window.isGuestMode) return;

  const myProfile = window.isGuestMode
    ? null
    : appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail);
  const myName = window.isGuestMode ? "Guest Visitor" : (myProfile ? myProfile.FullName : currentUserEmail.split('@')[0]);

  const isAdmin = !window.isGuestMode && ADMIN_EMAILS.includes(currentUserEmail);

  const mySmallGroups = window.isGuestMode ? [] : appData.groups.filter(g => {
    if (!g.Coordinator) return false;
    const leaders = String(g.Coordinator).toLowerCase().split(',').map(s => s.trim());
    return leaders.includes(myName.toLowerCase());
  });

  const myMinistries = window.isGuestMode ? [] : appData.ministries.filter(m => {
    if (!m.Coordinator) return false;
    const leaders = String(m.Coordinator).toLowerCase().split(',').map(s => s.trim());
    return leaders.includes(myName.toLowerCase());
  });

  const isCoordinator = mySmallGroups.length > 0 || myMinistries.length > 0;

  const financeGroup = appData.ministries.find(m => String(m.GroupName).toLowerCase() === 'finance');
  const isFinance = !window.isGuestMode && financeGroup && financeGroup.MembersList &&
    String(financeGroup.MembersList).toLowerCase().split(',').map(s => s.trim()).includes(myName.toLowerCase());

  const isMedia = canUserManageGallery();

  // Update Command Menu Header Identity
  const nameEl = document.getElementById('menu-user-name');
  const roleEl = document.getElementById('menu-user-role-badge');
  if (nameEl) nameEl.innerText = myName;

  let roleLabel = "Member";
  if (window.isGuestMode) roleLabel = "Guest Access";
  else if (isAdmin) roleLabel = "Administrator";
  else if (isFinance) roleLabel = "Treasury Team";
  else if (isCoordinator) roleLabel = "Team Leader";
  else if (isMedia) roleLabel = "Media Team";
  if (roleEl) roleEl.innerText = roleLabel;

  // Build Role-Based Command Sheet Tiles
  const menuContainer = document.getElementById('menu-dynamic-items');
  if (menuContainer) {
    let html = "";

    const tiles = [];
    if (isAdmin || isFinance) {
      tiles.push({ section: 'members', label: 'People', sub: 'Directory', icon: 'fa-address-book' });
      tiles.push({ section: 'finance', label: 'Treasury', sub: 'Giving & Reports', icon: 'fa-vault' });
    }
    if (isAdmin) {
      tiles.push({ section: 'programs', label: 'Schedule', sub: 'Events & Roles', icon: 'fa-calendar-days' });
      tiles.push({ section: 'announcements', label: 'Broadcast', sub: 'Email Blasts', icon: 'fa-bullhorn' });
      tiles.push({ section: 'groups', label: 'Small Groups', sub: 'Cell Rosters', icon: 'fa-users-rays' });
      tiles.push({ section: 'ministries', label: 'Ministries', sub: 'Service Teams', icon: 'fa-church' });
    }
    if (isMedia) {
      tiles.push({ section: 'gallery-manage', label: 'Media & Photos', sub: 'Upload Gallery', icon: 'fa-images' });
    }

    if (tiles.length > 0) {
      html += `<p class="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">Workspace</p>`;
      html += `<div class="grid grid-cols-2 gap-2.5 mb-4">`;
      tiles.forEach(t => {
        html += `
          <button onclick="openAppSection('${t.section}')" class="flex items-center gap-3 p-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#E6F0F0] border border-slate-200/80 hover:border-[#0F3D3E]/30 transition text-left group">
            <div class="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F3D3E] flex items-center justify-center shrink-0 shadow-xs group-hover:bg-[#0F3D3E] group-hover:text-white transition">
              <i class="fa-solid ${t.icon} text-sm"></i>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-900 truncate">${t.label}</p>
              <p class="text-[10px] text-slate-500 truncate">${t.sub}</p>
            </div>
          </button>`;
      });
      html += `</div>`;
    }

    if (isCoordinator) {
      html += `<p class="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">My Teams</p>`;
      html += `<div class="space-y-2 mb-4">`;
      mySmallGroups.forEach(g => {
        const safeName = String(g.GroupName).replace(/'/g, "\\'");
        html += `
          <button onclick="closeCommandMenu(); openCoordinatorTeam('${safeName}', 'group')" class="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#E6F0F0] border border-slate-200/80 transition text-left">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg bg-[#E6F0F0] text-[#0F3D3E] flex items-center justify-center"><i class="fa-solid fa-users-rays text-xs"></i></div>
              <div>
                <p class="text-xs font-bold text-slate-900">${g.GroupName}</p>
                <p class="text-[10px] text-slate-500">Small Group</p>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-slate-400 text-xs"></i>
          </button>`;
      });
      myMinistries.forEach(m => {
        const safeName = String(m.GroupName).replace(/'/g, "\\'");
        html += `
          <button onclick="closeCommandMenu(); openCoordinatorTeam('${safeName}', 'ministry')" class="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#E6F0F0] border border-slate-200/80 transition text-left">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg bg-[#E6F0F0] text-[#0F3D3E] flex items-center justify-center"><i class="fa-solid fa-church text-xs"></i></div>
              <div>
                <p class="text-xs font-bold text-slate-900">${m.GroupName}</p>
                <p class="text-[10px] text-slate-500">Ministry Team</p>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-slate-400 text-xs"></i>
          </button>`;
      });
      html += `</div>`;
    }

    // Standard Footer Links
    html += `
      <div class="pt-3 border-t border-slate-100 flex items-center gap-2">
        <button onclick="forceHome()" class="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5">
          <i class="fa-solid fa-house text-[11px]"></i> Home
        </button>
        <button onclick="openAppSection('about')" class="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5">
          <i class="fa-solid fa-circle-info text-[11px]"></i> About
        </button>
        <button onclick="logOut()" class="py-2.5 px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition flex items-center justify-center gap-1.5">
          <i class="fa-solid fa-right-from-bracket text-[11px]"></i>
        </button>
      </div>`;

    menuContainer.innerHTML = html;
  }

  // Strict GDPR lock for Guest Mode
  if (window.isGuestMode) {
    const navBar = document.getElementById('bottom-nav-bar');
    if (navBar) navBar.style.display = 'none';
  }

  // Activate Home if requested or if no screen is currently open
  const anyActive = document.querySelector('.tab-content.active');
  if (navigateHome || !anyActive) {
    document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
    const homeDash = document.getElementById('dashboard-home');
    if (homeDash) homeDash.classList.add('active');
  }
}

// Auth state listener
firebase.auth().onAuthStateChanged((user) => {
  if (user) {
    window.isGuestMode = false;
    currentUserEmail = user.email.toLowerCase();
    document.getElementById('nav-user-controls').classList.replace('hidden', 'flex');
    loadNavProfilePic(user);

    document.getElementById('firebase-login-screen').style.display = 'none';
    forceHome();
    applySecurityRules(true);
    if (typeof renderUpcomingWidget === 'function') renderUpcomingWidget();
    if (typeof renderGallery === 'function') renderGallery();
  } else {
    currentUserEmail = "";
    document.getElementById('nav-user-controls').classList.replace('flex', 'hidden');
    if (!window.isGuestMode) {
      document.getElementById('firebase-login-screen').style.display = 'flex';
    }
  }
});
