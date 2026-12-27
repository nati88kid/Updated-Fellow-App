// ==========================================
// 1. PUBLIC FILMSTRIP GALLERY & MEDIA WORKSPACE
// ==========================================
function renderGallery() {
  const canManage = typeof canUserManageGallery === 'function' ? canUserManageGallery() : false;
  const photos = appData.gallery ? [...appData.gallery].reverse() : [];

  // A. Public Home Filmstrip (100% clean, no admin buttons)
  const publicContainers = document.querySelectorAll('.dynamic-public-gallery');
  if (photos.length === 0) {
    publicContainers.forEach(container => {
      container.innerHTML = "";
      container.classList.add('hidden');
    });
  } else {
    let html = `
      <div class="flex items-center justify-between mb-2.5 px-1">
        <p class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Recent Highlights</p>
        <span class="text-[11px] font-semibold text-slate-400">${photos.length} photos</span>
      </div>
      <div class="flex overflow-x-auto gap-3 pb-3 snap-x snap-mandatory scroll-smooth no-scrollbar">
    `;

    photos.forEach((photo, index) => {
      html += `
        <div onclick="openLightbox(${index})" class="shrink-0 w-60 h-40 snap-start bg-white rounded-2xl border border-slate-200 overflow-hidden relative shadow-xs cursor-pointer group">
          <img src="${photo.PhotoUrl}" alt="Fellowship photo" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-3 pt-8 pointer-events-none">
            <p class="text-white text-xs font-semibold truncate">${photo.Caption || "Fellowship Moment"}</p>
          </div>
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
          if (maxScroll <= 10) return;
          if (scrollBox.scrollLeft >= maxScroll - 10) {
            scrollBox.scrollTo({ left: 0, behavior: 'smooth' });
          } else {
            scrollBox.scrollBy({ left: 252, behavior: 'smooth' });
          }
        }, 4000);
      }
    });
  }

  // B. Dedicated Media Manager Grid (Menu -> Media & Photos)
  const manageGrid = document.getElementById('gallery-manage-grid');
  if (manageGrid) {
    if (photos.length === 0) {
      manageGrid.innerHTML = `<div class="col-span-2 swiss-card p-6 text-center text-sm text-slate-400">No photos uploaded yet.</div>`;
    } else {
      manageGrid.innerHTML = photos.map((photo, index) => {
        const safePhotoId = String(photo.PhotoId).replace(/'/g, "\\'");
        const delBtn = canManage
          ? `<button onclick="event.stopPropagation(); deleteGalleryPhoto('${safePhotoId}')" class="absolute top-2 right-2 bg-white/95 hover:bg-red-600 text-red-600 hover:text-white w-8 h-8 rounded-full flex items-center justify-center shadow-md transition"><i class="fa-solid fa-trash text-xs"></i></button>`
          : '';
        return `
          <div onclick="openLightbox(${index})" class="relative rounded-2xl overflow-hidden bg-white border border-slate-200 aspect-[4/3] shadow-xs cursor-pointer group">
            <img src="${photo.PhotoUrl}" alt="Gallery item" class="w-full h-full object-cover">
            <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-2.5 pt-6 pointer-events-none">
              <p class="text-white text-[11px] font-semibold truncate">${photo.Caption || "Fellowship Moment"}</p>
            </div>
            ${delBtn}
          </div>
        `;
      }).join('');
    }
  }
}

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
  if (capEl) capEl.innerText = photo.Caption || "Fellowship Moment";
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
      alert("Upload successful! The gallery has been updated.");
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
