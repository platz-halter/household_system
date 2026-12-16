import { CONFIG } from "./config.js";
import { api, fetchImageUrl } from "./api.js";
import { getCurrentUserInfo } from "./auth.js";
import { icons } from "./icons.js";
import { showToast } from "./toast.js";
import { showConfirmDialog } from "./confirmDialog.js";
import { escapeHtml, escapeAttr, initials, timeAgo, showSkeletonAfterDelay, WEEKDAY_LABELS } from "./util.js";
import { t, getLocale } from "./i18n.js";

const HB = CONFIG.HOUSEHOLD_BASE;

const state = { period: "week", scope: "me" };
let meCache = null;
let settingsCache = null;

function isAdmin() {
  const info = getCurrentUserInfo();
  return Boolean(info && info.role === "admin");
}

async function getSettings() {
  if (!settingsCache) {
    try {
      settingsCache = await api.get(`${HB}/settings`);
    } catch {
      settingsCache = {};
    }
  }
  return settingsCache;
}

function formatMoney(points, rate, currency) {
  return (points * rate).toLocaleString(getLocale(), { style: "currency", currency });
}

export async function renderStats(container) {
  container.innerHTML = `
    <div class="page">
      <div class="section-heading">
        <h2>${escapeHtml(t("stats.leaderboard_heading"))}</h2>
        <div class="segmented" id="period-segmented">
          <button data-period="all">${escapeHtml(t("stats.period_all"))}</button>
          <button data-period="week" class="active">${escapeHtml(t("stats.period_week"))}</button>
          <button data-period="lastweek">${escapeHtml(t("stats.period_lastweek"))}</button>
          <button data-period="month">${escapeHtml(t("stats.period_month"))}</button>
        </div>
      </div>
      <div id="leaderboard-list"></div>

      <div class="section-heading">
        <h2>${escapeHtml(t("stats.activity_heading"))}</h2>
        <div class="segmented" id="scope-segmented">
          <button data-scope="household">${escapeHtml(t("stats.scope_household"))}</button>
          <button data-scope="me" class="active">${escapeHtml(t("stats.scope_me"))}</button>
        </div>
      </div>
      <div class="heatmap-wrap">
        <div class="heatmap-daylabels-col">
          <div class="heatmap-months-spacer"></div>
          <div class="heatmap-daylabels" id="heatmap-daylabels"></div>
        </div>
        <div class="heatmap-scroll" id="heatmap-scroll">
          <div class="heatmap-months" id="heatmap-months"></div>
          <div class="heatmap-grid" id="heatmap-grid"></div>
        </div>
      </div>
      <div class="heatmap-legend">
        <span>${escapeHtml(t("stats.legend_less"))}</span>
        <span class="heatmap-cell"></span>
        <span class="heatmap-cell heat-1"></span>
        <span class="heatmap-cell heat-2"></span>
        <span class="heatmap-cell heat-3"></span>
        <span class="heatmap-cell heat-4"></span>
        <span>${escapeHtml(t("stats.legend_more"))}</span>
      </div>

      <div class="section-heading"><h2>${escapeHtml(t("stats.recent_activity_heading"))}</h2></div>
      <div id="recent-list" class="stack"></div>
    </div>
  `;

  wireSegmented(container, "#period-segmented", "data-period", (val) => {
    state.period = val;
    loadLeaderboard(container);
  });
  wireSegmented(container, "#scope-segmented", "data-scope", (val) => {
    state.scope = val;
    loadHeatmap(container);
  });

  await Promise.all([loadLeaderboard(container), loadHeatmap(container), loadRecent(container)]);
}

function wireSegmented(container, rootSel, attr, onChange) {
  const root = container.querySelector(rootSel);
  root.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      root.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      onChange(btn.getAttribute(attr));
    });
  });
}

// Maps this page's own period ids to the backend's `period` values —
// resolved server-side (against the admin's configured week start, in
// UTC) rather than computed here, so this page never has to know that
// setting or juggle the local-vs-UTC day-boundary gap plain client-side
// date math had (see crud.resolve_leaderboard_bounds).
const PERIOD_PARAM = { all: "all", week: "this_week", lastweek: "last_week", month: "this_month" };

async function loadLeaderboard(container) {
  const root = container.querySelector("#leaderboard-list");
  if (!root) return;
  const cancelSkeleton = showSkeletonAfterDelay(root, `<div class="skeleton" style="height: 48px;"></div>`);
  try {
    const rows = await api.get(`${HB}/points/leaderboard?period=${PERIOD_PARAM[state.period]}`);
    cancelSkeleton();
    if (rows.length === 0) {
      root.innerHTML = `<div class="empty-state">${escapeHtml(t("stats.no_one_yet"))}</div>`;
      return;
    }
    const { points_to_money_rate, currency } = await getSettings();
    root.innerHTML = rows
      .map(
        (row, i) => `
        <div class="leaderboard-row">
          <span class="leaderboard-rank">${i + 1}</span>
          <div class="user-avatar"${row.user.image_path ? ` data-avatar-user-id="${row.user.id}"` : ""}>${escapeHtml(initials(row.user.display_name))}</div>
          <span class="leaderboard-name">${escapeHtml(row.user.display_name)}</span>
          <span class="leaderboard-points">${row.total_points} ${escapeHtml(t("common.pts"))}${points_to_money_rate ? ` <span class="muted" style="font-weight: 500;">(${formatMoney(row.total_points, points_to_money_rate, currency)})</span>` : ""}</span>
        </div>`
      )
      .join("");
    hydrateAvatars(root);
  } catch {
    cancelSkeleton();
    root.innerHTML = `<div class="empty-state">${escapeHtml(t("stats.couldnt_load_leaderboard"))}</div>`;
  }
}

// Photos load in after the initial render rather than blocking it — same
// "initials now, swap in the real photo when it arrives" pattern as the
// Settings page avatar, just applied to however many rows are on screen.
async function hydrateAvatars(root) {
  const els = root.querySelectorAll("[data-avatar-user-id]");
  await Promise.all(
    [...els].map(async (el) => {
      const objectUrl = await fetchImageUrl(`${HB}/users/${el.dataset.avatarUserId}/photo`);
      if (objectUrl) {
        el.innerHTML = `<img src="${objectUrl}" alt="" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" />`;
      }
    })
  );
}

async function loadRecent(container) {
  const root = container.querySelector("#recent-list");
  if (!root) return;
  const cancelSkeleton = showSkeletonAfterDelay(root, `<div class="skeleton" style="height: 40px;"></div>`);
  try {
    const entries = await api.get(`${HB}/points/recent?limit=20`);
    cancelSkeleton();
    if (entries.length === 0) {
      root.innerHTML = `<div class="empty-state">${escapeHtml(t("stats.no_activity_yet"))}</div>`;
      return;
    }
    // Only for a direct task completion (source == "task") — a todo
    // completion also means a completed Board item, and undoing just the
    // points here would leave that stuck showing completed with nothing
    // to show for it (see main.delete_points_entry's own scoping). An
    // admin can remove anyone's; any other writable user only their own
    // (a viewer never — the backend's can_write gate rejects it anyway).
    const info = getCurrentUserInfo();
    const admin = isAdmin();
    const writable = Boolean(info && (info.role === "admin" || info.role === "user"));
    const me = writable ? await getMe() : null;
    const canRemoveEntry = (e) => e.source === "task" && (admin || (me && e.household_user.id === me.id));
    root.innerHTML = entries
      .map((e) => {
        const label = e.task_name || e.todo_title || (e.source === "task" ? t("stats.deleted_task") : t("stats.deleted_todo"));
        return `
          <div class="list-row" style="cursor: default;">
            <div class="avatar-sm"${e.household_user.image_path ? ` data-avatar-user-id="${e.household_user.id}"` : ""}>${escapeHtml(initials(e.household_user.display_name))}</div>
            <div class="list-row-body">
              <div class="muted" style="font-size: var(--font-size-xs);">${escapeHtml(t("stats.completed_by_label", { name: e.household_user.display_name }))}</div>
              <div class="list-row-title">${escapeHtml(label)}</div>
              <div class="list-row-meta"><span>${timeAgo(e.earned_at)}</span></div>
            </div>
            <div class="list-row-points"><span>+${e.points}</span><span class="muted">${escapeHtml(t("common.pts"))}</span></div>
            ${
              canRemoveEntry(e)
                ? `<button class="btn btn-icon" data-remove-entry="${e.id}"${me && e.household_user.id === me.id ? " data-own=\"1\"" : ""} aria-label="${escapeAttr(t("stats.remove_entry_aria", { label }))}">${icons.trash}</button>`
                : ""
            }
          </div>`;
      })
      .join("");
    hydrateAvatars(root);
    root.querySelectorAll("[data-remove-entry]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const ok = await showConfirmDialog({
          title: t("stats.remove_entry_title"),
          message: t(btn.dataset.own ? "stats.remove_own_entry_message" : "stats.remove_entry_message"),
          confirmLabel: t("common.delete"),
          danger: true,
        });
        if (!ok) return;
        try {
          await api.del(`${HB}/points/${btn.dataset.removeEntry}`);
          showToast(t("stats.remove_entry_toast"), "success");
          loadRecent(container);
          loadLeaderboard(container);
          loadHeatmap(container);
        } catch {
          /* api.js already showed a toast */
        }
      });
    });
  } catch {
    cancelSkeleton();
    root.innerHTML = `<div class="empty-state">${escapeHtml(t("stats.couldnt_load_recent"))}</div>`;
  }
}

async function getMe() {
  if (!meCache) {
    try {
      meCache = await api.get(`${HB}/me`);
    } catch {
      meCache = null;
    }
  }
  return meCache;
}

/** Lays flat [{date, points}, ...] (ascending, contiguous) into weeks of 7,
 * starting on the household's configured week-start weekday (0=Mon..6=Sun,
 * same convention as the backend's `crud.week_bounds` — see
 * PROJECT_STATE.md), padding both ends with nulls so every week column has
 * exactly 7 slots. */
function buildWeeks(days, weekStart) {
  if (days.length === 0) return [];
  const first = new Date(`${days[0].date}T00:00:00`);
  const mondayFirst = (first.getDay() + 6) % 7; // JS getDay(): 0=Sun..6=Sat -> 0=Mon..6=Sun
  const firstWeekday = (mondayFirst - weekStart + 7) % 7;
  const padded = Array(firstWeekday).fill(null).concat(days);
  while (padded.length % 7 !== 0) padded.push(null);
  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7));
  return weeks;
}

/** Same Mon..Sun labels as elsewhere in this app (`util.js`'s
 * WEEKDAY_LABELS(), 2-3 letter abbreviations depending on language —
 * sliced to 2 here for this tight-space row), rotated so the configured
 * week-start weekday comes first — keeps the label row above the grid
 * in sync with how buildWeeks() above actually lays out columns. */
function dayLabels(weekStart) {
  const monFirst = WEEKDAY_LABELS().map((l) => l.slice(0, 2));
  return monFirst.slice(weekStart).concat(monFirst.slice(0, weekStart));
}

/** Buckets a day's points into 5 shades (0-4) relative to the busiest day
 * in range — same idea as GitHub's contribution graph, just monochrome. */
function heatBucket(points, max) {
  if (!points || max <= 0) return 0;
  const ratio = points / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

async function loadHeatmap(container) {
  const gridRoot = container.querySelector("#heatmap-grid");
  const monthsRoot = container.querySelector("#heatmap-months");
  const dayLabelsRoot = container.querySelector("#heatmap-daylabels");
  if (!gridRoot) return;
  gridRoot.innerHTML = "";
  monthsRoot.innerHTML = "";

  const { week_start_weekday } = await getSettings();
  const weekStart = week_start_weekday ?? 0;
  if (dayLabelsRoot) {
    dayLabelsRoot.innerHTML = dayLabels(weekStart)
      .map((label) => `<span>${escapeHtml(label)}</span>`)
      .join("");
  }

  let householdUserId = null;
  if (state.scope === "me") {
    const me = await getMe();
    if (!me) return;
    householdUserId = me.id;
  }

  let days;
  try {
    const qs = householdUserId ? `?household_user_id=${householdUserId}` : "";
    days = await api.get(`${HB}/points/activity${qs}`);
  } catch {
    gridRoot.innerHTML = `<div class="empty-state">${escapeHtml(t("stats.couldnt_load_activity"))}</div>`;
    return;
  }

  const max = Math.max(1, ...days.map((d) => d.points));
  const weeks = buildWeeks(days, weekStart);

  let lastMonth = null;
  weeks.forEach((week) => {
    const monthLabel = document.createElement("div");
    const firstReal = week.find((d) => d);
    if (firstReal) {
      const month = new Date(`${firstReal.date}T00:00:00`).getMonth();
      if (month !== lastMonth) {
        monthLabel.textContent = new Date(`${firstReal.date}T00:00:00`).toLocaleDateString(getLocale(), {
          month: "short",
        });
        lastMonth = month;
      }
    }
    monthsRoot.appendChild(monthLabel);

    week.forEach((day) => {
      const cell = document.createElement("div");
      cell.className = "heatmap-cell";
      if (day) {
        const bucket = heatBucket(day.points, max);
        if (bucket > 0) cell.classList.add(`heat-${bucket}`);
        cell.title = `${day.date}: ${day.points} ${t("common.pts")}`;
      } else {
        cell.style.visibility = "hidden";
      }
      gridRoot.appendChild(cell);
    });
  });

  // Open already scrolled to the current day, rather than the oldest one.
  const scrollRoot = container.querySelector("#heatmap-scroll");
  if (scrollRoot) scrollRoot.scrollLeft = scrollRoot.scrollWidth;
}
