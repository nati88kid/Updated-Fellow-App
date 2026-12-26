// ==========================================
// FIREBASE AUTHENTICATION & ACCESS CONTROL
// ==========================================
const googleProvider = new firebase.auth.GoogleAuthProvider();

function showAuthError(message) {
  const errorEl = document.getElementById('auth-error');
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
  document.getElementById('nav-profile-pic').src = "https://ui-avatars.com/api/?name=Guest&background=1e293b&color=cbd5e1";

  goHome();
  applySecurityRules();
  if (typeof renderGallery === 'function') renderGallery();
}

function logOut() {
  document.getElementById('my-profile-modal').classList.add('hidden');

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

  const imgEl = document.getElementById('nav-profile-pic');
  imgEl.onerror = function() {
    this.src = "https://ui-avatars.com/api/?name=User&background=1e293b&color=cbd5e1";
  };

  const finalPhoto = googlePhoto || appPhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=1e293b&color=cbd5e1`;
  imgEl.src = finalPhoto;
}

function updateMyProfileModal() {
  if (window.isGuestMode) {
    document.getElementById('my-profile-name').innerText = "Guest User";
    document.getElementById('my-profile-email').innerText = "N/A";
    document.getElementById('my-profile-phone').innerText = "N/A";
    document.getElementById('my-profile-city').innerText = "N/A";
    document.getElementById('my-profile-avatar').src = "https://ui-avatars.com/api/?name=Guest&background=1e293b&color=cbd5e1";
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
    const finalPhoto = myProfile.PhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=1e293b&color=cbd5e1`;
    document.getElementById('my-profile-avatar').src = finalPhoto;

    let totalPaid = 0;
    const myPayments = appData.payments.filter(p => String(p.MemberName).toLowerCase() === String(myProfile.FullName).toLowerCase());
    myPayments.forEach(p => totalPaid += Number(p.Amount));
    document.getElementById('my-profile-total-paid').innerText = totalPaid + " CZK";
  }
}

// ==========================================
// ROLE-BASED DASHBOARD ROUTING
// ==========================================
function applySecurityRules() {
  if (!currentUserEmail && !window.isGuestMode) return;

  const masterDash = document.getElementById('dashboard-master');
  const normalDash = document.getElementById('dashboard-normal');
  const coordDash = document.getElementById('dashboard-coordinator');
  const financeDash = document.getElementById('dashboard-finance');

  if (masterDash) masterDash.classList.remove('active', 'hidden');
  if (normalDash) normalDash.classList.remove('active', 'hidden');
  if (coordDash) coordDash.classList.remove('active', 'hidden');
  if (financeDash) financeDash.classList.remove('active', 'hidden');

  if (window.isGuestMode) {
    const welcomeText = document.getElementById('normal-welcome-name');
    if (welcomeText) welcomeText.innerText = "Guest";
    if (normalDash) normalDash.classList.add('active');

    const navBar = document.getElementById('bottom-nav-bar');
    if (navBar) navBar.style.display = 'none';
    return;
  }

  const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail);
  const myName = myProfile ? myProfile.FullName : "Unknown";
  const firstName = myName.split(' ')[0];

  const mySmallGroups = appData.groups.filter(g => {
    if (!g.Coordinator) return false;
    const leaders = String(g.Coordinator).toLowerCase().split(',').map(s => s.trim());
    return leaders.includes(myName.toLowerCase());
  });

  const myMinistries = appData.ministries.filter(m => {
    if (!m.Coordinator) return false;
    const leaders = String(m.Coordinator).toLowerCase().split(',').map(s => s.trim());
    return leaders.includes(myName.toLowerCase());
  });

  const isCoordinator = mySmallGroups.length > 0 || myMinistries.length > 0;

  const financeGroup = appData.ministries.find(m => String(m.GroupName).toLowerCase() === 'finance');
  const isFinance = financeGroup && financeGroup.MembersList &&
    String(financeGroup.MembersList).toLowerCase().split(',').map(s => s.trim()).includes(myName.toLowerCase());

  function buildTeamButtons(containerId) {
    const teamsList = document.getElementById(containerId);
    if (!teamsList) return;

    let finalHTML = "";
    mySmallGroups.forEach(g => {
      const safeName = String(g.GroupName).replace(/'/g, "\\'");
      finalHTML += `
        <button onclick="openCoordinatorTeam('${safeName}', 'group')" class="w-full bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-lg flex items-center gap-4 hover:bg-slate-700 transition text-left mb-3">
          <div class="bg-teal-900/50 p-4 rounded-full text-teal-400 text-2xl w-14 h-14 flex items-center justify-center shrink-0"><i class="fa-solid fa-users-rays"></i></div>
          <div><h2 class="text-lg font-bold text-white">${g.GroupName}</h2><p class="text-xs text-slate-400">Small Group</p></div>
        </button>`;
    });

    myMinistries.forEach(m => {
      const safeName = String(m.GroupName).replace(/'/g, "\\'");
      finalHTML += `
        <button onclick="openCoordinatorTeam('${safeName}', 'ministry')" class="w-full bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-lg flex items-center gap-4 hover:bg-slate-700 transition text-left mb-3">
          <div class="bg-indigo-900/40 p-4 rounded-full text-indigo-400 text-2xl w-14 h-14 flex items-center justify-center shrink-0"><i class="fa-solid fa-church"></i></div>
          <div><h2 class="text-lg font-bold text-white">${m.GroupName}</h2><p class="text-xs text-slate-400">Ministry Group</p></div>
        </button>`;
    });

    teamsList.innerHTML = finalHTML;
  }

  if (ADMIN_EMAILS.includes(currentUserEmail)) {
    const welcomeText = document.getElementById('admin-welcome-name');
    if (welcomeText) welcomeText.innerText = firstName;

    const adminHybridSection = document.getElementById('admin-coordinator-section');
    if (isCoordinator && adminHybridSection) {
      adminHybridSection.classList.remove('hidden');
      buildTeamButtons('admin-teams-list');
    } else if (adminHybridSection) {
      adminHybridSection.classList.add('hidden');
    }
    if (masterDash) masterDash.classList.add('active');

  } else if (isFinance) {
    const welcomeText = document.getElementById('finance-welcome-name');
    if (welcomeText) welcomeText.innerText = firstName;

    const hybridSection = document.getElementById('finance-coordinator-section');
    if (isCoordinator && hybridSection) {
      hybridSection.classList.remove('hidden');
      buildTeamButtons('finance-teams-list');
    } else if (hybridSection) {
      hybridSection.classList.add('hidden');
    }
    if (financeDash) financeDash.classList.add('active');

  } else if (isCoordinator) {
    const welcomeText = document.getElementById('coord-welcome-name');
    if (welcomeText) welcomeText.innerText = firstName;
    buildTeamButtons('coord-teams-list');
    if (coordDash) coordDash.classList.add('active');

  } else {
    const welcomeText = document.getElementById('normal-welcome-name');
    if (welcomeText) welcomeText.innerText = firstName;
    if (normalDash) normalDash.classList.add('active');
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
    goHome();
    applySecurityRules();
    if (typeof renderGallery === 'function') renderGallery();
  } else {
    currentUserEmail = "";
    document.getElementById('nav-user-controls').classList.replace('flex', 'hidden');
    if (!window.isGuestMode) {
      document.getElementById('firebase-login-screen').style.display = 'flex';
    }
  }
});
