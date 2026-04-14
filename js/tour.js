/* ═══════════════════════════════════════════════════════════════════════
   WYSTAWA 303 – tour.js
   Logika wirtualnego spaceru: nawigacja, hotspoty, eksponaty
   ═══════════════════════════════════════════════════════════════════════ */

'use strict';

/* ── STAN ──────────────────────────────────────────────────────────── */
const state = {
  data: null,          // Sparsowany tour.json
  currentScene: 0,     // Indeks aktualnej sceny w tablicy scenes
  view: 'welcome'      // 'welcome' | 'scene' | 'exhibit'
};

/* ── ODNIESIENIA DO ELEMENTÓW DOM ──────────────────────────────────── */
const dom = {
  viewWelcome:    document.getElementById('view-welcome'),
  viewScene:      document.getElementById('view-scene'),
  viewExhibit:    document.getElementById('view-exhibit'),
  welcomeTitle:   document.getElementById('welcome-title'),
  welcomeSubtitle:document.getElementById('welcome-subtitle'),
  btnStart:       document.getElementById('btn-start'),
  btnBackHome:    document.getElementById('btn-back-to-welcome'),
  sceneProgress:  document.getElementById('scene-progress'),
  sceneContainer: document.getElementById('scene-container'),
  sceneImage:     document.getElementById('scene-image'),
  btnPrev:        document.getElementById('btn-prev'),
  btnNext:        document.getElementById('btn-next'),
  navDots:        document.querySelector('.scene-nav-hint'),
  exhibitNumber:  document.getElementById('exhibit-number'),
  exhibitTitle:   document.getElementById('exhibit-title'),
  exhibitDesc:    document.getElementById('exhibit-description'),
  btnCloseExhibit:document.getElementById('btn-close-exhibit'),
  overlay:        document.getElementById('transition-overlay')
};

/* ══════════════════════════════════════════════════════════════════════
   INICJALIZACJA
   ══════════════════════════════════════════════════════════════════════ */
async function init() {
  try {
    const response = await fetch('data/tour.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.data = await response.json();
  } catch (err) {
    showError('Nie udało się załadować danych wystawy.', err.message);
    return;
  }

  // Wypełnij dane powitalne
  if (state.data.title)    dom.welcomeTitle.textContent   = state.data.title;
  if (state.data.subtitle) dom.welcomeSubtitle.textContent = state.data.subtitle;

  // Rejestruj eventy
  registerEvents();

  // Routing – sprawdź hash URL
  const hash = window.location.hash.replace('#', '');
  const sceneIndex = state.data.scenes.findIndex(s => s.id === hash);

  if (sceneIndex >= 0) {
    showScene(sceneIndex, true);
  } else {
    showView('welcome');
  }
}

/* ══════════════════════════════════════════════════════════════════════
   REJESTRACJA EVENTÓW
   ══════════════════════════════════════════════════════════════════════ */
function registerEvents() {
  // Powitanie
  dom.btnStart.addEventListener('click', () => {
    showScene(0);
  });

  // Powrót do powitania
  dom.btnBackHome.addEventListener('click', () => {
    if (state.view === 'exhibit') closeExhibit();
    setTimeout(() => showView('welcome'), state.view === 'exhibit' ? 380 : 0);
    history.pushState('', document.title, window.location.pathname);
  });

  // Nawigacja scen
  dom.btnPrev.addEventListener('click', goPrev);
  dom.btnNext.addEventListener('click', goNext);

  // Zamknięcie eksponatu
  dom.btnCloseExhibit.addEventListener('click', closeExhibit);

  // Kliknięcie na tle eksponatu (obszar powyżej panelu) zamyka
  dom.viewExhibit.addEventListener('click', (e) => {
    if (e.target === dom.viewExhibit) closeExhibit();
  });

  // Obsługa przycisku Wstecz w przeglądarce
  window.addEventListener('hashchange', handleHashChange);

  // Swipe (nawigacja gestami)
  registerSwipe();

  // Klawiatura
  document.addEventListener('keydown', handleKeydown);
}

/* ── SWIPE (DOTYK) ─────────────────────────────────────────────────── */
function registerSwipe() {
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;

  dom.viewScene.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchStartTime = Date.now();
  }, { passive: true });

  dom.viewScene.addEventListener('touchend', (e) => {
    if (state.view !== 'scene') return;

    const deltaX = e.changedTouches[0].clientX - touchStartX;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    const elapsed = Date.now() - touchStartTime;

    // Tylko szybkie, poziome swipe (nie pionowe przewijanie)
    if (elapsed < 400 && Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  }, { passive: true });
}

/* ── KLAWIATURA ───────────────────────────────────────────────────── */
function handleKeydown(e) {
  if (state.view === 'scene') {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goNext();
    if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   goPrev();
    if (e.key === 'Escape') showView('welcome');
  }
  if (state.view === 'exhibit') {
    if (e.key === 'Escape') closeExhibit();
  }
}

/* ── HASH CHANGE ─────────────────────────────────────────────────── */
function handleHashChange() {
  const hash = window.location.hash.replace('#', '');
  if (!hash) {
    showView('welcome');
    return;
  }
  const idx = state.data.scenes.findIndex(s => s.id === hash);
  if (idx >= 0 && idx !== state.currentScene) {
    showScene(idx, true);
  }
}

/* ══════════════════════════════════════════════════════════════════════
   PRZEŁĄCZANIE WIDOKÓW
   ══════════════════════════════════════════════════════════════════════ */
function showView(name) {
  // Ukryj wszystkie
  dom.viewWelcome.classList.remove('active');
  dom.viewScene.classList.remove('active');
  dom.viewExhibit.classList.remove('active');

  state.view = name;

  if (name === 'welcome') dom.viewWelcome.classList.add('active');
  if (name === 'scene')   dom.viewScene.classList.add('active');
  if (name === 'exhibit') {
    // Scena musi być widoczna pod panelem eksponatu
    dom.viewScene.classList.add('active');
    dom.viewExhibit.classList.add('active');
  }
}

/* ══════════════════════════════════════════════════════════════════════
   SCENY
   ══════════════════════════════════════════════════════════════════════ */
function showScene(index, skipTransition = false) {
  const scenes = state.data.scenes;
  if (index < 0 || index >= scenes.length) return;

  state.currentScene = index;
  const scene = scenes[index];

  if (skipTransition) {
    renderScene(scene);
    showView('scene');
  } else {
    fadeOut(() => {
      renderScene(scene);
      showView('scene');
      fadeIn();
    });
  }

  updateHash(scene.id);
}

function renderScene(scene) {
  // Zdjęcie
  dom.sceneImage.src = scene.image;
  dom.sceneImage.alt = scene.alt || '';

  // Hotspoty
  renderHotspots(scene);

  // Kontrolki nawigacji
  updateNavButtons();
  updateProgress();
  updateDots();
}

/* ── HOTSPOTY ──────────────────────────────────────────────────────── */
function renderHotspots(scene) {
  // Usuń stare hotspoty (wszystkie przyciski z klasą hotspot-marker)
  const old = dom.sceneContainer.querySelectorAll('.hotspot-marker');
  old.forEach(el => el.remove());

  if (!scene.hotspots || !scene.hotspots.length) return;

  const exhibits = state.data.exhibits;

  scene.hotspots.forEach((hs, idx) => {
    const exhibit = exhibits[hs.exhibitId];
    if (!exhibit) {
      console.warn(`Brak eksponatu o id: ${hs.exhibitId}`);
      return;
    }

    const btn = document.createElement('button');
    btn.className = 'hotspot-marker';
    btn.style.left = `${hs.x}%`;
    btn.style.top  = `${hs.y}%`;
    btn.dataset.exhibit = hs.exhibitId;
    btn.setAttribute('aria-label', `Eksponat: ${exhibit.title}`);
    // Dodaj opóźnienie animacji żeby hotspoty "pojawiały się" stopniowo
    btn.style.animationDelay = `${idx * 0.3}s`;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      showExhibit(hs.exhibitId);
    });

    dom.sceneContainer.appendChild(btn);
  });
}

/* ── NAWIGACJA ─────────────────────────────────────────────────────── */
function goNext() {
  if (state.view === 'exhibit') closeExhibit();
  const next = state.currentScene + 1;
  if (next < state.data.scenes.length) {
    showScene(next);
  }
}

function goPrev() {
  if (state.view === 'exhibit') closeExhibit();
  const prev = state.currentScene - 1;
  if (prev >= 0) {
    showScene(prev);
  }
}

function updateNavButtons() {
  const total = state.data.scenes.length;
  dom.btnPrev.disabled = (state.currentScene === 0);
  dom.btnNext.disabled = (state.currentScene >= total - 1);
}

function updateProgress() {
  const total = state.data.scenes.length;
  dom.sceneProgress.textContent = `${state.currentScene + 1} / ${total}`;
}

function updateDots() {
  const total = state.data.scenes.length;
  const maxDots = 9; // maksymalnie tylu kropek

  dom.navDots.innerHTML = '';

  if (total <= 1) return;

  const show = Math.min(total, maxDots);
  const current = state.currentScene;

  for (let i = 0; i < show; i++) {
    // Mapowanie indeksów gdy jest więcej scen niż kropek
    const sceneIdx = total <= maxDots
      ? i
      : Math.round(i * (total - 1) / (maxDots - 1));

    const dot = document.createElement('span');
    dot.className = 'nav-hint-dot' + (sceneIdx === current ? ' active' : '');
    dom.navDots.appendChild(dot);
  }
}

/* ── URL HASH ──────────────────────────────────────────────────────── */
function updateHash(sceneId) {
  const newUrl = window.location.pathname + '#' + sceneId;
  history.pushState({ sceneId }, '', newUrl);
}

/* ══════════════════════════════════════════════════════════════════════
   EKSPONATY
   ══════════════════════════════════════════════════════════════════════ */
function showExhibit(exhibitId) {
  const exhibit = state.data.exhibits[exhibitId];
  if (!exhibit) return;

  // Numer eksponatu (kolejność w scenie)
  const scene = state.data.scenes[state.currentScene];
  const hsIdx = scene.hotspots.findIndex(h => h.exhibitId === exhibitId);
  const exhibitKeys = Object.keys(state.data.exhibits);
  const globalIdx = exhibitKeys.indexOf(exhibitId);

  dom.exhibitNumber.textContent = `Eksponat ${globalIdx + 1}`;
  dom.exhibitTitle.textContent = exhibit.title;

  // Zamień \n na akapity
  const paragraphs = (exhibit.description || '').split('\n\n');
  dom.exhibitDesc.innerHTML = paragraphs
    .map(p => `<p>${escapeHtml(p.trim())}</p>`)
    .join('');

  showView('exhibit');
}

function closeExhibit() {
  dom.viewExhibit.classList.remove('active');
  state.view = 'scene';
  // Panel zsuwa się – po animacji możemy zostawić go ukrytym
}

/* ══════════════════════════════════════════════════════════════════════
   EFEKTY PRZEJŚCIA
   ══════════════════════════════════════════════════════════════════════ */
function fadeOut(callback) {
  dom.overlay.classList.add('fading');
  setTimeout(callback, 260);
}

function fadeIn() {
  setTimeout(() => {
    dom.overlay.classList.remove('fading');
  }, 60);
}

/* ══════════════════════════════════════════════════════════════════════
   KOMUNIKAT BŁĘDU
   ══════════════════════════════════════════════════════════════════════ */
function showError(message, detail = '') {
  const el = document.createElement('div');
  el.className = 'error-message';
  el.innerHTML = `
    <h2>Błąd ładowania</h2>
    <p>${escapeHtml(message)}</p>
    ${detail ? `<p style="font-size:0.75rem;opacity:0.6">${escapeHtml(detail)}</p>` : ''}
  `;
  document.body.appendChild(el);
}

/* ══════════════════════════════════════════════════════════════════════
   UTILS
   ══════════════════════════════════════════════════════════════════════ */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── START ─────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);
