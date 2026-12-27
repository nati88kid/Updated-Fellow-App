// ==========================================
// 1. PUBLIC PHOTO GALLERY & MEDIA MANAGER
// ==========================================
function renderGallery() {
  const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail);
  const myName = myProfile ? myProfile.FullName : null;
  let canManageGallery = ADMIN_EMAILS.includes(currentUserEmail);

  if (myName) {
    const mediaGroup = appData.ministries.find(m => String(m.GroupName).trim().toLowerCase() === 'media');
    if (mediaGroup) {
      const coords = String(mediaGroup.Coordinator || "").toLowerCase();
      const mems = String(mediaGroup.MembersList || "").toLowerCase();
      const me = myName.toLowerCase();
      if (coords.includes(me) || mems.includes(me)) {
        canManageGallery = true;
      }
    }
  }

  const managerWidgets = document.querySelectorAll('.gallery-manager-widget');
  managerWidgets.forEach(widget => {
    if (canManageGallery) widget.classList.remove('hidden');
    else widget.classList.add('hidden');
  });

  const publicContainers = document.querySelectorAll('.dynamic-public-gallery');
  if (!appData.gallery || appData.gallery.length === 0) {
    publicContainers.forEach(container => {
      container.innerHTML = "";
      container.classList.add('hidden');
    });
    return;
  }

  let html = `
    <div class="flex items-center gap-2 mb-3 ml-2 pr-2">
      <i class="fa-solid fa-camera-retro text-slate-500 text-sm"></i>
      <h3 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Recent Highlights</h3>
    </div>
    <div class="flex overflow-x-auto gap-4 pb-4 snap-x snap-mandatory scroll-smooth custom-scrollbar">
  `;

  const photos = [...appData.gallery].reverse();
  photos.forEach((photo, index) => {
    const safePhotoId = String(photo.PhotoId).replace(/'/g, "\\'");
    const deleteBtn = canManageGallery
      ? `<button onclick="event.stopPropagation(); deleteGalleryPhoto('${safePhotoId}')" class="absolute top-2 right-2 bg-red-600/90 hover:bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-lg backdrop-blur-sm transition"><i class="fa-solid fa-trash text-xs"></i></button>`
      : '';

    html += `
      <div class="shrink-0 w-64 h-40 snap-center bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden relative shadow-lg group">
        <img src="${photo.PhotoUrl}" onclick="openLightbox(${index})" alt="Event" class="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-300">
        <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-3 pt-8 pointer-events-none">
          <p class="text-white text-xs font-bold drop-shadow-md">${photo.Caption || "Fellowship Event"}</p>
        </div>
        ${deleteBtn}
      </div>
    `;
  });
  html += `</div>`;

  publicContainers.forEach(container => {
    container.innerHTML = html;
    container.classList.remove('hidden');

    const scrollBox = container.querySelector('.overflow-x-auto');
    if (scrollBox) {
      if (scrollBox.slideInterval) clearInterval(scrollBox.slideInterval);
      scrollBox.slideInterval = setInterval(() => {
        if (scrollBox.matches(':hover') || scrollBox.matches(':active')) return;
        const maxScroll = scrollBox.scrollWidth - scrollBox.clientWidth;
        if (scrollBox.scrollLeft >= maxScroll - 10) {
          scrollBox.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          scrollBox.scrollBy({ left: 272, behavior: 'smooth' });
        }
      }, 3500);
    }
  });
}

// Delete a photo from the gallery (matches backend deleteGalleryPhoto)
function deleteGalleryPhoto(photoId) {
  confirmAction('Delete this photo from the gallery?', async function() {
    setStatus("Deleting photo...", false, true);
    const res = await apiCall('deleteGalleryPhoto', { photoId: photoId });
    if (res && res.ok) {
      await loadAllData();
    } else {
      alert("Could not delete photo: " + (res ? res.error : "Unknown error"));
    }
  });
}

// ==========================================
// 2. FULLSCREEN PHOTO LIGHTBOX
// ==========================================
let currentLightboxIndex = 0;
let lightboxPhotos = [];

function openLightbox(index) {
  lightboxPhotos = [...appData.gallery].reverse();
  currentLightboxIndex = index;
  updateLightboxUI();

  const modal = document.getElementById('photo-lightbox-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeLightbox() {
  const modal = document.getElementById('photo-lightbox-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function changeLightboxImage(direction) {
  if (window.event) window.event.stopPropagation();

  currentLightboxIndex += direction;
  if (currentLightboxIndex < 0) currentLightboxIndex = lightboxPhotos.length - 1;
  if (currentLightboxIndex >= lightboxPhotos.length) currentLightboxIndex = 0;

  updateLightboxUI();
}

function updateLightboxUI() {
  if (lightboxPhotos.length === 0) return;
  const photo = lightboxPhotos[currentLightboxIndex];

  const imgEl = document.getElementById('lightbox-img');
  const capEl = document.getElementById('lightbox-caption');

  if (imgEl) imgEl.src = photo.PhotoUrl;
  if (capEl) capEl.innerText = photo.Caption || "Fellowship Event";
}

// ==========================================
// 3. MULTI-PHOTO COMPRESSOR & UPLOADER
// ==========================================
async function uploadToGallery(btn) {
  const widget = btn.closest('.gallery-manager-widget');
  const fileInput = widget.querySelector('.gallery-upload-input');
  const caption = widget.querySelector('.gallery-caption-input').value;
  const files = fileInput.files;
  if (files.length === 0) return alert("Please select at least one photo from your gallery!");

  setStatus("Compressing & Uploading...", false, true);
  const loader = document.getElementById('global-loading-screen');
  if (loader) loader.classList.remove('hidden');

  const myProfile = appData.members.find(m => String(m.Email).trim().toLowerCase() === currentUserEmail);
  const uploaderName = myProfile ? myProfile.FullName : currentUserEmail;

  try {
    const imagesArray = [];

    for (let file of files) {
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1200;
            const MAX_HEIGHT = 1200;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
            } else {
              if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            resolve(dataUrl.split(',')[1]);
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
      imagesArray.push({ base64: base64 });
    }

    const res = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: JSON.stringify({
        action: "uploadGallery",
        caption: caption,
        uploaderName: uploaderName,
        images: imagesArray
      })
    }).then(r => r.json());

    if (res && res.ok) {
      fileInput.value = "";
      widget.querySelector('.gallery-caption-input').value = "";
      alert("Upload successful! 📸 The gallery has been updated.");
      await loadAllData();
    } else {
      alert("Upload failed: " + (res ? res.error : "Unknown error"));
    }
  } catch (error) {
    console.error("Upload Error:", error);
    alert("Network error while uploading. Please ensure your internet connection is stable.");
  } finally {
    if (loader) loader.classList.add('hidden');
    setStatus("Synced with Google Sheet");
  }
}
