/**
 * Preload injected into every <webview> guest page.
 *
 * Responsibilities:
 *  1. Report scroll position changes to the host renderer.
 *  2. Accept programmatic scroll commands from the host.
 *  3. (Extensible) Report / replay click & hover interactions.
 *
 * Communication goes through the webview's built-in IPC:
 *   guest ↔ <webview>.send / <webview>.addEventListener('ipc-message')
 */
const { ipcRenderer } = require('electron');

let rafPending = false;
let lockUntil = 0; // timestamp — ignore user scrolls until this time

function getScrollFractions() {
  const el = document.scrollingElement || document.documentElement;
  const maxX = Math.max(0, el.scrollWidth - el.clientWidth);
  const maxY = Math.max(0, el.scrollHeight - el.clientHeight);
  return {
    fractionX: maxX > 0 ? el.scrollLeft / maxX : 0,
    fractionY: maxY > 0 ? el.scrollTop / maxY  : 0,
  };
}

function onScroll() {
  if (Date.now() < lockUntil) return;       // ignore echo from programmatic scroll
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    const fracs = getScrollFractions();
    // Send to host renderer through webview IPC channel
    ipcRenderer.sendToHost('guest-scroll', fracs);
  });
}

// Listen for scroll command from host
ipcRenderer.on('host-scroll-to', (_e, { fractionX, fractionY }) => {
  const el = document.scrollingElement || document.documentElement;
  const maxX = Math.max(0, el.scrollWidth - el.clientWidth);
  const maxY = Math.max(0, el.scrollHeight - el.clientHeight);
  lockUntil = Date.now() + 100;            // suppress echo
  el.scrollTo({
    left: fractionX * maxX,
    top:  fractionY * maxY,
    behavior: 'auto',                      // instant — no smooth lag
  });
});

window.addEventListener('scroll', onScroll, { passive: true });

// Hide scrollbars while preserving scroll functionality
function hideScrollbars() {
  const style = document.createElement('style');
  style.textContent = `
    ::-webkit-scrollbar { display: none !important; }
    * {
      -ms-overflow-style: none !important;
      scrollbar-width: none !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', hideScrollbars);
} else {
  hideScrollbars();
}

/*
 * ── Extensible interaction sync ──────────────────────────────
 * Uncomment / expand for click & hover forwarding.
 *
 * document.addEventListener('click', (e) => {
 *   ipcRenderer.sendToHost('guest-click', {
 *     x: e.clientX / window.innerWidth,
 *     y: e.clientY / window.innerHeight,
 *   });
 * });
 */

/* ── Content Size Reporting ────────────────────────── */
let resizeRafPending = false;

function reportSize() {
  const el = document.scrollingElement || document.documentElement;
  if (!el) return;
  
  // Report full content dimensions
  const height = el.scrollHeight;
  const width = el.scrollWidth;
  
  ipcRenderer.sendToHost('guest-resize', { contentWidth: width, contentHeight: height });
}

const resizeObserver = new ResizeObserver(() => {
  if (resizeRafPending) return;
  resizeRafPending = true;
  requestAnimationFrame(() => {
    resizeRafPending = false;
    reportSize();
  });
});

// On-demand dimension request from host (for full-page screenshot)
ipcRenderer.on('request-dimensions', () => {
  reportSize();
});

window.addEventListener('DOMContentLoaded', () => {
  if (document.body) resizeObserver.observe(document.body);
  resizeObserver.observe(document.documentElement);
  reportSize();
});
window.addEventListener('load', reportSize);
