// NFC tag support. A physical tag only stores a URL — `{origin}/nfc/{code}`
// — so any phone (iPhone or Android, no app open) opens this app straight
// at /nfc/<code> when it's tapped, and renderNfc() below completes the
// tag's task for whoever is logged in on that phone. Nothing here needs
// the Web NFC API; it's only used, where available (Chrome on Android),
// as a convenience for an admin WRITING a tag from the task editor
// (initNfcTagsSection). Tags can also be written with any NFC writer app
// by copying the tag's URL.
import { CONFIG } from "./config.js";
import { api } from "./api.js";
import { icons } from "./icons.js";
import { getCurrentUserInfo, groupRoleMapReady } from "./auth.js";
import { showToast } from "./toast.js";
import { showConfirmDialog } from "./confirmDialog.js";
import { invalidateAllTasksCache } from "./home.js";
import { escapeHtml, escapeAttr } from "./util.js";
import { t } from "./i18n.js";

const HB = CONFIG.HOUSEHOLD_BASE;

// --- Surviving a login in between --------------------------------------
// Tapping a tag while logged out lands on /login first (router.js), and
// neither login path comes back to the original URL on its own (Authentik
// always returns to "/", local login navigates to /home). The pending
// path is parked in localStorage — sessionStorage doesn't reliably
// survive the Authentik round-trip on every mobile browser — and picked
// up by main.js/login.js once logged in. It expires, so a tap someone
// abandoned at the login screen can't silently complete a task the next
// time they happen to log in.
const PENDING_KEY = "hs-pending-nfc";
const PENDING_TTL_MS = 10 * 60 * 1000;

export function isNfcPath(path) {
  return path.startsWith("/nfc/");
}

export function rememberPendingNfcPath(path) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    /* storage unavailable — the tap just has to be repeated after login */
  }
}

function clearPendingNfcPath() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/** Returns (and forgets) a still-fresh pending /nfc/ path, or null. */
export function takePendingNfcPath() {
  let raw = null;
  try {
    raw = localStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
  clearPendingNfcPath();
  if (!raw) return null;
  try {
    const { path, at } = JSON.parse(raw);
    if (typeof path === "string" && isNfcPath(path) && Date.now() - at < PENDING_TTL_MS) {
      return path;
    }
  } catch {
    /* malformed — ignore */
  }
  return null;
}

// --- The tap screen (/nfc/<code>) ---------------------------------------

function codeFromPath(path) {
  let raw;
  try {
    // Trailing slash tolerated, same as router.js's normalizePath.
    raw = decodeURIComponent(path.slice("/nfc/".length).replace(/\/$/, ""));
  } catch {
    return null; // malformed %-escape
  }
  return /^[A-Za-z0-9_-]{1,32}$/.test(raw) ? raw : null;
}

export async function renderNfc(container) {
  const path = window.location.pathname;
  const code = codeFromPath(path);
  // Parked until this tap reaches a final outcome (finish() below), so
  // anything that throws the page away mid-flow — an expired token's
  // hard redirect to /login, i18n.js's one-time locale-reconcile reload
  // right after a first login — resumes it on the next boot (main.js).
  // A resume after the POST already went through is harmless: the
  // backend's dedup window returns the earlier completion, with Undo.
  rememberPendingNfcPath(path);
  // Take /nfc/<code> out of the address bar and history right away: a
  // refresh or Back must never re-open this route and fire a second
  // completion on its own.
  window.history.replaceState({}, "", "/home");

  container.innerHTML = `<div class="page"><div class="nfc-result" id="nfc-result"></div></div>`;
  const root = container.querySelector("#nfc-result");

  // Every screen that has buttons is a final outcome of this tap.
  function show({ tone = "neutral", icon = icons.nfc, title, lines = [], actions = [] }) {
    if (actions.length) clearPendingNfcPath();
    root.className = `nfc-result nfc-result-${tone}`;
    root.innerHTML = `
      <div class="nfc-result-icon">${icon}</div>
      ${title ? `<h2 class="nfc-result-title">${escapeHtml(title)}</h2>` : ""}
      ${lines.map((l) => `<p class="nfc-result-line">${escapeHtml(l)}</p>`).join("")}
      <div class="stack nfc-result-actions">
        ${actions
          .map(
            (a, i) =>
              `<button type="button" class="btn btn-block ${a.primary ? "btn-primary" : "btn-ghost"}" data-action="${i}">${escapeHtml(a.label)}</button>`
          )
          .join("")}
      </div>`;
    root.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => actions[Number(btn.dataset.action)].onClick(btn));
    });
  }

  const homeAction = { label: t("nfc.go_home"), primary: false, onClick: () => goHome() };
  function goHome() {
    // Lazy import — router.js imports this module for its route table.
    import("./router.js").then(({ navigate }) => navigate("/home", { replace: true }));
  }

  if (!code) {
    show({ tone: "danger", title: t("nfc.unknown_tag"), actions: [homeAction] });
    return;
  }

  show({ title: t("nfc.completing"), lines: [] });

  // A custom-named Authentik admin/user group can read as "viewer" until
  // this resolves (see auth.js) — don't tell a real user they're read-only.
  await groupRoleMapReady();
  if (getCurrentUserInfo()?.role === "viewer") {
    show({ tone: "warning", title: t("nfc.read_only"), actions: [homeAction] });
    return;
  }

  let tagInfo;
  try {
    tagInfo = await api.get(`${HB}/nfc/${code}`, { silent: true });
  } catch (err) {
    if (err.status === 401) return; // api.js is already redirecting to /login
    show({
      tone: "danger",
      title: err.status === 404 ? t("nfc.unknown_tag") : t("nfc.failed"),
      actions: [homeAction],
    });
    return;
  }

  const flags = { force: false, force_daily_cap: false };

  async function attempt() {
    show({ title: tagInfo.task_name, lines: [t("nfc.completing")] });
    let res;
    try {
      res = await api.post(`${HB}/nfc/${code}/complete`, flags, { silent: true });
    } catch (err) {
      // 401: api.js redirects to /login; the pending path stays parked
      // so this tap resumes after logging back in.
      if (err.status === 401) return;
      showError(err);
      return;
    }
    invalidateAllTasksCache();
    showDone(res);
  }

  function showDone(res) {
    const lines = [];
    if (res.duplicate) lines.push(t("nfc.duplicate"));
    else if (res.kind === "todo") lines.push(t("nfc.completed_todo"));
    else lines.push(t("nfc.completed"));
    show({
      tone: "success",
      icon: icons.check,
      title: tagInfo.task_name,
      lines: [t("nfc.points_earned", { points: res.entry.points }), ...lines],
      actions: [
        { label: t("nfc.undo"), onClick: (btn) => undo(res.entry.id, btn) },
        { ...homeAction, primary: true },
      ],
    });
  }

  async function undo(entryId, btn) {
    btn.disabled = true;
    try {
      await api.del(`${HB}/points/${entryId}`);
    } catch {
      btn.disabled = false; // api.js already showed a toast
      return;
    }
    invalidateAllTasksCache();
    flags.force = false;
    flags.force_daily_cap = false;
    show({
      title: tagInfo.task_name,
      lines: [t("nfc.undone")],
      actions: [{ label: t("nfc.complete_again"), onClick: () => attempt() }, { ...homeAction, primary: true }],
    });
  }

  function showError(err) {
    const detail = err.detail && typeof err.detail === "object" ? err.detail : null;
    if (err.status === 403) {
      show({ tone: "warning", title: t("nfc.read_only"), actions: [homeAction] });
      return;
    }
    if (err.status === 404) {
      show({ tone: "danger", title: t("nfc.unknown_tag"), actions: [homeAction] });
      return;
    }
    if (err.status === 409 && detail) {
      const heldLine = detail.held_by ? [t("nfc.held_by", { name: detail.held_by })] : [];
      if (detail.code === "inactive") {
        show({ tone: "warning", title: tagInfo.task_name, lines: [t("nfc.inactive")], actions: [homeAction] });
        return;
      }
      if (detail.code === "chain_child") {
        show({
          tone: "warning",
          title: tagInfo.task_name,
          lines: [t("nfc.chain_child"), ...heldLine],
          actions: [
            {
              label: t("nfc.complete_anyway"),
              primary: true,
              onClick: () => {
                flags.force = true;
                attempt();
              },
            },
            homeAction,
          ],
        });
        return;
      }
      if (detail.code === "daily_cap") {
        show({
          tone: "warning",
          title: tagInfo.task_name,
          lines: [t("nfc.daily_cap", { count: detail.done_today ?? 0 }), ...heldLine],
          actions: [
            {
              label: t("nfc.log_anyway"),
              primary: true,
              onClick: () => {
                flags.force_daily_cap = true;
                attempt();
              },
            },
            homeAction,
          ],
        });
        return;
      }
    }
    show({
      tone: "danger",
      title: tagInfo.task_name,
      lines: [t("nfc.failed")],
      actions: [{ label: t("nfc.retry"), primary: true, onClick: () => attempt() }, homeAction],
    });
  }

  await attempt();
}

// --- Admin: managing a task's tags (Tasks page, edit wizard) -------------

export function nfcTagUrl(code) {
  return `${window.location.origin}/nfc/${code}`;
}

const canWriteNfc = typeof window !== "undefined" && "NDEFReader" in window;

export function nfcTagsSectionHtml() {
  return `
    <div id="nfc-tag-section" style="margin-top: var(--space-6);">
      <p class="wizard-step-title">${escapeHtml(t("nfc.tags_title"))}</p>
      <p class="wizard-step-sub">${escapeHtml(t("nfc.tags_desc"))}</p>
      <div class="stack" id="nfc-tag-list"></div>
      <div class="stack" style="margin-top: var(--space-3); gap: var(--space-2);">
        <input class="input" id="nfc-tag-label" maxlength="100" placeholder="${escapeAttr(t("nfc.label_placeholder"))}" />
        <button type="button" class="btn btn-ghost btn-block" id="nfc-tag-add" style="justify-content: center;">
          ${icons.plus}<span>${escapeHtml(t("nfc.create_tag"))}</span>
        </button>
      </div>
    </div>`;
}

async function writeTag(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  showToast(t("nfc.write_hold"), "info");
  try {
    const writer = new NDEFReader();
    await writer.write({ records: [{ recordType: "url", data: url }] }, { signal: controller.signal });
    showToast(t("nfc.write_done"), "success");
  } catch (err) {
    showToast(err?.name === "AbortError" ? t("nfc.write_timeout") : t("nfc.write_failed"), "danger");
  } finally {
    clearTimeout(timer);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(t("nfc.copied"), "success");
  } catch {
    // Clipboard API needs a secure context/permission — the URL is
    // still shown in the row, selectable by hand.
    showToast(t("nfc.copy_failed"), "warning");
  }
}

export async function initNfcTagsSection(body, task) {
  const listEl = body.querySelector("#nfc-tag-list");
  const labelEl = body.querySelector("#nfc-tag-label");
  const addBtn = body.querySelector("#nfc-tag-add");
  if (!listEl) return;

  async function refresh() {
    let tags;
    try {
      tags = await api.get(`${HB}/tasks/${task.id}/nfc-tags`, { silent: true });
    } catch {
      listEl.innerHTML = `<div class="empty-state">${escapeHtml(t("nfc.couldnt_load_tags"))}</div>`;
      return;
    }
    listEl.innerHTML = tags.length
      ? tags
          .map((tag) => {
            const url = nfcTagUrl(tag.code);
            return `
        <div class="list-row" data-tag-id="${tag.id}" data-url="${escapeAttr(url)}">
          <div class="list-row-body">
            <div class="list-row-title">${escapeHtml(tag.label || t("nfc.tag_untitled"))}</div>
            <div class="list-row-meta"><span class="nfc-tag-url">${escapeHtml(url)}</span></div>
          </div>
          <div class="list-row-actions">
            ${canWriteNfc ? `<button type="button" class="btn btn-ghost nfc-write-btn">${escapeHtml(t("nfc.write_btn"))}</button>` : ""}
            <button type="button" class="btn btn-ghost nfc-copy-btn">${escapeHtml(t("nfc.copy_btn"))}</button>
            <button type="button" class="btn btn-icon btn-ghost nfc-delete-btn" aria-label="${escapeAttr(t("common.delete"))}">${icons.trash}</button>
          </div>
        </div>`;
          })
          .join("")
      : `<span class="muted" style="font-size: var(--font-size-sm);">${escapeHtml(t("nfc.no_tags_yet"))}</span>`;

    listEl.querySelectorAll("[data-tag-id]").forEach((row) => {
      const url = row.dataset.url;
      row.querySelector(".nfc-copy-btn").addEventListener("click", () => copyText(url));
      row.querySelector(".nfc-write-btn")?.addEventListener("click", () => writeTag(url));
      row.querySelector(".nfc-delete-btn").addEventListener("click", async () => {
        const ok = await showConfirmDialog({
          title: t("nfc.delete_title"),
          message: t("nfc.delete_message"),
          confirmLabel: t("common.delete"),
          danger: true,
        });
        if (!ok) return;
        try {
          await api.del(`${HB}/nfc-tags/${row.dataset.tagId}`);
          showToast(t("nfc.tag_deleted"), "success");
          await refresh();
        } catch {
          /* api.js already showed a toast */
        }
      });
    });
  }

  addBtn.addEventListener("click", async () => {
    addBtn.disabled = true;
    try {
      await api.post(`${HB}/tasks/${task.id}/nfc-tags`, { label: labelEl.value.trim() || null });
      labelEl.value = "";
      showToast(t("nfc.tag_created"), "success");
      await refresh();
      // Not auto-writing here: Web NFC's write() needs a fresh user
      // gesture, which has usually expired after the round-trip above —
      // the new row's own Write button is the next tap instead.
    } catch {
      /* api.js already showed a toast */
    } finally {
      addBtn.disabled = false;
    }
  });

  await refresh();
}
