import { isAuthenticated, getCurrentUserInfo, groupRoleMapReady } from "./auth.js";
import { renderLogin } from "./login.js";
import { renderHome } from "./home.js";
import { renderBoard } from "./board.js";
import { renderStats } from "./stats.js";
import { renderTasks } from "./tasks.js";
import { renderSettings } from "./settings.js";
import { renderAdmin } from "./admin.js";
import { renderNfc, isNfcPath, rememberPendingNfcPath } from "./nfc.js";

const DEFAULT_PATH = "/home";

const routes = {
  "/login": { render: renderLogin, requiresAuth: false, chrome: false },
  "/home": { render: renderHome, requiresAuth: true, chrome: true },
  "/board": { render: renderBoard, requiresAuth: true, chrome: true },
  "/stats": { render: renderStats, requiresAuth: true, chrome: true },
  "/tasks": { render: renderTasks, requiresAuth: true, chrome: true },
  "/settings": { render: renderSettings, requiresAuth: true, chrome: true },
  "/admin": { render: renderAdmin, requiresAuth: true, chrome: true, adminOnly: true },
};

// /nfc/<code> — what a tapped NFC tag opens (see nfc.js). The only route
// with a path parameter, so it's matched by prefix instead of living in
// the exact-match table above.
const NFC_ROUTE = { render: renderNfc, requiresAuth: true, chrome: true };

// Strips a trailing slash (except the bare root) so "/board/" and
// "/board" resolve to the same route — easy to end up with a trailing
// slash from a typed URL, an old bookmark, or browser autocomplete.
function normalizePath(pathname) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function currentPath() {
  const path = normalizePath(window.location.pathname);
  return path === "/" ? DEFAULT_PATH : path;
}

/**
 * The one place that changes the URL for an in-app navigation. `replace`
 * is for corrective redirects (not-logged-in, already-logged-in,
 * admin-only) that shouldn't leave a back-button entry pointing at the
 * page that bounced the user away; omit it for a real, user-initiated
 * navigation.
 */
export function navigate(path, { replace = false } = {}) {
  if (replace) {
    window.history.replaceState({}, "", path);
  } else {
    window.history.pushState({}, "", path);
  }
  handleRoute();
}

function updateChrome(path, chrome) {
  const topbar = document.getElementById("topbar");
  const bottomNav = document.getElementById("bottom-nav");
  const app = document.getElementById("app");

  topbar.classList.toggle("hidden", !chrome);
  bottomNav.classList.toggle("hidden", !chrome);
  app.style.paddingTop = chrome ? "" : "0";
  app.style.paddingBottom = chrome ? "" : "0";

  bottomNav.querySelectorAll("a").forEach((a) => {
    a.classList.toggle("active", `/${a.dataset.route}` === path);
  });
}

async function handleRoute() {
  const path = currentPath();
  const route = isNfcPath(path) ? NFC_ROUTE : routes[path] || routes[DEFAULT_PATH];

  if (route.requiresAuth && !isAuthenticated()) {
    // A tag tapped while logged out: park it so login.js/main.js can
    // come back and finish it (both logins would otherwise land on /home).
    if (isNfcPath(path)) rememberPendingNfcPath(path);
    navigate("/login", { replace: true });
    return;
  }
  if (path === "/login" && isAuthenticated()) {
    navigate(DEFAULT_PATH, { replace: true });
    return;
  }
  if (route.adminOnly) {
    // Only this one route awaits the group-role warm-up (see
    // groupRoleMapReady()'s own docstring in auth.js) — every other
    // route still renders instantly. A real admin landing directly on
    // /admin via a hard refresh used to get bounced straight back to
    // /settings (a `replace: true` navigation, erasing /admin from
    // history) when this check ran before their Authentik groups
    // claim could be matched against a just-customized admin group
    // name — the exact production incident CLAUDE.md documents for
    // the Settings page's own admin section, just worse here since
    // it's a redirect rather than a wrong-looking render.
    await groupRoleMapReady();
    const info = getCurrentUserInfo();
    if (!info || info.role !== "admin") {
      navigate("/settings", { replace: true });
      return;
    }
  }

  closeOpenOverlays();
  updateChrome(path, route.chrome);
  const app = document.getElementById("app");
  // Each page only replaces #app's innerHTML, so without this the new
  // page inherits whatever scroll offset the previous one was left at
  // (e.g. Stats scrolled down → tap the gear → Settings opens halfway
  // down, or at its very bottom if it's shorter).
  window.scrollTo(0, 0);
  await route.render(app);
}

// Modals/sheets are appended to <body>, outside #app, so a route change
// (most commonly the phone's back gesture — a popstate — which people
// use to dismiss a sheet) used to swap the page underneath while the
// previous page's sheet stayed open on top of it. Every overlay in this
// app already closes on a click on its own backdrop, running its own
// cleanup (resolving a pending confirm, dropping a keydown listener,
// a wizard's onDismiss) — so trigger exactly that, rather than just
// deleting the DOM node and skipping all of it. remove() is only a
// fallback for an overlay that somehow didn't close itself.
function closeOpenOverlays() {
  document.querySelectorAll("body > .modal-overlay, body > .lightbox-overlay").forEach((overlay) => {
    // Lets an overlay tell a route-driven close apart from the user
    // walking away (tasks.js's wizard keeps its New Task draft for this
    // one, e.g. a back gesture or a push-notification tap mid-draft).
    overlay.dataset.closedByRoute = "1";
    overlay.click();
    if (overlay.isConnected) overlay.remove();
  });
}

// Intercepts a click on any internal <a href="/..."> so it's a client-side
// navigation (no full page reload/server round-trip) — the standard
// no-framework SPA pattern. Deliberately narrow about what it takes:
// only a plain left-click on a same-origin link whose path is one of
// THIS app's known routes. Anything else (an API link, a synthetic
// download anchor like admin's PDF-export `<a download>`, a blob: URL,
// a modified click meant to open a new tab) is left to the browser's
// default handling untouched.
function onDocumentClick(event) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const anchor = event.target.closest("a");
  if (!anchor || anchor.target || anchor.hasAttribute("download")) return;

  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return;
  }
  if (url.origin !== window.location.origin) return;

  const path = normalizePath(url.pathname);
  if (path !== "/" && !(path in routes)) return;

  event.preventDefault();
  const target = path === "/" ? DEFAULT_PATH : path;
  if (target === currentPath()) return;
  navigate(target);
}

export function startRouter() {
  // handleRoute() resets scroll itself; the browser's own back/forward
  // restoration would otherwise fight it (restoring an offset from
  // before #app was re-rendered with different content).
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("popstate", handleRoute);
  document.addEventListener("click", onDocumentClick);
  handleRoute();
}
