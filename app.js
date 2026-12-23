/* Soul Couples — Fast, Minimal Password Gate with Separate Ordered Photos & Videos */
(function () {
  'use strict';

  const PASSWORD = 'luttappi';
  const THEME_KEY = 'soul_couples_theme';
  const BATCH_SIZE = 24;

  const allPhotos = window.GALLERY_PHOTOS || [];
  const allVideos = window.GALLERY_VIDEOS || [];

  let activeTab = 'photos';   // 'photos' | 'videos'
  let sortOrder = 'newest';   // 'newest' | 'oldest'
  let currentList = [];
  let renderedCount = 0;
  let lastGroupMonth = null;
  let lastGroupGrid = null;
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
      resetAndRender();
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
    resetAndRender();
    window.scrollTo({ top: 0 });
  }

  $('order-btn').addEventListener('click', () => {
    sortOrder = sortOrder === 'newest' ? 'oldest' : 'newest';
    $('order-btn').textContent = sortOrder === 'newest' ? 'Newest first' : 'Oldest first';
    resetAndRender();
  });

  function buildOrderedList() {
    const base = activeTab === 'videos' ? allVideos : allPhotos;
    if (sortOrder === 'newest') return [...base];
    const dated = base.filter((x) => x.dated).reverse();
    const undated = base.filter((x) => !x.dated);
    return [...dated, ...undated];
  }

  /* ---------- Incremental Render (Zero DOM Destroy / Zero Lag) ---------- */
  function resetAndRender() {
    currentList = buildOrderedList();
    renderedCount = 0;
    lastGroupMonth = null;
    lastGroupGrid = null;
    $('gallery').innerHTML = '';
    appendNextBatch();
  }

  function appendNextBatch() {
    if (renderedCount >= currentList.length) {
      $('load-more-wrap').hidden = true;
      return;
    }

    const container = $('gallery');
    const isVideos = activeTab === 'videos';
    const end = Math.min(renderedCount + BATCH_SIZE, currentList.length);
    const frag = document.createDocumentFragment();

    for (let i = renderedCount; i < end; i++) {
      const item = currentList[i];
      if (!lastGroupGrid || lastGroupMonth !== item.month) {
        const section = document.createElement('section');
        section.className = 'month-group';

        const heading = document.createElement('h2');
        heading.className = 'month-heading';
        heading.textContent = item.monthLabel;
        section.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = isVideos ? 'grid-videos' : 'grid-photos';
        section.appendChild(grid);

        frag.appendChild(section);
        lastGroupMonth = item.month;
        lastGroupGrid = grid;
      }

      lastGroupGrid.appendChild(isVideos ? createVideoCard(item, i) : createPhotoCard(item, i));
    }

    container.appendChild(frag);
    renderedCount = end;
    $('load-more-wrap').hidden = renderedCount >= currentList.length;
  }

  function createPhotoCard(item, idx) {
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.title = item.dateLabel || item.name;
    card.addEventListener('click', () => openLightbox(idx));

    const img = document.createElement('img');
    img.src = item.thumb || item.src;
    img.alt = item.dateLabel || 'Photo';
    img.loading = idx < 8 ? 'eager' : 'lazy';
    img.decoding = 'async';
    if (idx >= 12 && 'fetchPriority' in img) {
      img.fetchPriority = 'low';
    }

    img.addEventListener('error', () => {
      // If lightweight thumbnail failed, try original file once before showing fallback
      if (item.thumb && img.dataset.retried !== '1') {
        img.dataset.retried = '1';
        img.src = item.src;
        return;
      }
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

  /* ---------- Smooth Infinite Scroll ---------- */
  $('load-more-btn').addEventListener('click', appendNextBatch);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !$('app').hidden && renderedCount < currentList.length) {
        appendNextBatch();
      }
    }, { rootMargin: '400px' });
    io.observe($('load-more-wrap'));
  }

  /* ---------- Lightbox (Loads Full Resolution Only On Click) ---------- */
  function openLightbox(idx) {
    if (!currentList.length) return;
    currentIndex = (idx + currentList.length) % currentList.length;
    const item = currentList[currentIndex];

    const img = $('lb-img');
    const vid = $('lb-video');
    const heic = $('lb-heic-note');

    img.hidden = true;
    img.removeAttribute('src');
    heic.hidden = true;
    vid.pause();
    vid.removeAttribute('src');
    vid.hidden = true;

    if (activeTab === 'videos') {
      vid.preload = 'metadata';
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
      img.decoding = 'async';
      img.src = item.src;
      img.alt = item.dateLabel || item.name;
      img.hidden = false;
    }

    const pos = `${currentIndex + 1} / ${currentList.length}`;
    $('lb-meta').textContent = item.dateLabel ? `${pos}  ·  ${item.dateLabel}` : pos;
    $('lightbox').hidden = false;
  }

  function closeLightbox() {
    const img = $('lb-img');
    const vid = $('lb-video');
    img.removeAttribute('src');
    img.hidden = true;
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
