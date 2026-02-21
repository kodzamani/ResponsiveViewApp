/**
 * Renderer process — drives the viewport grid UI.
 *
 * All Electron access goes through window.electronAPI (set by mainPreload).
 * Webview guest pages communicate via ipc-message events.
 */
(function () {
  'use strict';

  /* ── DOM refs ───────────────────────────────────────── */
  const welcomeScreen  = document.getElementById('welcome-screen');
  const welcomeNewBtn  = document.getElementById('welcome-new-btn');
  const recentListEl   = document.getElementById('recent-list');
  const recentEmptyEl  = document.getElementById('recent-empty');
  const recentClearBtn = document.getElementById('recent-clear-btn');

  const loadingOverlay = document.getElementById('loading-overlay');

  const urlModal   = document.getElementById('url-modal');
  const urlForm    = document.getElementById('url-form');
  const urlInput   = document.getElementById('url-input');
  const urlError   = document.getElementById('url-error');

  const toolbar        = document.getElementById('toolbar');
  const activeUrlSpan  = document.getElementById('active-url');
  const toolbarNewBtn  = document.getElementById('toolbar-new-btn');
  const syncCheckbox       = document.getElementById('sync-checkbox');
  const presetDropdownBtn  = document.getElementById('preset-dropdown-btn');
  const presetDropdownMenu = document.getElementById('preset-dropdown-menu');
  const grid               = document.getElementById('viewport-grid');

  const screenshotBtn      = document.getElementById('screenshot-btn');
  const screenshotDropdown  = document.getElementById('screenshot-dropdown');
  const screenshotDropdownMenu = document.getElementById('screenshot-dropdown-menu');
  const ssVisibleBtn       = document.getElementById('ss-visible-btn');
  const ssFullpageBtn      = document.getElementById('ss-fullpage-btn');
  const screenshotProgress = document.getElementById('screenshot-progress');
  const screenshotProgressText = document.getElementById('screenshot-progress-text');
  const toastEl            = document.getElementById('toast');

  /* ── State ──────────────────────────────────────────── */
  let presets    = [];
  let pendingPresets = []; // Gecici state - Apply'a basilana kadar
  let currentUrl = '';
  let recentUrls = []; // [{url, title, timestamp}]
  const RECENT_KEY = 'recentUrls';
  const PRESET_SELECTION_KEY = 'presetSelection';
  const MAX_RECENT = 10;
  const LOAD_TIMEOUT = 15000;
  const contentDimensions = {}; // { [deviceId]: { contentWidth, contentHeight } }

  /* ── Recent URLs helpers ────────────────────────────── */
  function loadRecentUrls() {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      recentUrls = raw ? JSON.parse(raw) : [];
    } catch {
      recentUrls = [];
    }
  }

  function saveRecentUrls() {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentUrls));
  }

  function addRecentUrl(url) {
    // Remove duplicate if exists
    recentUrls = recentUrls.filter((r) => r.url !== url);
    // Add to top
    let title;
    try {
      title = new URL(url).hostname;
    } catch {
      title = url;
    }
    recentUrls.unshift({ url, title, timestamp: Date.now() });
    // Cap at max
    if (recentUrls.length > MAX_RECENT) {
      recentUrls = recentUrls.slice(0, MAX_RECENT);
    }
    saveRecentUrls();
  }

  function clearRecentUrls() {
    recentUrls = [];
    saveRecentUrls();
    renderRecentList();
  }

  /* ── Preset selection helpers ───────────────────────── */
  function loadPresetSelection() {
    try {
      const raw = localStorage.getItem(PRESET_SELECTION_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function savePresetSelection() {
    const selection = {};
    presets.forEach((p) => {
      selection[p.id] = p.enabled;
    });
    localStorage.setItem(PRESET_SELECTION_KEY, JSON.stringify(selection));
  }

  function renderRecentList() {
    recentListEl.innerHTML = '';
    if (recentUrls.length === 0) {
      recentEmptyEl.hidden = false;
      return;
    }
    recentEmptyEl.hidden = true;
    recentUrls.forEach((r) => {
      const li = document.createElement('li');
      const ago = formatTimeAgo(r.timestamp);
      li.innerHTML =
        `<span class="recent-host">${escapeHtml(r.title)}</span>` +
        `<span class="recent-url">${escapeHtml(r.url)}</span>` +
        `<span class="recent-time">${ago}</span>`;
      li.addEventListener('click', () => navigateToUrl(r.url));
      recentListEl.appendChild(li);
    });
  }

  function formatTimeAgo(ts) {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  /* ── Screen transitions ─────────────────────────────── */
  function showWelcome() {
    welcomeScreen.hidden = false;
    toolbar.hidden = true;
    grid.hidden = true;
    loadingOverlay.hidden = true;
    urlModal.hidden = true;
    renderRecentList();
  }

  function showMainApp() {
    welcomeScreen.hidden = true;
    toolbar.hidden = false;
    grid.hidden = false;
  }

  function showLoading() {
    loadingOverlay.hidden = false;
  }

  function hideLoading() {
    loadingOverlay.hidden = true;
  }

  function showUrlModal() {
    urlModal.hidden = false;
    urlInput.value = '';
    hideError();
    // Focus input after it becomes visible
    setTimeout(() => urlInput.focus(), 50);
  }

  function hideUrlModal() {
    urlModal.hidden = true;
    urlInput.value = '';
    hideError();
  }

  /* ── Navigation ─────────────────────────────────────── */
  function navigateToUrl(raw) {
    hideError();
    const trimmed = raw.trim();
    if (!trimmed) return;

    hideUrlModal();
    showMainApp();
    showLoading();

    localStorage.setItem('lastUrl', trimmed);
    addRecentUrl(trimmed);
    window.electronAPI.navigate(trimmed);
  }

  /* ── Webview load tracking ──────────────────────────── */
  let loadedCount = 0;
  let totalCount  = 0;
  let loadTimer   = null;

  function resetLoadTracking(total) {
    loadedCount = 0;
    totalCount  = total;
    if (loadTimer) clearTimeout(loadTimer);
    if (total === 0) {
      hideLoading();
      return;
    }
    // Safety timeout
    loadTimer = setTimeout(() => {
      hideLoading();
    }, LOAD_TIMEOUT);
  }

  function onWebviewReady() {
    loadedCount++;
    if (loadedCount >= totalCount) {
      hideLoading();
      if (loadTimer) {
        clearTimeout(loadTimer);
        loadTimer = null;
      }
    }
  }

  /* ── Bootstrap ──────────────────────────────────────── */
  async function init() {
    loadRecentUrls();
    presets = await window.electronAPI.getPresets();
    
    // localStorage'dan kaydedilmis secimi yukle
    const savedSelection = loadPresetSelection();
    let hasChanges = false;
    
    presets.forEach((p) => {
      if (savedSelection.hasOwnProperty(p.id)) {
        const savedEnabled = savedSelection[p.id];
        if (p.enabled !== savedEnabled) {
          hasChanges = true;
        }
      }
    });
    
    // Eger kaydedilmis secim varsa, uygula
    if (hasChanges) {
      presets.forEach((p) => {
        if (savedSelection.hasOwnProperty(p.id)) {
          const savedEnabled = savedSelection[p.id];
          if (p.enabled !== savedEnabled) {
            window.electronAPI.toggleViewport(p.id);
          }
        }
      });
    }
    
    const syncEnabled = await window.electronAPI.getSyncState();
    syncCheckbox.checked = syncEnabled;
    renderPresetBar();

    // Show welcome screen (don't auto-navigate even if lastUrl exists)
    showWelcome();

    // Subscriptions
    window.electronAPI.onPresetsUpdated(({ presets: p, url }) => {
      presets = p;
      currentUrl = url || currentUrl;
      savePresetSelection(); // Her guncellemede localStorage'a kaydet
      renderPresetBar();
      renderGrid();
    });

    window.electronAPI.onSyncStateChanged((enabled) => {
      syncCheckbox.checked = enabled;
    });

    window.electronAPI.onScrollCommand(({ targetId, fractionX, fractionY }) => {
      forwardScrollToWebview(targetId, fractionX, fractionY);
    });

    window.electronAPI.onNavigationError((msg) => {
      showError(msg);
      hideLoading();
    });
  }

  /* ── URL form (inside modal) ──────────────────────── */
  urlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    navigateToUrl(urlInput.value);
  });

  /* ── Modal backdrop click to close ────────────────── */
  urlModal.querySelector('.modal-backdrop').addEventListener('click', () => {
    hideUrlModal();
  });

  /* ── Escape key to close modal ────────────────────── */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !urlModal.hidden) {
      hideUrlModal();
    }
  });

  /* ── Welcome screen buttons ───────────────────────── */
  welcomeNewBtn.addEventListener('click', () => showUrlModal());
  recentClearBtn.addEventListener('click', () => clearRecentUrls());

  /* ── Toolbar "New Preview" button ─────────────────── */
  toolbarNewBtn.addEventListener('click', () => showUrlModal());

  /* ── Sync toggle ────────────────────────────────────── */
  syncCheckbox.addEventListener('change', () => {
    window.electronAPI.setSyncEnabled(syncCheckbox.checked);
  });

  /* ── Preset dropdown ────────────────────────────────── */
  function renderPresetBar() {
    // pendingPresets'i presets'ten baslat
    pendingPresets = presets.map(p => ({ ...p }));

    presetDropdownMenu.innerHTML = '';
    
    // Liste container
    const listContainer = document.createElement('div');
    listContainer.className = 'preset-list';
    
    pendingPresets.forEach((p) => {
      const item = document.createElement('label');
      item.className = 'preset-item';
      
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = p.enabled;
      checkbox.className = 'preset-checkbox';
      checkbox.dataset.id = p.id;
      
      checkbox.addEventListener('change', (e) => {
        // Sadece pending state'i guncelle
        const preset = pendingPresets.find(pr => pr.id === p.id);
        if (preset) {
          preset.enabled = e.target.checked;
        }
      });
      
      const label = document.createElement('div');
      label.className = 'preset-label';
      label.innerHTML = `
        <span class="preset-name">${p.name}</span>
        <span class="preset-size">${p.width}×${p.height}</span>
      `;
      
      item.appendChild(checkbox);
      item.appendChild(label);
      listContainer.appendChild(item);
    });
    
    // Apply butonu
    const applyBtn = document.createElement('button');
    applyBtn.className = 'preset-apply-btn';
    applyBtn.textContent = 'Uygula';
    applyBtn.addEventListener('click', () => {
      applyPresetChanges();
      presetDropdownMenu.hidden = true;
    });
    
    presetDropdownMenu.appendChild(listContainer);
    presetDropdownMenu.appendChild(applyBtn);
  }

  function applyPresetChanges() {
    // Degisiklikleri tespit et ve uygula
    pendingPresets.forEach((pending) => {
      const original = presets.find(p => p.id === pending.id);
      if (original && original.enabled !== pending.enabled) {
        window.electronAPI.toggleViewport(pending.id);
      }
    });
    
    // Degisiklikleri localStorage'a kaydet
    // NOT: presets onPresetsUpdated'de guncellenecek, o zaman kaydedecegiz
  }

  presetDropdownBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    // Close screenshot dropdown if open
    hideScreenshotDropdown();
    presetDropdownMenu.hidden = !presetDropdownMenu.hidden;
  });

  document.addEventListener('click', (e) => {
    if (!presetDropdownMenu.hidden && !presetDropdownMenu.contains(e.target)) {
      presetDropdownMenu.hidden = true;
    }
  });

  /* ── Viewport grid ──────────────────────────────────── */
  function renderGrid() {
    grid.innerHTML = '';
    if (!currentUrl) return;

    // Update active URL display in toolbar
    activeUrlSpan.textContent = currentUrl;
    activeUrlSpan.title = currentUrl;

    const enabled = presets.filter((p) => p.enabled);
    const gridPadding = 32;   // 16px top + 16px bottom
    const headerH = 28;       // .viewport-header height
    const maxFrameH = grid.clientHeight - gridPadding;

    resetLoadTracking(enabled.length);

    enabled.forEach((p) => {
      const frame = document.createElement('div');
      frame.className = 'viewport-frame';
      frame.dataset.id = p.id;

      // Scale: fit device height into (maxFrameH - header) so frame never overflows grid
      const scale = Math.min(1, (maxFrameH - headerH) / p.height);
      const displayW = Math.round(p.width * scale);
      const displayH = Math.round(p.height * scale);

      frame.innerHTML = `
        <div class="viewport-header">
          <span class="vp-name">${p.name}</span>
          <span class="vp-meta">${p.width}×${p.height} @${p.dpr}x</span>
        </div>
      `;

      const wv = document.createElement('webview');
      wv.setAttribute('src', currentUrl);
      wv.setAttribute('preload', window.electronAPI.webviewPreloadUrl);

      // Wrapper constrains layout; webview is absolute so its full size doesn't overflow
      const wrapper = document.createElement('div');
      wrapper.style.position = 'relative';
      wrapper.style.width = `${displayW}px`;
      wrapper.style.height = `${displayH}px`;
      wrapper.style.overflow = 'hidden';

      wv.style.position = 'absolute';
      wv.style.top = '0';
      wv.style.left = '0';
      wv.style.width = `${p.width}px`;
      wv.style.height = `${p.height}px`;

      if (scale < 1) {
        wv.style.transform = `scale(${scale})`;
        wv.style.transformOrigin = 'top left';
      }

      frame.style.width = `${displayW}px`;

      // Track webview load completion
      wv.addEventListener('dom-ready', () => {
        try { wv.setZoomFactor(1 / p.dpr * p.dpr); } catch {}
        onWebviewReady();
      });

      // Listen for IPC events from guest
      wv.addEventListener('ipc-message', (event) => {
        if (event.channel === 'guest-scroll') {
          const { fractionX, fractionY } = event.args[0];
          window.electronAPI.sendScrollEvent({
            sourceId: p.id,
            fractionX,
            fractionY,
          });
        }
        if (event.channel === 'guest-resize') {
          const { contentWidth, contentHeight } = event.args[0];
          contentDimensions[p.id] = { contentWidth, contentHeight };
        }
      });

      wrapper.appendChild(wv);
      frame.appendChild(wrapper);
      grid.appendChild(frame);
    });
  }

  /* ── Forward scroll commands into a specific webview ── */
  function forwardScrollToWebview(targetId, fractionX, fractionY) {
    const frame = grid.querySelector(`.viewport-frame[data-id="${targetId}"]`);
    if (!frame) return;
    const wv = frame.querySelector('webview');
    if (wv) {
      wv.send('host-scroll-to', { fractionX, fractionY });
    }
  }

  /* ── Error display ──────────────────────────────────── */
  function showError(msg) {
    urlError.textContent = msg;
    urlError.hidden = false;
    setTimeout(hideError, 4000);
  }

  function hideError() {
    urlError.hidden = true;
    urlError.textContent = '';
  }

  /* ── Screenshot ───────────────────────────────────── */

  function toggleScreenshotDropdown() {
    screenshotDropdownMenu.hidden = !screenshotDropdownMenu.hidden;
  }

  function hideScreenshotDropdown() {
    screenshotDropdownMenu.hidden = true;
  }

  function showToast(msg, duration = 3000) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    setTimeout(() => { toastEl.hidden = true; }, duration);
  }

  screenshotBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const enabled = presets.filter(p => p.enabled);
    if (enabled.length === 0) {
      showToast('No active devices to capture');
      return;
    }
    if (!currentUrl) {
      showToast('Navigate to a URL first');
      return;
    }
    // Close preset dropdown if open
    presetDropdownMenu.hidden = true;
    toggleScreenshotDropdown();
  });

  // Close screenshot dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!screenshotDropdown.contains(e.target)) {
      hideScreenshotDropdown();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !screenshotDropdownMenu.hidden) {
      hideScreenshotDropdown();
    }
  });

  ssVisibleBtn.addEventListener('click', () => {
    hideScreenshotDropdown();
    startScreenshotCapture('visible');
  });

  ssFullpageBtn.addEventListener('click', () => {
    hideScreenshotDropdown();
    startScreenshotCapture('fullpage');
  });

  async function startScreenshotCapture(mode) {
    const folderPath = await window.electronAPI.selectScreenshotFolder();
    if (!folderPath) return;

    const enabled = presets.filter(p => p.enabled);
    screenshotProgress.hidden = false;
    screenshotProgressText.textContent = `Capturing 0/${enabled.length}…`;

    // Disable scroll sync during capture to prevent interference
    const wasSyncEnabled = syncCheckbox.checked;
    if (wasSyncEnabled) {
      window.electronAPI.setSyncEnabled(false);
    }

    let captured = 0;

    for (const p of enabled) {
      const frame = grid.querySelector(`.viewport-frame[data-id="${p.id}"]`);
      if (!frame) continue;
      const wv = frame.querySelector('webview');
      if (!wv) continue;

      try {
        // Scroll the frame into view so the compositor renders the webview.
        // Off-screen webviews return blank images from capturePage().
        frame.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'start' });
        await new Promise(resolve => setTimeout(resolve, 600));

        let dataUrl;
        if (mode === 'fullpage') {
          dataUrl = await captureFullPage(wv, p);
        } else {
          const image = await wv.capturePage();
          if (image.isEmpty()) throw new Error('Captured empty image');
          dataUrl = image.toDataURL();
        }

        if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) {
          throw new Error('Invalid image captured');
        }

        // Strip the data-URL prefix to get pure base64
        const imageBase64 = dataUrl.replace(/^data:image\/png;base64,/, '');
        const fileName = `${p.name.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.png`;

        const result = await window.electronAPI.saveScreenshotImage({ 
          folderPath, 
          fileName, 
          imageBase64 
        });

        if (!result || !result.success) {
          throw new Error(result?.error || 'Failed to save screenshot');
        }
      } catch (err) {
        console.error(`Screenshot failed for ${p.name}:`, err);
        showToast(`Error capturing ${p.name}: ${err.message}`, 5000);
      }

      captured++;
      screenshotProgressText.textContent = `Capturing ${captured}/${enabled.length}…`;
    }

    // Re-enable scroll sync if it was on
    if (wasSyncEnabled) {
      window.electronAPI.setSyncEnabled(true);
    }

    screenshotProgress.hidden = true;
    showToast(`${captured} screenshot(s) saved`);
  }

  async function captureFullPage(wv, preset) {
    // Request fresh dimensions from guest
    wv.send('request-dimensions');
    await new Promise(resolve => setTimeout(resolve, 500));

    const dims = contentDimensions[preset.id];
    const fullHeight = dims ? dims.contentHeight : preset.height;
    const viewportW = preset.width;
    const viewportH = preset.height;

    // Maximum scrollable position — the page can't scroll beyond this
    const maxScrollY = Math.max(0, fullHeight - viewportH);

    // First scroll to top and wait
    await wv.executeJavaScript('window.scrollTo(0, 0)');
    await new Promise(resolve => setTimeout(resolve, 400));

    const numSegments = Math.ceil(fullHeight / viewportH);
    const canvas = document.createElement('canvas');
    canvas.width = viewportW;
    canvas.height = fullHeight;
    const ctx = canvas.getContext('2d');

    for (let i = 0; i < numSegments; i++) {
      // Desired canvas offset for this segment
      const canvasY = i * viewportH;
      const segH = Math.min(viewportH, fullHeight - canvasY);

      // Clamp scroll target — the page won't scroll further than maxScrollY
      const targetScrollY = Math.min(canvasY, maxScrollY);

      // Scroll guest page
      await wv.executeJavaScript(
        `window.scrollTo({ top: ${targetScrollY}, left: 0, behavior: 'instant' })`
      );
      // Wait for compositing — double rAF + timeout
      await wv.executeJavaScript(`
        new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
      `);
      await new Promise(resolve => setTimeout(resolve, 350));

      // Read back actual scroll position
      const actualScrollY = await wv.executeJavaScript(
        'window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0'
      );

      const image = await wv.capturePage();
      if (image.isEmpty()) continue;
      const segDataUrl = image.toDataURL();

      // Draw the correct portion of the captured image onto the canvas.
      // The captured image shows content from actualScrollY to actualScrollY + viewportH.
      // We want canvas content from canvasY to canvasY + segH.
      // The offset inside the captured image is: canvasY - actualScrollY
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          // DPR scale factor between captured image pixels and logical pixels
          const dprX = img.width / viewportW;
          const dprY = img.height / viewportH;

          // Where inside the captured image does the content we need start?
          const offsetInCapture = canvasY - actualScrollY;

          const srcX = 0;
          const srcY = offsetInCapture * dprY;
          const srcW = img.width;
          const srcH = segH * dprY;

          ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, canvasY, viewportW, segH);
          resolve();
        };
        img.onerror = reject;
        img.src = segDataUrl;
      });
    }

    // Scroll guest back to top
    await wv.executeJavaScript('window.scrollTo(0, 0)');

    return canvas.toDataURL('image/png');
  }

  /* ── Kick off ───────────────────────────────────────── */
  init();
})();
