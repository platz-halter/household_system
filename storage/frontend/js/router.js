import { isAuthenticated } from "./auth.js";
import { renderLogin } from "./login.js";
import { renderOverview } from "./overview.js";
import { renderSettings } from "./settings.js";
import { renderRooms } from "./rooms.js";

const DEFAULT_PATH = "/overview";

const routes = {
  "/login": { render: renderLogin, requiresAuth: false, chrome: false },
  "/overview": { render: renderOverview, requiresAuth: true, chrome: true },
  "/settings": { render: renderSettings, requiresAuth: true, chrome: true },
  "/rooms": { render: renderRooms, requiresAuth: true, chrome: true },
};

// Strips a trailing slash (except the bare root) so "/rooms/" and
// "/rooms" resolve to the same route — easy to end up with a trailing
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
 * is for corrective redirects (not-logged-in, already-logged-in) that
 * shouldn't leave a back-button entry pointing at the page that bounced
 * the user away; omit it for a real, user-initiated navigation.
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
  const route = routes[path] || routes[DEFAULT_PATH];

  if (route.requiresAuth && !isAuthenticated()) {
    navigate("/login", { replace: true });
    return;
  }
  if (path === "/login" && isAuthenticated()) {
    navigate(DEFAULT_PATH, { replace: true });
    return;
  }

  closeOpenOverlays();
  updateChrome(path, route.chrome);
  const app = document.getElementById("app");
  // Each page only replaces #app's innerHTML, so without this the new
  // page inherits whatever scroll offset the previous one was left at.
  window.scrollTo(0, 0);
  await route.render(app);
}

// Modals/lightboxes are appended to <body>, outside #app, so a route
// change (most commonly the phone's back gesture — a popstate) used to
// swap the page underneath while the previous page's sheet stayed open
// on top. Every overlay here already closes on a click on its own
// backdrop, running its own cleanup (e.g. resolving a pending confirm)
// — so trigger exactly that instead of just deleting the node.
// remove() is only a fallback. Same as household's router.js.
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

/**
 * Re-renders whatever route is currently showing, without touching the
 * URL or history. For state that changes underneath an already-rendered
 * page (e.g. warmGroupRoleMap() resolving with the real group names after
 * the first render already gated UI on the default ones).
 */
export function refreshCurrentRoute() {
  handleRoute();
}

export function startRouter() {
  // handleRoute() resets scroll itself; the browser's own back/forward
  // restoration would otherwise fight it.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("popstate", handleRoute);
  document.addEventListener("click", onDocumentClick);
  handleRoute();
}
