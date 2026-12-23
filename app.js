/* Soul Couples — Minimal Password Gate with Separate Ordered Photos & Videos */
(function () {
  'use strict';

  const PASSWORD = 'luttappi';
  const THEME_KEY = 'soul_couples_theme';
  const BATCH_SIZE = 48;

  const allPhotos = window.GALLERY_PHOTOS || [];
  const allVideos = window.GALLERY_VIDEOS || [];

  let activeTab = 'photos';   // 'photos' | 'videos'
  let sortOrder = 'newest';   // 'newest' | 'oldest'
  let currentList = [];
  let visibleCount = BATCH_SIZE;
  let currentIndex = -1;

  const $ = (id) => document.getElementById(id);

  /* ---------- Theme ---------- */
  document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) || 'dark';
  $('theme-btn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
  });

  /* ---------- Counts ---------- */
  $('photos-count').textContent = allPhotos.length;
  $('videos-count').textContent = allVideos.length;

  /* ---------- Simple Password Match ---------- */
  $('toggle-pw').addEventListener('click', () => {
    const inp = $('password-input');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  $('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('password-input').value.trim();
    if (val === PASSWORD) {
      $('error-msg').hidden = true;
      $('password-input').value = '';
      $('lock-screen').hidden = true;
      $('app').hidden = false;
      renderGallery(true);
    } else {
      $('error-msg').hidden = false;
      const card = $('lock-card');
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      $('password-input').select();
    }
  });

  $('lock-btn').addEventListener('click', () => {
    closeLightbox();
    $('app').hidden = true;
    $('lock-screen').hidden = false;
    $('error-msg').hidden = true;
    $('password-input').focus();
  });

  /* ---------- Tabs & Sort Order ---------- */
  $('tab-photos').addEventListener('click', () => switchTab('photos'));
  $('tab-videos').addEventListener('click', () => switchTab('videos'));

  function switchTab(tab) {
    if (activeTab === tab) return;
    activeTab = tab;
    $('tab-photos').classList.toggle('active', tab === 'photos');
    $('tab-videos').classList.toggle('active', tab === 'videos');
    renderGallery(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  $('order-btn').addEventListener('click', () => {
    sortOrder = sortOrder === 'newest' ? 'oldest' : 'newest';
    $('order-btn').textContent = sortOrder === 'newest' ? 'Newest first' : 'Oldest first';
    renderGallery(true);
  });

  function buildOrderedList() {
    const base = activeTab === 'videos' ? allVideos : allPhotos;
    if (sortOrder === 'newest') return [...base];
    const dated = base.filter((x) => x.dated).reverse();
    const undated = base.filter((x) => !x.dated);
    return [...dated, ...undated];
  }

  /* ---------- Render Grouped Gallery ---------- */
  function renderGallery(resetCount = false) {
    if (resetCount) visibleCount = BATCH_SIZE;
    currentList = buildOrderedList();

    const slice = currentList.slice(0, visibleCount);
    const container = $('gallery');
    container.innerHTML = '';

    // Group visible items by month/year while preserving order
    const groups = [];
    for (let i = 0; i < slice.length; i++) {
      const item = slice[i];
      let last = groups[groups.length - 1];
      if (!last || last.month !== item.month) {
        last = { month: item.month, label: item.monthLabel, entries: [] };
        groups.push(last);
      }
      last.entries.push({ item, idx: i });
    }

    const isVideos = activeTab === 'videos';

    for (const group of groups) {
      const section = document.createElement('section');
      section.className = 'month-group';

      const heading = document.createElement('h2');
      heading.className = 'month-heading';
      heading.textContent = group.label;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = isVideos ? 'grid-videos' : 'grid-photos';

      for (const { item, idx } of group.entries) {
        grid.appendChild(isVideos ? createVideoCard(item, idx) : createPhotoCard(item, idx));
      }

      section.appendChild(grid);
      container.appendChild(section);
    }

    $('load-more-wrap').hidden = visibleCount >= currentList.length;
  }

  function createPhotoCard(item, idx) {
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.title = item.dateLabel || item.name;
    card.addEventListener('click', () => openLightbox(idx));

    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.dateLabel || 'Photo';
    img.loading = 'lazy';
    img.decoding = 'async';

    img.addEventListener('error', () => {
      img.remove();
      const fallback = document.createElement('div');
      fallback.className = 'heic-tile';
      const label = item.ext === '.heic' ? 'HEIC' : 'Unavailable';
      fallback.innerHTML = `<span>${label}</span><div>${item.name}</div>`;
      card.appendChild(fallback);
    });

    card.appendChild(img);
    return card;
  }

  function createVideoCard(item, idx) {
    const card = document.createElement('div');
    card.className = 'video-card';
    card.addEventListener('click', () => openLightbox(idx));

    const play = document.createElement('div');
    play.className = 'video-play';
    play.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><polygon points="7 4 20 12 7 20 7 4"/></svg>';

    const info = document.createElement('div');
    info.className = 'video-info';

    const label = document.createElement('div');
    label.className = 'video-label';
    label.textContent = `Video ${String(idx + 1).padStart(2, '0')}`;

    const sub = document.createElement('div');
    sub.className = 'video-sub';
    sub.textContent = item.dateLabel ? `${item.dateLabel} · ${item.sizeMB} MB` : `${item.name} · ${item.sizeMB} MB`;

    info.appendChild(label);
    info.appendChild(sub);
    card.appendChild(play);
    card.appendChild(info);
    return card;
  }

  /* ---------- Progressive Scroll Loading ---------- */
  $('load-more-btn').addEventListener('click', () => {
    visibleCount += BATCH_SIZE;
    renderGallery(false);
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !$('app').hidden && visibleCount < currentList.length) {
        visibleCount += BATCH_SIZE;
        renderGallery(false);
      }
    }, { rootMargin: '300px' });
    io.observe($('load-more-wrap'));
  }

  /* ---------- Lightbox ---------- */
  function openLightbox(idx) {
    if (!currentList.length) return;
    currentIndex = (idx + currentList.length) % currentList.length;
    const item = currentList[currentIndex];

    const img = $('lb-img');
    const vid = $('lb-video');
    const heic = $('lb-heic-note');

    img.hidden = true;
    heic.hidden = true;
    vid.pause();
    vid.removeAttribute('src');
    vid.hidden = true;

    if (activeTab === 'videos') {
      vid.src = item.src;
      vid.hidden = false;
      vid.play().catch(() => {});
    } else if (item.ext === '.heic') {
      img.src = item.src;
      img.alt = item.dateLabel || item.name;
      img.onerror = () => {
        img.hidden = true;
        $('lb-heic-link').href = item.src;
        heic.hidden = false;
      };
      img.hidden = false;
    } else {
      img.onerror = null;
      img.src = item.src;
      img.alt = item.dateLabel || item.name;
      img.hidden = false;
    }

    const pos = `${currentIndex + 1} / ${currentList.length}`;
    $('lb-meta').textContent = item.dateLabel ? `${pos}  ·  ${item.dateLabel}` : pos;
    $('lightbox').hidden = false;
  }

  function closeLightbox() {
    const vid = $('lb-video');
    vid.pause();
    vid.removeAttribute('src');
    vid.load();
    $('lightbox').hidden = true;
    currentIndex = -1;
  }

  $('lb-close').addEventListener('click', closeLightbox);
  $('lb-prev').addEventListener('click', () => openLightbox(currentIndex - 1));
  $('lb-next').addEventListener('click', () => openLightbox(currentIndex + 1));
  $('lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });

  document.addEventListener('keydown', (e) => {
    if ($('lightbox').hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openLightbox(currentIndex - 1);
    if (e.key === 'ArrowRight') openLightbox(currentIndex + 1);
  });
})();
