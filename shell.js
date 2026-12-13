const SCHEME_COLORS = {
  "zorgz-156": "#ff6060",
  "zorgz-2625": "#00ffff",
  "zorgz-4065": "#808080"
};
const DARK_BG = {
  "zorgz-156": "#0e0e0e",
  "zorgz-2625": "#0e0e0e",
  "zorgz-4065": "#000000"
};
const DESKTOP_NAV_QUERY = "(min-width: 761px)";
function initShellChrome() {
  const dx = window.__DXKIT__;
  if (!dx) return;
  const theme = dx.getPlugin("theme");
  const manifests = dx.getEnabledManifests();
  renderHeader(dx, manifests);
  renderFooter();
  wireDropdowns(dx);
  wireShareButton();
  wireThemePanel(dx, theme);
  window.DnznWallet?.init(dx);
  wireNavigation(dx);
  dx.events.on("dx:dapp:enabled", () => refreshNavMenu(dx));
  dx.events.on("dx:dapp:disabled", () => refreshNavMenu(dx));
  updateThemeExtras(theme.getTheme(), theme.getResolvedMode());
}
function buildNavHTML(manifests) {
  const groups = {};
  for (const m of manifests) {
    if (m.nav.hidden) continue;
    const group = m.nav.group || "other";
    if (!groups[group]) groups[group] = [];
    groups[group].push(m);
  }
  for (const g of Object.values(groups)) {
    g.sort((a, b) => (a.nav.order ?? 0) - (b.nav.order ?? 0));
  }
  let navHTML = "";
  const groupOrder = ["main", "tools"];
  const groupLabels = { main: "Navigation", tools: "Tools" };
  for (let i = 0; i < groupOrder.length; i++) {
    const g = groupOrder[i];
    const items = groups[g];
    if (!items || items.length === 0) continue;
    if (i > 0) navHTML += '<hr class="app-dropdown-divider">';
    navHTML += `<div class="app-dropdown-section">${groupLabels[g] || g}</div>`;
    for (const m of items) {
      const href = `#${m.route}`;
      navHTML += `<a href="${href}" data-route="${m.route}">${m.nav.label}</a>`;
    }
  }
  return navHTML;
}
function renderHeader(_dx, manifests) {
  const headerEl = document.getElementById("shell-header");
  if (!headerEl) return;
  const navHTML = buildNavHTML(manifests);
  headerEl.className = "anim-in";
  headerEl.innerHTML = `
    <div class="app-dropdown" id="app-dropdown">
      <button class="app-dropdown-trigger" id="app-trigger" title="Menu">
        <img src="assets/dnzn-labs-light.png" alt="" class="title-icon title-icon--lite" loading="lazy">
        <img src="assets/dnzn-labs.png" alt="" class="title-icon title-icon--dark" loading="lazy">
        <h1>DNZN // DEV</h1>
      </button>
      <div class="app-dropdown-menu" id="app-menu">
        ${navHTML}
      </div>
    </div>
    <div class="header-actions">
      <button class="share-btn" id="share-btn" title="Copy share link">
        <svg class="share-icon" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        <span class="share-copied">LINK COPIED</span>
      </button>
      <div class="theme-panel" id="theme-panel">
        <button class="theme-panel-trigger" id="theme-panel-trigger" title="Theme settings">
          <svg viewBox="0 0 24 24"><path d="M8 2h8l2 4H6L8 2z"/><rect x="4" y="6" width="16" height="10" rx="2"/><circle id="scheme-eye-l" cx="9" cy="11" r="2"/><circle id="scheme-eye-r" cx="15" cy="11" r="2"/><path d="M6 16l-2 6h4l1-3h6l1 3h4l-2-6"/></svg>
        </button>
        <div class="theme-panel-menu" id="theme-panel-menu">
          <div class="theme-panel-section">Mode</div>
          <button data-mode="system">SYS \u2014 System</button>
          <button data-mode="light">LTE \u2014 Light</button>
          <button data-mode="dark">DRK \u2014 Dark</button>
          <hr class="theme-panel-divider">
          <div class="theme-panel-section">Theme</div>
          <button data-scheme="zorgz-2625"><span class="theme-panel-swatch" style="background:#00ffff"></span>zorgz-2625</button>
          <button data-scheme="zorgz-156"><span class="theme-panel-swatch" style="background:#ff6060"></span>zorgz-156</button>
          <button data-scheme="zorgz-4065"><span class="theme-panel-swatch" style="background:#808080"></span>zorgz-4065</button>
        </div>
      </div>
      <div class="wallet-panel" id="wallet-panel">
        <button class="wallet-btn" id="wallet-btn" title="Wallet">
          <svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/><rect x="15" y="13" width="4" height="3" rx="1"/></svg>
        </button>
        <div class="wallet-menu" id="wallet-menu"></div>
      </div>
    </div>`;
}
const REPO_URL = "https://github.com/dnznlabs/dotdev";
const FOOTER_LINKS = [
  {
    label: "code",
    href: "https://github.com/dnznlabs",
    icon: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>'
  },
  {
    label: "comms",
    href: "https://x.com/dnznlabs",
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>'
  },
  {
    label: "contact",
    href: "https://docs.google.com/forms/d/e/1FAIpQLSccfUPqymBQR80rZOLpmSf8alulD5XUI8BYIZzrUswyyIdszQ/viewform",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
  },
  {
    label: "research",
    href: "https://research.dnzn.dev",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'
  }
];
function renderFooter() {
  const footerEl = document.getElementById("shell-footer");
  if (!footerEl) return;
  const links = FOOTER_LINKS.map(
    (l) => `<a href="${l.href}" class="footer-link" target="_blank" rel="noopener noreferrer" aria-label="${l.label}" title="${l.label}">${l.icon}</a>`
  ).join("");
  const commit = "5238064";
  const version = commit ? ` <span aria-hidden="true">\xB7</span> <a href="${REPO_URL}/tree/${commit.replace(/-dirty$/, "")}" target="_blank" rel="noopener noreferrer" title="the commit this page was built from">${commit}</a>` : "";
  footerEl.innerHTML = `<span class="footer-version">DNZN LABS${version}</span><nav class="footer-links" aria-label="Elsewhere">${links}</nav>`;
}
function dropdownEntries() {
  return [
    { wrapper: document.getElementById("app-dropdown"), trigger: document.getElementById("app-trigger") },
    { wrapper: document.getElementById("theme-panel"), trigger: document.getElementById("theme-panel-trigger") },
    { wrapper: document.getElementById("wallet-panel"), trigger: document.getElementById("wallet-btn") }
  ].filter((entry) => entry.wrapper && entry.trigger);
}
function closeAllDropdowns() {
  for (const entry of dropdownEntries()) {
    entry.wrapper.classList.remove("open");
    entry.trigger.setAttribute("aria-expanded", "false");
  }
}
function wireDropdowns(dx) {
  for (const entry of dropdownEntries()) {
    const { wrapper, trigger } = entry;
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (trigger.id === "app-trigger" && typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_NAV_QUERY).matches) {
        closeAllDropdowns();
        dx.router.navigate("/");
        return;
      }
      const wasOpen = wrapper.classList.contains("open");
      closeAllDropdowns();
      if (!wasOpen) {
        wrapper.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  }
  document.addEventListener("click", () => {
    closeAllDropdowns();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = dropdownEntries().find((entry) => entry.wrapper.classList.contains("open"));
    if (!open) return;
    closeAllDropdowns();
    open.trigger.focus();
  });
}
function wireShareButton() {
  const shareBtn = document.getElementById("share-btn");
  if (!shareBtn) return;
  shareBtn.addEventListener("click", function() {
    if (typeof navigator.clipboard?.writeText !== "function") return;
    navigator.clipboard.writeText(window.location.href).then(() => {
      this.classList.add("copied");
      setTimeout(() => this.classList.remove("copied"), 1500);
    }).catch(() => void 0);
  });
}
function wireThemePanel(dx, theme) {
  if (!theme) return;
  document.querySelectorAll("#theme-panel-menu button[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      theme.setMode(btn.dataset.mode);
    });
  });
  document.querySelectorAll("#theme-panel-menu button[data-scheme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      theme.setTheme(btn.dataset.scheme);
    });
  });
  dx.events.on("dx:plugin:theme:changed", () => {
    updateThemePanelState(theme);
  });
  updateThemePanelState(theme);
}
function updateThemePanelState(theme) {
  if (!theme) return;
  const currentMode = theme.getMode();
  const currentTheme = theme.getTheme();
  document.querySelectorAll("#theme-panel-menu button[data-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === currentMode);
  });
  document.querySelectorAll("#theme-panel-menu button[data-scheme]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.scheme === currentTheme);
  });
}
function updateThemeExtras(currentTheme, resolved) {
  const isLight = resolved === "light";
  const eyeColor = SCHEME_COLORS[currentTheme] || "#00ffff";
  const eyeL = document.getElementById("scheme-eye-l");
  const eyeR = document.getElementById("scheme-eye-r");
  if (eyeL) eyeL.setAttribute("fill", eyeColor);
  if (eyeR) eyeR.setAttribute("fill", eyeColor);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", isLight ? "#ffffff" : DARK_BG[currentTheme] || "#0e0e0e");
  }
}
const DAPP_TITLES = {
  about: "DNZN // ABOUT",
  projects: "DNZN // DEV",
  support: "DNZN // SUPPORT",
  cic: "DNZN // CIC",
  decode: "DNZN // DECODE",
  tpl: "DNZN // TPL",
  settings: "DNZN // SETTINGS"
};
function updateActiveNav(dx) {
  const currentPath = dx.router.getCurrentPath();
  document.querySelectorAll("#app-menu a[data-route]").forEach((link) => {
    const route = link.dataset.route;
    const isActive = currentPath === route || currentPath.startsWith(`${route}/`);
    link.classList.toggle("active", isActive);
  });
  const manifests = dx.getEnabledManifests();
  let matched = null;
  for (const m of manifests) {
    if (currentPath === m.route || currentPath.startsWith(`${m.route}/`)) {
      if (!matched || m.route.length > matched.route.length) matched = m;
    }
  }
  const title = matched ? DAPP_TITLES[matched.id] || "DNZN // DEV" : "DNZN // DEV";
  const h1 = document.querySelector(".app-dropdown-trigger h1");
  if (h1) h1.textContent = title;
  document.title = title;
  const wide = matched ? matched.route === "/" || matched.route.startsWith("/tools/") : false;
  document.documentElement.setAttribute("data-layout", wide ? "wide" : "narrow");
}
function wireNavLinks(dx) {
  document.querySelectorAll("#app-menu a[data-route]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      dx.router.navigate(link.dataset.route);
      document.getElementById("app-dropdown")?.classList.remove("open");
    });
  });
}
function wireNavigation(dx) {
  wireNavLinks(dx);
  dx.events.on("dx:route:changed", () => updateActiveNav(dx));
  updateActiveNav(dx);
}
function refreshNavMenu(dx) {
  const appMenu = document.getElementById("app-menu");
  if (!appMenu) return;
  appMenu.innerHTML = buildNavHTML(dx.getEnabledManifests());
  wireNavLinks(dx);
  updateActiveNav(dx);
}
