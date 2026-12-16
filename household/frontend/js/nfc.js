// NFC tag support. A physical tag only stores a URL — `{origin}/nfc/{code}`
// — so any phone (iPhone or Android, no app open) opens this app straight
// at /nfc/<code> when it's tapped, and renderNfc() below completes the
// tag's task for whoever is logged in on that phone — instantly for a tag
// with one task, or from a "which one did you do?" list for a tag with
// several. Nothing here needs the Web NFC API; it's only used, where
// available (Chrome on Android), as a convenience for an admin WRITING a
// tag from the Admin panel's tag editor (initNfcAdminSection). Tags can
// also be written with any NFC writer app by copying the tag's URL.
import { CONFIG } from "./config.js";
import { api } from "./api.js";
import { icons } from "./icons.js";
import { getCurrentUserInfo, groupRoleMapReady } from "./auth.js";
import { showToast } from "./toast.js";
import { showConfirmDialog } from "./confirmDialog.js";
import { invalidateAllTasksCache } from "./home.js";
import { escapeHtml, escapeAttr } from "./util.js";
import { openTaskPickerModal } from "./taskPicker.js";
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
  // Parked until this tap reaches a final outcome (any screen with
  // buttons), so anything that throws the page away mid-flow — an expired
  // token's hard redirect to /login, i18n.js's one-time locale-reconcile
  // reload right after a first login — resumes it on the next boot
  // (main.js). A resume after the POST already went through is harmless:
  // the backend's dedup window returns the earlier completion, with Undo.
  rememberPendingNfcPath(path);
  // Take /nfc/<code> out of the address bar and history right away: a
  // refresh or Back must never re-open this route and fire a second
  // completion on its own.
  window.history.replaceState({}, "", "/home");

  container.innerHTML = `<div class="page"><div class="nfc-result" id="nfc-result"></div></div>`;
  const root = container.querySelector("#nfc-result");

  function show({ tone = "neutral", icon = icons.nfc, title, lines = [], actions = [], extraHtml = "" }) {
    if (actions.length) clearPendingNfcPath();
    root.className = `nfc-result nfc-result-${tone}`;
    root.innerHTML = `
      <div class="nfc-result-icon">${icon}</div>
      ${title ? `<h2 class="nfc-result-title">${escapeHtml(title)}</h2>` : ""}
      ${lines.map((l) => `<p class="nfc-result-line">${escapeHtml(l)}</p>`).join("")}
      ${extraHtml}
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

  if (tagInfo.tasks.length === 0) {
    show({ tone: "warning", title: tagInfo.label || t("nfc.tag_untitled"), lines: [t("nfc.no_tasks_on_tag")], actions: [homeAction] });
    return;
  }
  if (tagInfo.tasks.length === 1) {
    await runSingle(tagInfo.tasks[0]);
  } else {
    runPicker();
  }

  // --- One task: completes on the tap itself -----------------------------
  async function runSingle(task) {
    const flags = { force: false, force_daily_cap: false };

    async function attempt() {
      show({ title: task.task_name, lines: [t("nfc.completing")] });
      const out = await completeTask(code, task.task_id, flags);
      if (out.unauthorized) return; // pending path stays parked; resumes after login
      if (out.res) showDone(out.res);
      else showError(out.err);
    }

    function showDone(res) {
      show({
        tone: "success",
        icon: icons.check,
        title: task.task_name,
        lines: [t("nfc.points_earned", { points: res.entry.points }), doneLine(res)],
        actions: [
          { label: t("nfc.undo"), onClick: (btn) => undo(res.entry.id, btn) },
          { ...homeAction, primary: true },
        ],
      });
    }

    async function undo(entryId, btn) {
      btn.disabled = true;
      if (!(await undoEntry(entryId))) {
        btn.disabled = false;
        return;
      }
      flags.force = false;
      flags.force_daily_cap = false;
      show({
        title: task.task_name,
        lines: [t("nfc.undone")],
        actions: [{ label: t("nfc.complete_again"), onClick: () => attempt() }, { ...homeAction, primary: true }],
      });
    }

    function showError(err) {
      const d = describeError(err);
      const actions = [];
      if (d.override) {
        actions.push({
          label: d.override.label,
          primary: true,
          onClick: () => {
            flags[d.override.flag] = true;
            attempt();
          },
        });
      } else if (d.retry) {
        actions.push({ label: t("nfc.retry"), primary: true, onClick: () => attempt() });
      }
      actions.push(homeAction);
      show({ tone: d.tone, title: task.task_name, lines: d.lines, actions });
    }

    await attempt();
  }

  // --- Several tasks: the user picks which one(s) they did -----------------
  // One row per task, each with its own button, rather than checkboxes and
  // a single submit: each completion can be refused on its own (daily cap,
  // chained task) and needs its own informed override and its own Undo.
  function runPicker() {
    const rows = tagInfo.tasks.map((task) => ({
      task,
      state: task.active ? "idle" : "inactive",
      flags: { force: false, force_daily_cap: false },
      res: null,
      err: null,
    }));

    show({
      title: tagInfo.label || t("nfc.tag_untitled"),
      lines: [t("nfc.pick_prompt")],
      extraHtml: `<div class="stack nfc-pick-list" id="nfc-pick-list"></div>`,
      actions: [{ ...homeAction, primary: false }],
    });
    const listEl = root.querySelector("#nfc-pick-list");
    listEl.innerHTML = rows.map((_, i) => `<div class="nfc-pick-row" data-row="${i}"></div>`).join("");
    rows.forEach((_, i) => renderRow(i));

    function renderRow(i) {
      const row = rows[i];
      const el = listEl.querySelector(`[data-row="${i}"]`);
      const pts = t("nfc.points_value", { points: row.task.points });
      let status = "";
      let tone = "";
      const buttons = [];
      if (row.state === "idle") {
        status = pts;
        buttons.push({ id: "complete", label: t("nfc.complete_btn"), primary: true });
      } else if (row.state === "busy") {
        status = t("nfc.completing");
        buttons.push({ id: "complete", label: t("nfc.complete_btn"), primary: true, disabled: true });
      } else if (row.state === "inactive") {
        status = t("nfc.inactive");
        tone = "muted";
      } else if (row.state === "done") {
        status = `${t("nfc.points_earned", { points: row.res.entry.points })} · ${doneLine(row.res)}`;
        tone = "success";
        buttons.push({ id: "undo", label: t("nfc.undo") });
      } else if (row.state === "error") {
        const d = describeError(row.err);
        status = d.lines.join(" ");
        tone = d.tone === "danger" ? "danger" : "warning";
        if (d.override) buttons.push({ id: "override", label: d.override.label, primary: true });
        else if (d.retry) buttons.push({ id: "complete", label: t("nfc.retry"), primary: true });
      }
      el.className = `nfc-pick-row${row.state === "done" ? " nfc-pick-done" : ""}${row.state === "inactive" ? " nfc-pick-inactive" : ""}`;
      el.innerHTML = `
        <div class="nfc-pick-check">${row.state === "done" ? icons.check : ""}</div>
        <div class="nfc-pick-main">
          <div class="nfc-pick-name">${escapeHtml(row.task.task_name)}</div>
          <div class="nfc-pick-status${tone ? ` nfc-pick-status-${tone}` : ""}">${escapeHtml(status)}</div>
        </div>
        <div class="nfc-pick-actions">
          ${buttons
            .map(
              (b) =>
                `<button type="button" class="btn ${b.primary ? "btn-primary" : "btn-ghost"}" data-btn="${b.id}"${b.disabled ? " disabled" : ""}>${escapeHtml(b.label)}</button>`
            )
            .join("")}
        </div>`;
      el.querySelector('[data-btn="complete"]')?.addEventListener("click", () => complete(i));
      el.querySelector('[data-btn="undo"]')?.addEventListener("click", (e) => undoRow(i, e.currentTarget));
      el.querySelector('[data-btn="override"]')?.addEventListener("click", () => {
        const d = describeError(row.err);
        if (d.override) row.flags[d.override.flag] = true;
        complete(i);
      });
    }

    async function complete(i) {
      const row = rows[i];
      row.state = "busy";
      renderRow(i);
      const out = await completeTask(code, row.task.task_id, row.flags);
      if (out.unauthorized) return; // api.js is redirecting to /login
      if (out.res) {
        row.state = "done";
        row.res = out.res;
      } else {
        row.state = "error";
        row.err = out.err;
      }
      renderRow(i);
    }

    async function undoRow(i, btn) {
      const row = rows[i];
      btn.disabled = true;
      if (!(await undoEntry(row.res.entry.id))) {
        btn.disabled = false;
        return;
      }
      row.state = "idle";
      row.res = null;
      row.flags = { force: false, force_daily_cap: false };
      renderRow(i);
    }
  }
}

// --- Tap-screen helpers ---------------------------------------------------

/** POSTs one completion. Returns { res } | { err } | { unauthorized }. */
async function completeTask(code, taskId, flags) {
  try {
    const res = await api.post(`${HB}/nfc/${code}/complete`, { ...flags, task_id: taskId }, { silent: true });
    invalidateAllTasksCache();
    return { res };
  } catch (err) {
    // 401: api.js redirects to /login; the pending path stays parked so
    // this tap resumes after logging back in.
    if (err.status === 401) return { unauthorized: true };
    return { err };
  }
}

async function undoEntry(entryId) {
  try {
    await api.del(`${HB}/points/${entryId}`);
  } catch {
    return false; // api.js already showed a toast
  }
  invalidateAllTasksCache();
  return true;
}

function doneLine(res) {
  if (res.duplicate) return t("nfc.duplicate");
  // Someone else held it on the Board — this tap took it over for you.
  if (res.taken_over_from) return t("nfc.taken_over", { name: res.taken_over_from });
  if (res.kind === "todo") return t("nfc.completed_todo");
  return t("nfc.completed");
}

/** Turns a refused completion into what to show and which override (if
 * any) to offer: { tone, lines, override: {flag, label} | null, retry }. */
function describeError(err) {
  const detail = err.detail && typeof err.detail === "object" ? err.detail : null;
  if (err.status === 403) {
    return { tone: "warning", lines: [t("nfc.read_only")], override: null, retry: false };
  }
  if (err.status === 404) {
    // Two different 404s: the tag itself is gone (deleted since the tap
    // screen resolved it), or an admin just took this task off the tag.
    const tagGone = err.detail === "Unknown NFC tag";
    return { tone: "danger", lines: [t(tagGone ? "nfc.unknown_tag" : "nfc.task_not_on_tag")], override: null, retry: false };
  }
  if (err.status === 409 && detail) {
    if (detail.code === "inactive") {
      return { tone: "warning", lines: [t("nfc.inactive")], override: null, retry: false };
    }
    if (detail.code === "chain_child") {
      return {
        tone: "warning",
        lines: [t("nfc.chain_child")],
        override: { flag: "force", label: t("nfc.complete_anyway") },
        retry: false,
      };
    }
    if (detail.code === "daily_cap") {
      return {
        tone: "warning",
        lines: [t("nfc.daily_cap", { count: detail.done_today ?? 0 })],
        override: { flag: "force_daily_cap", label: t("nfc.log_anyway") },
        retry: false,
      };
    }
  }
  return { tone: "danger", lines: [t("nfc.failed")], override: null, retry: true };
}

// --- Admin: the NFC tag editor (Admin panel) -----------------------------

export function nfcTagUrl(code) {
  return `${window.location.origin}/nfc/${code}`;
}

const canWriteNfc = typeof window !== "undefined" && "NDEFReader" in window;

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

/** Renders the Admin panel's NFC tag list + "New NFC tag" button into
 * `root`. */
export async function initNfcAdminSection(root) {
  root.innerHTML = `
    <div class="stack" id="nfc-admin-list"></div>
    <button type="button" class="btn btn-block" id="nfc-admin-new" style="margin-top: var(--space-3);">
      ${icons.plus}<span>${escapeHtml(t("nfc.new_tag_btn"))}</span>
    </button>`;
  const listEl = root.querySelector("#nfc-admin-list");
  let tags = [];

  async function refresh() {
    try {
      tags = await api.get(`${HB}/nfc-tags`, { silent: true });
    } catch {
      listEl.innerHTML = `<div class="empty-state">${escapeHtml(t("nfc.couldnt_load_tags"))}</div>`;
      return;
    }
    if (tags.length === 0) {
      listEl.innerHTML = `<span class="muted" style="font-size: var(--font-size-sm);">${escapeHtml(t("nfc.no_tags_yet"))}</span>`;
      return;
    }
    listEl.innerHTML = tags
      .map((tag) => {
        const url = nfcTagUrl(tag.code);
        const taskLine = tag.tasks.length
          ? tag.tasks.map((x) => x.task_name).join(" · ")
          : `⚠ ${t("nfc.no_tasks_on_tag_admin")}`;
        const mode = tag.tasks.length > 1 ? t("nfc.mode_pick") : t("nfc.mode_instant");
        return `
        <div class="nfc-admin-tag" data-tag-id="${tag.id}">
          <div class="list-row-body">
            <div class="list-row-title">${escapeHtml(tag.label || t("nfc.tag_untitled"))}</div>
            <div class="list-row-meta"><span>${escapeHtml(taskLine)}</span></div>
            <div class="list-row-meta"><span class="muted">${escapeHtml(mode)}</span></div>
            <div class="list-row-meta"><span class="nfc-tag-url">${escapeHtml(url)}</span></div>
          </div>
          <div class="nfc-admin-tag-actions">
            ${canWriteNfc ? `<button type="button" class="btn btn-ghost" data-act="write">${escapeHtml(t("nfc.write_btn"))}</button>` : ""}
            <button type="button" class="btn btn-ghost" data-act="copy">${escapeHtml(t("nfc.copy_btn"))}</button>
            <button type="button" class="btn btn-icon btn-ghost" data-act="edit" aria-label="${escapeAttr(t("nfc.edit_tag_title"))}">${icons.edit}</button>
            <button type="button" class="btn btn-icon btn-ghost" data-act="delete" aria-label="${escapeAttr(t("common.delete"))}">${icons.trash}</button>
          </div>
        </div>`;
      })
      .join("");

    listEl.querySelectorAll("[data-tag-id]").forEach((row) => {
      const tag = tags.find((x) => String(x.id) === row.dataset.tagId);
      const url = nfcTagUrl(tag.code);
      row.querySelector('[data-act="write"]')?.addEventListener("click", () => writeTag(url));
      row.querySelector('[data-act="copy"]').addEventListener("click", () => copyText(url));
      row.querySelector('[data-act="edit"]').addEventListener("click", () => openTagEditor(tag, refresh));
      row.querySelector('[data-act="delete"]').addEventListener("click", async () => {
        const ok = await showConfirmDialog({
          title: t("nfc.delete_title"),
          message: t("nfc.delete_message"),
          confirmLabel: t("common.delete"),
          danger: true,
        });
        if (!ok) return;
        try {
          await api.del(`${HB}/nfc-tags/${tag.id}`);
          showToast(t("nfc.tag_deleted"), "success");
          await refresh();
        } catch {
          /* api.js already showed a toast */
        }
      });
    });
  }

  root.querySelector("#nfc-admin-new").addEventListener("click", () => openTagEditor(null, refresh));
  await refresh();
}

/** Create (`tag` null) or edit a tag: its name and the tasks it offers. */
function openTagEditor(tag, onSaved) {
  const selected = tag ? tag.tasks.map((x) => ({ id: x.task_id, name: x.task_name })) : [];
  let allTasks = null;
  let categories = [];

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h2>${escapeHtml(tag ? t("nfc.edit_tag_title") : t("nfc.new_tag_title"))}</h2>
        <button class="btn btn-icon btn-ghost" id="nfc-ed-close" aria-label="${escapeAttr(t("common.close"))}">${icons.close}</button>
      </div>
      <div class="stack">
        <div class="field">
          <label for="nfc-ed-name">${escapeHtml(t("nfc.name_label"))}</label>
          <input class="input" id="nfc-ed-name" maxlength="100" placeholder="${escapeAttr(t("nfc.name_placeholder"))}" value="${escapeAttr(tag?.label || "")}" />
        </div>
        <div class="field">
          <label>${escapeHtml(t("nfc.tasks_label"))}</label>
          <p class="muted" style="font-size: var(--font-size-xs); margin: 0 0 var(--space-2);">${escapeHtml(t("nfc.tasks_hint"))}</p>
          <div class="stack" id="nfc-ed-tasks"></div>
          <button type="button" class="btn btn-ghost btn-block" id="nfc-ed-add" style="justify-content: center; margin-top: var(--space-2);">
            ${icons.plus}<span>${escapeHtml(t("nfc.add_task_btn"))}</span>
          </button>
        </div>
        ${tag ? `<p class="muted" style="font-size: var(--font-size-xs); margin: 0;">${escapeHtml(t("nfc.edit_keeps_link"))}</p>` : ""}
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary grow" id="nfc-ed-save">${escapeHtml(t("common.save"))}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector("#nfc-ed-close").addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  const tasksEl = overlay.querySelector("#nfc-ed-tasks");
  function renderTasks() {
    if (selected.length === 0) {
      tasksEl.innerHTML = `<span class="muted" style="font-size: var(--font-size-sm);">${escapeHtml(t("nfc.no_tasks_selected"))}</span>`;
      return;
    }
    tasksEl.innerHTML = selected
      .map(
        (x, i) => `
        <div class="list-row" data-i="${i}">
          <div class="list-row-body"><div class="list-row-title">${escapeHtml(x.name)}</div></div>
          <button type="button" class="btn btn-icon btn-ghost" data-up="${i}" aria-label="${escapeAttr(t("nfc.move_up_aria", { name: x.name }))}"${i === 0 ? " disabled" : ""}>↑</button>
          <button type="button" class="btn btn-icon btn-ghost" data-remove="${i}" aria-label="${escapeAttr(t("nfc.remove_task_aria", { name: x.name }))}">${icons.close}</button>
        </div>`
      )
      .join("");
    tasksEl.querySelectorAll("[data-remove]").forEach((btn) =>
      btn.addEventListener("click", () => {
        selected.splice(Number(btn.dataset.remove), 1);
        renderTasks();
      })
    );
    tasksEl.querySelectorAll("[data-up]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.up);
        [selected[i - 1], selected[i]] = [selected[i], selected[i - 1]];
        renderTasks();
      })
    );
  }
  renderTasks();

  const addBtn = overlay.querySelector("#nfc-ed-add");
  addBtn.addEventListener("click", async () => {
    if (!allTasks) {
      addBtn.disabled = true;
      try {
        [allTasks, categories] = await Promise.all([api.get(`${HB}/tasks?active=true`), api.get(`${HB}/categories`)]);
      } catch {
        return; // api.js already showed a toast
      } finally {
        addBtn.disabled = false;
      }
    }
    const taken = new Set(selected.map((x) => x.id));
    openTaskPickerModal({
      tasks: allTasks.filter((x) => !taken.has(x.id)),
      categories,
      title: t("nfc.add_task_btn"),
      onSelect: (task) => {
        if (!task) return;
        selected.push({ id: task.id, name: task.name });
        renderTasks();
      },
    });
  });

  const saveBtn = overlay.querySelector("#nfc-ed-save");
  saveBtn.addEventListener("click", async () => {
    const label = overlay.querySelector("#nfc-ed-name").value.trim();
    if (!label) {
      showToast(t("nfc.name_required"), "warning");
      return;
    }
    if (selected.length === 0) {
      showToast(t("nfc.tasks_required"), "warning");
      return;
    }
    const payload = { label, task_ids: selected.map((x) => x.id) };
    saveBtn.disabled = true;
    try {
      if (tag) await api.patch(`${HB}/nfc-tags/${tag.id}`, payload);
      else await api.post(`${HB}/nfc-tags`, payload);
      // Not auto-writing after a create: Web NFC's write() needs a fresh
      // user gesture, which has usually expired after the round-trip —
      // the new row's own Write button is the next tap instead.
      showToast(tag ? t("nfc.tag_saved") : t("nfc.tag_created"), "success");
      close();
      await onSaved();
    } catch {
      /* api.js already showed a toast */
    } finally {
      saveBtn.disabled = false;
    }
  });
}
