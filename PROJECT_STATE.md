# Household System V2 — Project State

**Version 1.2.0** — new features on top of 1.1.0 (chained tasks, the
on-break/takeover-request additions, and five rounds of user-reported
follow-ups — all committed and now in production) and 1.0.4's four
patch releases (which sit on top of 1.0.0, the first declared release:
every `PROJECT_SPEC.md` item implemented, production hardening and a
full pre-deploy security pass done — see this file's own entries
below).
- 1.2.0 adds **Event Groups**: a named bundle of tasks (e.g. "Dinner")
  that posts all of them to the board in one tap, taking the existing
  chain-link structure into account (at the time, capped at one level;
  since lifted — see the eighth round below) so a `Set the table ->
  Clear the table` style chain still "just works" as part of the group
  without any new chaining concept, with a creator-editable per-task opt-out
  from being tagged into the group (a chained task is still created,
  just without the group's label). Trigger-time assignment reuses the
  balancer's own fairness pass immediately, rather than waiting for the
  6-hour sweep. Also adds a **schedule** per group (daily, or specific
  weekdays, at a configured UTC hour) so a group can trigger itself
  automatically instead of needing someone to tap it every time. See
  "Household service — backend"/"— frontend" for the full design, the
  stateless-preview and exclusions-not-inclusions decisions, the "a
  root todo must still fire its own chain children" fix this depended
  on, the scheduling due-check design, and the live-verification notes
  for both sides.
- 1.2.0 also picked up two small follow-ups on the Tasks/Board pages:
  the "Group by event" toggle moved onto the same row as the Board's
  Open/Completed/Cancelled/All status chips instead of its own row
  below them; and the Tasks-page calendar view now shows daily tasks on
  every day cell (muted, so weekly tasks still stand out) instead of
  leaving them off entirely — see "Household service — frontend" for
  both.
- 1.2.0 also picked up a third round: the notification panel no longer
  visibly flickers shut and reopens after "Mark all read" or dismissing
  one (a real measured empty-content gap during the re-render, not just
  a vague impression — see below); and Event Groups can now be
  triggered manually straight from the Board's New Todo modal, not only
  from the Tasks page, via a shared `eventGroups.js` module both pages
  now use for the same trigger-confirmation flow. See "Household
  service — frontend" for both.
- 1.2.0 also picked up a fourth round: Event Groups moved from a
  barely-visible icon button below the (often long) Tasks list to a
  full-width labelled button between Categories and Tasks, with a real
  call-to-action empty state on both the Tasks page and the Board's
  picker, after user feedback that the feature was hard to find. See
  "Household service — frontend" for the full entry.
- 1.2.0 also picked up a fifth round, a real design reversal: **chain
  tasks now spawn the moment their parent is created, not once it's
  completed** — user request: "Tasks should appear not only after
  finishing the pre chained task but should already be created on task
  creation." This is the opposite of 1.1.0's original, deliberate
  design (see its own entry below, which this one now supersedes for
  anything created through a `TodoItem` — a manually-posted "from task"
  todo, or an event group's root). Reassigning, claiming, or taking
  over the parent afterward never touches an already-spawned child
  (explicit user request); cancelling the parent deletes its still-open
  chain children with it (confirmed by name first), but leaves an
  already-completed or already-cancelled one alone. A new checkbox on
  the Board's New Todo form — shown only when the picked task actually
  has one — lets the poster skip spawning a chain task for that one
  todo specifically; adding or removing which tasks chain a task at all
  is still only ever done from the Tasks page. A `Task` completed
  directly from Home (a daily standing chore, or a weekly/monthly one
  with no `TodoItem` at all) still spawns its chain children at
  completion, same as before — there's no "creation" moment to hook
  into there; I flagged this scoping boundary rather than guessing it
  should also change. See "Household service — backend"/"— frontend"
  for the full design, the idempotency/cascade-delete details, and the
  live-verification notes for both sides.
- 1.2.0 also picked up a sixth round: the Board can now **bulk-delete**
  an entire triggered event occurrence in one action (a real delete,
  not a cancel, with a server-built warning naming exactly what goes —
  anything already completed is kept); both pages' event-group entry
  points moved again, this time to a dedicated secondary FAB stacked
  above the primary one, after feedback that the previous placement
  (a full-width Tasks-page button, a buried Board modal-footer button)
  still wasn't intuitive; grouped Board todos now sit inside one
  bordered card per occurrence instead of just a heading above a flat
  list; the New Todo form's chain-task checkbox now names which task(s)
  it would create; and a new admin setting auto-deletes a board todo
  once it's been overdue for a configured number of days. See
  "Household service — backend"/"— frontend" for the full design and
  live-verification notes.
- 1.2.0 also picked up a seventh round: the two stacked FABs (the round
  above) weren't actually centered on the same vertical axis — fixed
  (4px, half their 8px width difference); and every "At (UTC)" schedule
  picker (the weekly reminder, an Event Group's own trigger time) was
  always interpreted as literal UTC even though nothing in the UI said
  so clearly enough — a new admin-configurable household timezone
  (default UTC, so nothing changes until someone sets it) fixes both
  the behavior and the labels. See "Household service — backend"/"—
  frontend" for the full design, the DST/weekday-crossover correctness
  notes, and live-verification notes.
- 1.2.0 also picked up an eighth round, a batch of five user-reported
  items: **(1)** the Tasks page gained a search box plus category
  filter chips (debounced, mirrors Home's own chip pattern), filtering
  the already-fetched `tasksCache` client-side rather than re-querying
  `GET /tasks` per keystroke. **(2)** Event Groups can now have one
  root **swapped out just for this trigger** without touching the
  saved group — `POST /event-groups/{id}/trigger` takes an optional
  `root_task_ids` body (`EventGroupTriggerIn`); `crud.trigger_event_group`
  gained `override_root_task_ids`, re-validated exactly like the saved
  roots, falling back to `group.roots` when omitted so a normal trigger
  (and the next one after a swapped one) is unaffected. The trigger
  confirm modal's preview re-fetches live after a swap. **(3)** iOS
  bottom-padding inconsistency between Board/Tasks and Home/Stats
  (user-reported, not yet resolved — needs real device screenshots;
  see the live-verification note below) and a storage-frontend gap
  under the bottom nav on Overview/Settings — **not fixed this round**,
  flagged rather than guessed at. **(4)** the biggest of the five: the
  **one-level chain cap from 1.1.0/1.1.0-round-4 is lifted** — chains
  can now go to any depth (user request: "add chained tasks back to
  chained tasks while preventing loops"). **(5)** "sessions time out
  very quickly" root-caused to Authentik's OAuth scope missing
  `offline_access` — without it Authentik issues no `refresh_token` at
  all, so every access-token expiry became a hard logout regardless of
  how correct the refresh-retry code itself was; fixed in
  `shared/config.py`'s default and this deployment's `.env`/
  `.env.example` (`AUTHENTIK_SCOPE`). Only affects logins from here on.
  Two more session-longevity bugs found and fixed in both frontends'
  `auth.js`/`api.js` while investigating further "stay logged in for
  multiple days" reports: **(a)** `tryRefreshAuthentikToken()` used to
  collapse every failure mode (network error, Authentik timeout, an
  actual 5xx, vs. Authentik genuinely rejecting the refresh token) into
  a single `false`, which `api.js` always treated as a real logout —
  so a transient blip (phone waking up on flaky wifi, Authentik mid
  -restart) threw away a perfectly good refresh token and forced a
  fresh login. `_doRefresh`/`tryRefreshAuthentikToken` now return
  `"ok"` / `"invalid"` / `"transient"`; `api.js` only clears tokens and
  redirects to `/login` on `"invalid"` (the refresh token itself was
  rejected), and on `"transient"` just fails that one request with a
  network-error toast, leaving the session intact to retry. **(b)** the
  existing single-tab `refreshInFlight` dedup (needed because Authentik
  rotates refresh tokens — a second concurrent user of the same
  not-yet-rotated token gets flatly rejected) had no cross-tab
  equivalent, so two tabs on the same origin (or a PWA launch alongside
  a browser tab already open) could both 401 at once, both read the
  same refresh token, and have the loser's rejection log out both tabs
  — wiping the token the winner just wrote. Wrapped the refresh in
  `navigator.locks.request("hs-token-refresh", ...)` (falling back to
  running unlocked on browsers without the Web Locks API), and inside
  the lock, re-checking whether the stored access token already moved
  on since this 401 happened — if another tab refreshed while this one
  was waiting for the lock, reuse that instead of spending what's by
  then a dead refresh token of its own. **Not changed, and left as
  recommendations instead** (both are policy choices, not bugs):
  Authentik's own **Refresh token validity** / **Access token
  validity** / the login flow's **Session duration** settings are the
  real ceiling on how many days a session survives without a new
  login — worth checking directly in Authentik, since no amount of
  frontend retry logic helps once the refresh token itself has expired
  there. And local-account logins (`auth/src/auth_service/security.py`'s
  `ACCESS_TOKEN_TTL = timedelta(hours=12)`) have no refresh token at
  all — a deliberate "local accounts are a dev/fallback path" design,
  but it does mean a 12h hard logout for anyone actually using one day
  to day; raising that TTL is a one-line change but trades away
  statelessness (a deactivated local user or role change won't take
  effect until their existing token expires), so left as the user's own
  call rather than picked for them.
  Also fixed along the way: the New Task draft-autosave (localStorage,
  so in-progress input survives an accidental close/timeout) wasn't
  cleared on an explicit cancel, only on successful save — `openModalShell`
  gained an `onDismiss` callback, fired on the X-button/backdrop-click
  but not on the caller's own post-save `close()`, so a forced
  redirect (e.g. that same session-timeout bug) still leaves the draft
  intact to restore.
  - **Chain-depth lift, full design**: `create_chain_link`'s old
    two-sided check (`is_chain_child(parent)` OR `is_chain_parent(child)`)
    is replaced with a single-parent rule (the new child can't already
    be chained from something else — `is_chain_child(child_task_id)`,
    unchanged) plus a real cycle check: the new child can't already be
    an ANCESTOR of the new parent. `crud._chain_ancestors` walks up one
    parent-link at a time (single-parent means every task's ancestors
    form a line, not a tree, so this is a plain walk, not a general
    graph search) and catches a cycle at any depth, not just the direct
    `C→A→B`-when-`A→B`-exists case a shallower first attempt missed.
    Every place that used to assume "at most one level down" now walks
    the full tree instead: `_spawn_chain_children`/
    `_spawn_chain_children_on_creation` both recurse into themselves
    after spawning each direct child (stamping `chain_spawn_handled=True`
    on each before recursing, so a later direct completion of a
    mid-chain todo can't double-spawn its own children a second time
    through the other idempotency key); the new `_todo_descendant_ids`
    BFS helper replaces single-level lookups in `cancel_todo` (deleting
    an open parent must not let Postgres's `spawned_by_todo_id` cascade
    take an already-completed grandchild down with it) and
    `_hard_delete_todos`; `preview_event_group` and
    `_event_group_run_cleanup_candidates` both walk the full
    chain-descendant tree per root instead of one level. Frontend: the
    Tasks-page chain-link editor no longer blocks a chain-child task
    from having its own chain-link picker (the old `renderCappedNotice`
    early-return is gone — a chain-child task now gets the normal
    picker, plus an informational "chained from: X" note above it); the
    picker's eligible-candidates list additionally excludes the task's
    own ancestors (walked client-side via repeated `chain-parents`
    calls), proactively avoiding a cycle the backend would reject
    anyway.
  - **Live-verified** against an isolated `household_sim` database
    (created, migrated to head, dropped afterward — the real
    `household` DB's row counts confirmed unaffected): `A→B→C`
    chain-link creation; `C→A` and `C→B` both rejected as cycles;
    `A→A` rejected (self-link); a second task rejected from chaining an
    already-chained child (single-parent rule); a todo created from
    task A spawns B's todo, which spawns C's todo (not all pointing at
    A); completing B's todo directly does not also re-spawn a second C
    todo; cancelling A's todo while C's todo is already completed keeps
    C and detaches its `spawned_by_todo_id`; a 3-level Event Group
    (`E→F→G`) correctly includes the grandchild in both
    `preview_event_group` and the run's delete-cleanup candidates. Full
    backend test suite (62 tests) still passes unmodified.
  - **Honesty note on this round's verification**: the Tasks-page
    search/filter (item 1) was only syntax-checked, never exercised in
    a real browser — this round's headless-Chromium tooling hung
    indefinitely navigating to any real localhost page (confirmed
    environmental, not an app bug: `data:` URLs navigated instantly,
    `curl` to the same URLs was instant, disabling JS still hung) and
    was abandoned in favor of API/DB-level verification for everything
    else. An earlier round's "safe-area inset" live-verification
    (topbar/safe-area padding) also turned out to have tested an
    injected literal CSS override rather than the real `env()`-based
    code path — headless Chrome always reports `0` for every
    `env()` inset, with no simulation support — so that fix, while
    plausible, was never actually confirmed against real device
    behavior either.
- 1.2.0 also picked up a ninth round: the weekly auto-report
  (`crud.run_scheduled_auto_report_if_due`) read raw UTC to decide
  which week had just completed, the same local-vs-UTC gap the
  event-group schedule and weekly nudge each already had their own
  round fixed — a household west of UTC could get its report for the
  still-ongoing week hours before that week was actually over
  locally. Fixed the same way (read `HouseholdSettings.timezone`'s
  local calendar day instead); gained an injectable `now` param for
  the same testability reason `run_scheduled_event_groups_if_due`
  already has one. Live-verified against an isolated `household_sim`
  database (a scenario straddling the UTC/local day boundary;
  dropped afterward).
  - **The bigger piece of this round**: the Task and Event Group
    create/edit dialogs were completely redesigned as mobile-first,
    multi-page wizards (2 pages for a new task, 3 for an existing one
    with a Chain tasks page; 2 for an Event Group), on direct user
    feedback that both looked cramped on mobile and some Event Group
    preview text was overflowing/unreadable. Each page groups related
    fields (Basics+Schedule / Who & options / Chain tasks) rather than
    splitting every field onto its own screen, which an earlier,
    rejected draft of this redesign left feeling too sparse. The
    modal shell itself (`.modal`/`.modal-overlay`) is untouched — a
    page taller than the viewport still falls back to its existing
    scroll, it just shouldn't need to in ordinary use. The Event
    Group preview's root rows moved from chips to full-width rows
    (clean ellipsis truncation instead of chip-wrapping), and a
    descendant's badges ("Created now", "Chained from: X") now sit on
    their own wrapping row below the title instead of sharing its
    line — the actual source of the reported overflow. The same badge
    fix was applied to the OTHER event-group preview renderer, in the
    trigger-confirm modal (`eventGroups.js`), which had the identical
    bug. That modal also gained a pencil icon in its header, next to
    Close — user request — that toggles an edit mode revealing each
    root's swap-for-a-different-task button (hidden by default now,
    rather than always visible on every row). Every `<input
    type="checkbox">` across the household frontend (ramp-up, active,
    schedule-enabled, the New Todo form's "also create chain task",
    and three in the Admin panel) was replaced with a real `<button
    role="switch" aria-checked>` toggle-switch component (`.toggle-
    switch` in components.css, `wireToggle`/`isToggleOn` in
    `util.js`, now shared cross-file rather than duplicated) — bigger
    tap target, clearer on/off state, same user request ("make
    checkboxes in the whole design look better... mobile optimized").
    Points/Times-per-day/Bonus-points gained a `±` stepper control
    alongside the still-directly-editable number input.
  - **A real overflow bug found and fixed during live verification,
    not assumed away**: the Task wizard's Points/Times-per-day row
    (a `.field-row` 2-column CSS grid) pushed the second column off
    the right edge of a phone-width viewport. Root cause: a `1fr`
    grid track's implicit minimum width is `auto` (≈ its item's own
    min-content size), and a bare `<input type="number">`'s
    browser-default intrinsic width is wide enough to force both
    tracks past the container — `min-width: 0` on the flex children
    inside `.stepper` doesn't help, because that override only
    affects THEIR OWN flex layout, not what the grid reports as the
    outer `.field` grid item's min-content. Fixed with `.field-row >
    .field { min-width: 0; }`. Caught by actually screenshotting a
    live, token-authenticated render of the real app (headless
    Chromium via CDP, serving the edited source through a throwaway
    SPA-fallback static server against the real backend containers)
    — not by reasoning about the CSS alone, which had missed it
    twice. Chromium/CDP navigation, which hung indefinitely and was
    abandoned earlier this session (see the eighth round above), is
    confirmed working again this round — that failure was environmental,
    not a lasting limitation.
  - Scope note: the checkbox-to-toggle-switch change covers the
    household frontend only, since that's what this round's feedback
    was about — `storage/frontend` still has its own plain checkboxes
    (its own independent, deliberately-not-shared `js/` directory —
    see "Frontend conventions" below), left alone rather than reached
    into unprompted.
- 1.2.0 also picked up a tenth round, three small mobile fixes plus
  the biggest change to the pinning feature since it shipped:
  - Stats' "Recent Activity" rows were truncating the completed-task
    text with a mid-word "…" on mobile — `.list-row-title` is
    correctly single-line-truncating everywhere else (a task/category
    name is short and fixed), but this row's text is a composed
    sentence ("{name} completed {label}") that can genuinely run long.
    New opt-in `.list-row-title-wrap` modifier (3-line clamp) applied
    just to this one row, rather than changing the shared default.
  - Android showed a white strip at the bottom of the screen in dark
    mode — root-caused to a missing `color-scheme` CSS declaration:
    without it, the browser's own UI (including the fill behind an
    edge-to-edge gesture-nav area) stays light regardless of the
    page's own `--color-bg`, invisible in light mode (white-on-white)
    which is why it only ever got reported under dark mode. Added
    `color-scheme: light`/`dark` to both themes in
    `household/frontend/css/tokens.css` *and*
    `storage/frontend/css/tokens.css` (kept in lockstep per that
    file's own header). **Flagged, not device-verified**: headless
    Chrome can't render real Android system-bar chrome, so this is a
    plausible, well-understood root cause fix, confirmed only at the
    page-content level (a live screenshot in both themes showed no
    white edges there) — a real Android screenshot would be needed to
    confirm the OS-level bar itself is actually fixed.
  - A board todo's "After: {parent}" badge (home.js) and the matching
    "Chained from: {parent}" badge on the Board itself (board.js) could
    overflow or clip unreadably for a long parent task name — `.badge`
    is `inline-flex`, where `text-overflow` doesn't reliably ellipsis,
    and nothing stopped a long one from just running past the row.
    **A first attempt at this fix made `.badge` truncate-with-ellipsis
    globally — wrong, caught in review before shipping**: that would
    have re-broken the Event Group preview's own "Chained from: X"
    badges, which an EARLIER round deliberately made wrap onto their
    own line (see the eighth round above) specifically to fix this
    same class of bug there. Landed instead as an opt-in
    `.badge-wrap` modifier (normal white-space, `--radius-md` instead
    of a full pill, `max-width: 100%`), applied only to the two
    specific badges that needed it. Live-verified at 390px in both
    themes with a long synthetic parent name.
  - **The big one**: "always assign to" (`Task.pinned_user_id`) is now
    a GROUP — `Task.pinned_users`, any number of people, not just one
    — on explicit user request ("select multiple users that can
    belong to the always assign group instead of just one"). When more
    than one member of the group is currently eligible, the balancer
    picks whichever of THEM is least loaded right now (same `min(load,
    uid)` tie-break the household-wide fairness pick already uses,
    just scoped to the smaller group) rather than the old
    unconditional single-owner handoff — a single-member group
    reproduces the exact old behavior. Covers every place the old
    single pin did: `balancing.balance()`'s bypass (now with within-
    group ramp-up stickiness too, which was moot with one possible
    owner and now genuinely matters), `balancing.correct_pins()`
    (moves a mis-held assignment to whichever eligible group member is
    fairest, sequencing several corrections in one run against its own
    running load tally so they don't all pile onto the same person),
    the unclaimed-todo/event-group-root pin lookups, and
    `rebalance()`'s pinned-exclusion gate. New `task_pinned_users`
    many-to-many table (migration `28fbce9cd889`, hand-written data
    copy — autogenerate only sees the shape change — plus a
    documented-lossy downgrade), replacing the old nullable FK column;
    `CASCADE` on both sides now, where the column used `SET NULL` on
    the user side, since a membership row has no "keep the row, blank
    the value" equivalent. Frontend: the single `<select>` is now a
    chip list (remove ×) plus a "Choose people…" button opening a new
    `openUserMultiPickerModal` — reuses home.js's own
    `.list-row-select`/`.list-row.selected` multi-select pattern
    rather than inventing a new one. The task-row/task-list badge
    ("Always: {name}") now reads "Always: A, B +N more" for a group,
    capped at showing 2 names. The Board's New Todo "Request from"
    prefill (a convenience only) now only prefills for a single-
    member group — a plain `<select>` can't represent "whichever of
    these is fairest," so a 2+-person group is left on "Anyone" rather
    than guessing.
  - **Two real lazy-load bugs found only by live-testing the
    balancer, not by reading the diff**: `run_balancing`'s own
    `current_assignments` query, and its separate sweep-candidates
    `tasks_result` query, both eager-load `.task` but never chained
    `.selectinload(Task.pinned_users)` — fine for the old scalar FK
    column (an ordinary loaded attribute), but the new relationship
    needs its own eager-load or accessing `task.pinned_users` throws
    `MissingGreenlet` under async SQLAlchemy. Both fixed; only caught
    because an isolated `household_sim` end-to-end run (seed a
    two-person-pinned weekly task with a real load difference between
    the two, call `crud.run_balancing`, assert it landed on the less-
    loaded one) actually exercised the code path a pure/mocked test
    wouldn't have. **Live-verified beyond that**: the full migration
    cycle (upgrade from the pre-migration head, confirm the data copy,
    downgrade, re-upgrade, `alembic check` reporting no drift) per
    MIGRATIONS.md's own guidance; `crud.create_task`/`update_task`
    create/clear/update a pinned group correctly, including rejecting
    an unknown id; and the full multi-select picker flow end-to-end in
    a live, token-authenticated render of the real app (headless
    Chromium via CDP against a locally-run household-backend pointed
    at the sim database) — open the picker, select two people, confirm,
    save, close and reopen the task to confirm persistence, and see
    the resulting "Always: X, Y" badge on the task list row.
- 1.2.0 also picked up an eleventh round, following user-reported
  evidence that the tenth round's mobile fixes hadn't actually fixed
  two of the three things they targeted:
  - **The Android white bar at the bottom — found the REAL cause**,
    after the ninth/tenth rounds' `color-scheme` and `<html>`-
    background guesses turned out insufficient: user report ("white
    bar... only in the installed app version, not in Chrome browser")
    proved it had nothing to do with page content or CSS at all — if
    it had, it would show identically in a browser tab, which renders
    the exact same HTML/CSS. Researched rather than guessed a third
    time ([Chromium issue
    559396686](https://issues.chromium.org/issues/559396686) and
    several real-world PWA fixes): Chromium on Android derives an
    INSTALLED PWA's system status/navigation bar colors from the Web
    App Manifest, baked in at WebAPK mint time — it does NOT read a
    live page's `<meta name="theme-color">` for that, no matter how
    correctly that tag is kept in sync by JS (which it already was).
    `manifest.json`'s `theme_color: "#ffffff"` was therefore always
    going to paint that bar white regardless of in-app theme — fixed
    by removing `theme_color` from both `household/frontend/manifest.
    json` and `storage/frontend/manifest.json` entirely, which (per
    the same research) makes the installed app's system bars follow
    the PHONE's own OS-level light/dark setting instead of a stuck
    value. Explicitly flagged to the user: this ties the system bar to
    OS dark mode, not this app's own in-page toggle (which the Web App
    Manifest has no way to observe) — a real, inherent platform gap
    between "installed PWA" and "normal page," not something further
    app code can close. Also explains why the user's own "cleared
    cache and reinstalled" test didn't help: the manifest itself had
    never actually changed before this round, so reinstalling just
    re-baked the same white value.
  - **"Spacing under the bottom-nav not respecting the theme" — same
    root cause, re-described.** Taken together with the white-bar
    report rather than as a separate bug.
  - **The "After:"/"Chained from:" badges — the wrap-based fix from
    the tenth round was itself the bug**, per direct user feedback
    ("still shows a badly formatted line break"). Replaced with
    single-line ellipsis truncation instead, matching every other
    badge's look. `text-overflow` doesn't apply to `.badge`'s own box
    (`inline-flex`), only to a block-level element's OWN overflow, so
    the ellipsis needed an inner `<span>` (`.badge-truncate`'s outer
    `max-width: 100%` constrains the row-relative width that inner
    span then truncates against). Applied to home.js's "After:" badge,
    board.js's "Chained from:" badge, and (for consistency, not
    separately reported) the task-list "Always: A, B" pin badge from
    the tenth round. Live-verified at 390px.
  - **Stats' Recent Activity — now literally the exact layout the user
    specified**, not just "doesn't truncate mid-word": split into "
    {name} completed" as a small caption line and the task/todo title
    as its own, separately-truncating `.list-row-title` line below it
    — the old composed single sentence plus a 3-line clamp (tenth
    round) is gone, along with its now-dead `.list-row-title-wrap` CSS
    and the `stats.completed_label` key it used. Live-verified
    pixel-for-pixel against the user's own example format.
  - **A real, separate bug, unrelated to anything reported before this
    message: refreshing on Settings demoted an admin to viewer until
    navigating away and back.** Root cause: `main.js`'s `boot()`
    deliberately never awaits `warmGroupRoleMap()` (so an unreachable
    auth service can't delay first paint — correct for every OTHER
    page), but `settings.js`'s `renderSettings()` computes its
    admin-only section exactly once, synchronously, from
    `getCurrentUserInfo()` — which, for an Authentik-sourced token,
    depends on that same warm-up having already resolved the real
    (possibly admin-customized) group names. A hard refresh landing
    directly ON Settings can render before that fetch settles, using
    the still-default group names — if this household's configured
    admin group name doesn't match the hardcoded default, a real admin
    computes as "viewer," and nothing re-triggers the check later
    (navigating away and back works again because THAT render happens
    after the warm-up has long since resolved). The exact bug CLAUDE.md
    already documents a production incident for, just a second,
    narrower trigger the original fix didn't close. New
    `auth.js`-exported `groupRoleMapReady()` lets a specifically
    role-heavy page await the SAME in-flight warm-up `boot()` kicked
    off, rather than firing a redundant fetch — `settings.js` now
    awaits it before computing its one-shot render. Router's own
    `adminOnly` guard (gating `/admin` itself) had the identical race,
    arguably worse: a `replace: true` redirect straight back to
    `/settings`, erasing `/admin` from history, not just a
    wrong-looking render — fixed the same way, scoped to only the
    `adminOnly` check so every OTHER route still renders with no added
    delay. `storage/frontend` has the same `warmGroupRoleMap` pattern
    in its own independent `auth.js`, but never uses role for anything
    beyond a display label there (no admin/user distinction at all —
    see "Storage has no admin/user distinction" below), so the same
    race there is a harmless momentary mislabel, not a functional
    lockout — left alone rather than fixed unprompted. Regression-
    tested live (a local-auth admin token hitting `/settings` and
    `/admin` directly, simulating a hard refresh on each) rather than
    the actual Authentik-token race itself, which would need a mocked
    JWKS/RS256 setup this round didn't build — disclosed as such.
- 1.2.0 also picked up a twelfth round, closing out the Android white-bar
  saga and four more user-reported items:
  - **The white bar — actually resolved this time, and the eleventh
    round's own fix was incomplete, not wrong.** `index.html` and
    `manifest.json` had no explicit `Cache-Control` header at all
    (unlike every other static asset here), falling through to nginx's
    bare defaults — verified for real by building the actual
    `household/frontend`/`storage/frontend` Docker images and
    `curl -I`-ing both the old and new config, not just reasoned about.
    An installed Android WebAPK's shell caches its entry HTML/manifest
    far more aggressively than a normal browser tab under exactly that
    gap, which is consistent with every manifest-color fix from the
    ninth/tenth/eleventh rounds landing on the server but never
    reaching the phone no matter how many times it was rebuilt or
    reinstalled. Fixed with explicit `no-cache` on `location =
    /index.html` and `location = /manifest.json` in both nginx.conf
    files. **A follow-up CSS change made things briefly worse**: a
    `--safe-bottom: max(env(safe-area-inset-bottom, 0px), 24px)` floor
    (added when the real cause still looked like insufficient padding)
    started actually reaching the phone once the cache fix shipped,
    which is how its own flaw became visible — "now the bottom nav bar
    has too much spacing," with the white gap still there underneath
    it. That combination (padding added, gap unchanged) is itself the
    proof the strip was never a padding shortfall: `env()` reporting
    ~0 on this device means the floor was adding dead space above a
    region the page was never laid out under in the first place.
    Reverted. The user then rebuilt, reinstalled, and confirmed dark
    mode fixed — the WebAPK shell had finally re-minted from the
    now-correct (`#0a0a0a`) manifest values once Chrome could actually
    see the updated manifest.json instead of a cached one.
  - **Remaining, accepted platform limitation, found from the user's
    very next report**: switching the in-app theme to light brings the
    seam back. Proven (not just suspected) to be baked-at-mint-time
    manifest color, not live CSS: `html`/`body`'s background already
    tracks the in-page theme (a ninth-round fix), so if that were the
    real paint source, light theme would be invisible-matching too —
    it isn't, which only makes sense if Android is painting that strip
    from the single static manifest color regardless of which theme is
    selected at runtime. There is no supported way to make an
    installed WebAPK's system bar track a runtime theme switch on
    Android; `manifest.json` stays on the dark value since dark was
    the reported problem, and a light-theme seam is now a known,
    documented gap rather than something still being chased.
  - **Board layout breaking on iOS with 3+ action buttons on one todo
    row** (user-supplied screenshots). `.list-row-actions` was
    `flex-shrink: 0` — fine for the usual 2-3 buttons, but a row that's
    simultaneously an admin's own held todo AND has a pending takeover
    request on it can carry four at once (the takeover "Asked {name}"
    chip + cancel, reassign, cancel-todo, complete), whose combined
    width could exceed the row's total even after the title had
    already ellipsized to nothing. Changed to `flex-shrink: 1;
    min-width: 0; flex-wrap: wrap; justify-content: flex-end` — extra
    buttons now wrap onto a right-aligned second line instead of
    overflowing.
  - **Notification bell going stale/disappearing on Android**, two
    separate causes found from one report: (1) mobile Chrome throttles
    or suspends a backgrounded tab's `setInterval`, so a notification
    that arrived while the phone was locked could leave the badge
    stale well past its 30s poll interval after returning — fixed with
    a `visibilitychange` listener that force-refreshes on return to
    foreground. (2) The bell's own visibility (not just its badge) is
    gated on `canWrite()`, which for an Authentik token depends on
    `groupRoleConfig` — the exact same unawaited-`warmGroupRoleMap()`
    race the eleventh round already fixed for Settings/`/admin`, just
    not yet applied here: `initNotificationInbox()`'s first
    `refreshNotificationBadge()` call ran before the warm-up resolved,
    so an admin whose household customized its admin-group name past
    the still-default config read as non-admin and lost the bell
    entirely until the next poll — "appears after a while, gone again
    after a refresh," reported by an actual admin. Fixed the same way:
    the first call now awaits `groupRoleMapReady()`.
  - **On-break users sorted to the bottom of the "always assign to"
    picker** (user request, explicitly cosmetic only — "quicker adding
    of active users," confirmed they must stay selectable). Stable
    sort in `openUserMultiPickerModal`, plus a small "On break" tag;
    `pinnableUsers()` itself is unchanged (still only excludes
    viewers), so an on-break member stays fully pinnable, matching the
    existing "a pin is a standing agreement that should survive a
    break" reasoning.
  - **Chain-child tasks couldn't have an "always assign to" group at
    all** — a real gap, not a UI oversight: `_assign_chain_todo_now`
    (the function that immediately assigns a freshly-spawned
    `different_user` chain child) never read the child task's own
    `pinned_users`, so the frontend hid the picker for a chain-child
    task on the theory that a pin there would have nothing to attach
    to. `balancing.balance()` already handled a pin combined with an
    exclusion correctly (`test_pinned_group_excluded_user_is_skipped_
    even_if_least_loaded` already covered this exact shape, written
    with chain todos explicitly in mind, just never wired up at the
    call site) — the fix is purely plumbing: `list_chain_links` now
    nested-eager-loads `child_task.pinned_users`, and
    `_spawn_one_chain_child` passes it into `_assign_chain_todo_now`,
    which forwards it to `balance()` alongside the existing
    `excluded_user_id`. Deliberately scoped to a `different_user` link
    only — a `same_user` link still bypasses the balancer entirely
    ("same person as the parent" is its own, separate standing
    agreement), so a pin on that child task remains an informational
    badge only, same as it already is for a `daily`/`manual` task's
    direct-from-Home completion. Frontend picker is no longer hidden
    for a chain-child task. See CLAUDE.md's "Always-assign (pinned)
    tasks" entry for the full mechanics. Verified via the existing
    `test_balancing.py` suite (unchanged, all 45 still passing — the
    pure-function layer was already correct) plus a read-through of
    every call site touched; not yet exercised against a live
    database this round.
- 1.1.0 adds **chained tasks**: completing one task can auto-spawn
  others onto the board as one-off todos, so a parent chore like "Set
  the table" can define child chores like "Clear the table" that only
  ever need to happen when the parent actually did, instead of being
  separately scheduled (and over-scheduled) by the balancer on their
  own cadence. See its own entry under "Household service — backend"
  for the full design (same-person-direct vs. different-person-via-
  balancer semantics, the one-level depth cap that originally made a
  chained loop structurally impossible — lifted in the eighth round
  above, replaced with an explicit ancestor-walk cycle check — the "one
  source of instances" exclusion
  from the sweep/direct-completion/Home's standalone list) and
  "Household service — frontend" for the Tasks-page chain-link editor,
  the "After: {parent}" todo label, and the Tasks-page calendar view.
- 1.1.0 also adds: on-break users are now excluded from every "assign
  this to someone" picker and are rejected server-side if assigned anyway
  (previously only the balancer itself respected break mode); an
  **admin-only reassign** for open board todos (`POST /todos/{id}
  /reassign`, no acceptance needed — distinct from a takeover request);
  and **takeover requests** — anyone holding a board todo or a
  recurring task assignment can ask a specific other eligible person to
  take it over, consent-based (push-notified, accept/decline/cancel).
  See "Household service — backend"/"— frontend" for the full design
  and the live-verification notes.
- 1.1.0 also picked up three rounds of user-reported follow-ups, still
  the same uncommitted release: viewers are now excluded from the
  balancer/chain-task auto-assigner (not just on-break users); the
  reassign vs. takeover-request icons/wording were confusing and the
  Board couldn't send a takeover request at all (both fixed); a real
  bug where picking a chain task and pressing the main Save button
  silently didn't chain it (fixed by making the pick itself the save,
  no separate step to forget); the chain-task picker is now
  mobile-friendly (search + category filter instead of a flooded native
  `<select>`); a notification inbox (bell icon next to Settings) where
  a takeover request can be accepted or declined directly, without
  navigating to Home; and completing a chain-child task directly now
  shows a confirm dialog naming which task(s) chain it, instead of a
  flat unexplained 409, with an explicit override to proceed anyway.
  See "Household service — backend"/"— frontend" for each one's own
  entry.
- 1.1.0 also picked up a fourth round: an admin reassign now notifies
  the new assignee (previously silent); chaining was capped at exactly
  one level, not just cycle-rejected (a task was a pure parent, a pure
  chain child, or neither — never both, closing a real gap a first
  attempt at this left open, caught via live testing — this cap was
  itself lifted in 1.2.0's eighth round above, on explicit later
  request); and the Tasks
  page gained a calendar view for a month-at-a-glance of weekly/monthly
  task schedules. Also fixed, found along the way: `.hidden = true` on
  a `.btn`-classed element (the notification bell, a disabled chain
  button) didn't actually hide it — a CSS specificity conflict with
  `.btn`'s own `display` rule — now using this codebase's existing
  `.hidden` class convention instead of the native attribute. See
  "Household service — backend"/"— frontend" for each one's own entry.
- 1.1.0 also picked up a fifth round: every notification-worthy event
  (admin reassign, a new chore request, a takeover request/response,
  the weekly nudge, a new report) now creates a durable in-app
  `Notification` row through one shared `crud._notify()`, not just a
  one-shot push that's invisible without a subscription — this is what
  was actually missing when an admin reassign "didn't show up in the
  notifications window." Found and fixed a second, more serious bug
  while verifying it: `pywebpush`'s call had no timeout, so one slow or
  unreachable push endpoint could hang the whole request indefinitely
  (reproduced live at 2+ minutes) — now capped at 10s. See "Household
  service — backend"/"— frontend" for the full entry.
- 1.0.1 made the Authentik group→role mapping admin-editable (see its
  own entry under "Auth service"), on top of 1.0.0's Authentik
  connection panel.
- 1.0.2 excludes viewers from the Household points leaderboard (see its
  own entry under "Household service — backend") — found while
  investigating the issue that led to 1.0.3, reported directly by the
  user once the actual bug was found.
- 1.0.3 fixes a real bug 1.0.1 introduced: both frontends' `js/auth.js`
  kept a hardcoded mirror of the group→role mapping, so a group renamed
  through the new 1.0.1 admin panel left that admin stuck on `viewer`
  *client-side* — including blocked from `/admin` by the router's own
  guard — even though the backend was already authorizing them
  correctly the whole time (confirmed live: the same bearer token got a
  200 from an admin-only route called directly, while the same page's
  own UI showed "viewer"). See its own entry under "Household service —
  frontend" / `shared/auth.py`'s entry for the full trace — diagnosed by
  decoding the actual production token in the browser console down to
  "the group is right there in `groups`, the config matches it exactly,
  so the bug can't be in the mapping at all."
- 1.0.4 is a deliberate **access-control policy change**, not a bug fix:
  Authentik tokens belonging to none of the three configured groups are
  now rejected outright (401) instead of defaulting to `viewer`. Asked
  for directly, in plain terms: "In a true single trust architecture
  nobody that isn't explicitly given access should receive access."
  Prompted by the SAME production investigation as 1.0.2/1.0.3 — the
  user's real Authentik instance serves several other homelab services
  (`svc-omada-admins`, `svc-proxmox-admins`, `svc-netbird-admins` all
  showed up in their decoded token alongside the household-system
  groups), so under the old fail-closed-to-viewer design, anyone with a
  valid account on that shared instance — not just actual household
  members — could log into this app and get read access, as long as
  Authentik itself didn't separately restrict who could reach this
  Application's login flow. See `shared/auth.py`'s entry for the
  implementation and live verification.
- Not yet version-bumped (committed as `20d28d1`, "Bugfixes and added
  auto refreshing and event group assign all to one person" — the
  user's own commit, not this session's). A fourth round of Board/Event
  Group follow-ups, done together in one session:
  - `board.js` list-row titles now wrap up to two lines before
    ellipsizing, instead of truncating hard on one line even when
    there was plenty of vertical room to spare (row height here is
    padding-driven, never fixed).
  - `.event-card`s (the Board's "group by event" view) are now
    individually collapsible via a chevron toggle — in-memory per
    viewer session, not persisted.
  - The Board's own todo feed now sorts newest-created-first
    client-side, instead of inheriting the shared `GET /todos`
    endpoint's due-date-first order — still right for Home's own
    "what's due soon" list, which reads through that same endpoint.
  - **Bug fix**: `board.js`'s `renderBoard()` computed
    `canWrite()`/`isAdmin()` synchronously before the group-role
    warm-up (`warmGroupRoleMap()`, deliberately unawaited at boot) had
    resolved — a hard refresh landing directly on `/board` could
    render a real Authentik admin/user as a viewer whenever a
    household had customized its Authentik group names, hiding every
    write action (claim/complete/cancel/reassign, both FABs) with
    nothing ever re-rendering the page afterward to correct it. Same
    gap already documented for Settings/the notification bell; fixed
    the same way — `renderBoard()` now awaits `groupRoleMapReady()`
    first.
  - Added `EventGroup.assigned_user_id` (migration `673a349db745` —
    **written this session but not yet applied to any database**, see
    "what's next" below) — see CLAUDE.md's Event Groups entry for the
    full design. An admin-only per-group setting that sends every root
    todo a trigger creates straight to one fixed person instead of
    through the fairness balancer, for a set of same-type chores (e.g.
    "Take out trash": trash/recycling/compost) that should always go
    to the same person together and don't fit the chain-task
    mechanism.
  - Board now quietly polls `GET /todos` every 30s and re-fetches/
    re-renders if a todo on screen was deleted (or moved out of the
    current status filter) or reassigned — see CLAUDE.md's "Board
    change-polling" entry for the design. Home's "Assigned to you"
    quick overview got the same treatment right after (`home.js`'s
    own `startChangePolling`/`pollForAssignedChanges`), so a task/todo
    reassigned away from you, or deleted, stops showing there too
    without navigating away and back.

- A fifth round, **uncommitted** (see the working agreement at the top
  of CLAUDE.md: committing is the user's own step): a `HouseholdUser`
  row's `display_name` now prefers Authentik's own `name` claim (a new
  `CurrentUser.display_name` field in `shared/auth.py`) over the bare
  username (`subject`) whenever the token actually carries one, both
  for a brand-new row AND, via `main._self`, kept **continuously
  synced** for an EXISTING one too — on every request where it differs
  from Authentik's current name, not just a one-time backfill (asked
  directly: there is currently **no UI anywhere** for a human to set a
  genuinely custom `display_name` — the one route that would, `PATCH
  /me`, is never called with one by the frontend — so there's nothing
  for continuous sync to clobber today, and a later Authentik rename
  now correctly comes through too). **If a manual-rename UI is ever
  added**, this needs a "was this customized by a human" flag first,
  or it would silently overwrite a self-chosen name on the next
  request — see CLAUDE.md's "Display name from Authentik" entry.
  Frontend: household's `settings.js` account card now shows this
  (upgraded from the JWT-only username placeholder once its own
  already-in-flight `GET /me` resolves — no new fetch); storage's
  `auth.js`/`settings.js` gained their own `displayName` (storage has
  no backend user row to read one from at all, so it's read straight
  off the token's `name` claim there instead). **Not independently
  verified in a browser** — only `node --check`/`py_compile` and the
  backend pytest suite were run; the whole backend side also assumes
  Authentik's access token actually carries a `name` claim once the
  `profile` scope is granted, which is very likely true (the token
  already carries `preferred_username`/`groups` from that same scope
  mapping) but wasn't confirmed against a real decoded token the way
  the 1.0.3 incident was.

`shared/src/shared/__init__.py`'s `__version__` is
the single source of truth, surfaced in every service's `GET /health`
and OpenAPI `info.version`, and in both frontends' Settings page footer
(`js/version.js`) — all five `pyproject.toml` files' `version` fields
are kept in sync with it by hand (no publish step reads them, so
there's nothing to automate the sync with).

What's actually built and working right now, as of this writing. For what
the system is meant to become, see `PROJECT_SPEC.md`.

Status legend: ✅ done & tested · 🟡 partial/known gaps · ⬜ not started

## Dev environment & repo

- ✅ Arch Linux dev machine, Git repo, monorepo layout.
- ✅ `uv` workspace with a shared `shared` package plus `auth`, `storage`,
  `household` packages (backend halves).
- ✅ Docker Compose setup: one Postgres container (one DB per service),
  `postgres`/`auth` always on, `storage`/`household` behind their own
  compose profiles.
- ✅ Dockerfiles for all three backends, using a shared `entrypoint.sh`
  (`alembic upgrade head` → `uvicorn`).
- 🟡 Linting: ruff (`>=0.7`, unpinned) 0.16+ enables bugbear/pyupgrade/
  isort by default, so `uv run ruff check .` reported 338 errors. The
  root `pyproject.toml` now marks FastAPI's `Depends`/`Query`/… and
  `shared.auth.require_role` immutable for B008 (173 false positives
  gone). ~165 auto-fixable style hits (UP007/UP035/I001) remain, plus
  RUF100/F401/PIE790 in a few `env.py` files and the already-applied,
  empty `7a61de3132a4_add_barcode_to_items` storage migration (leave
  that one alone — applied migrations aren't edited). `ruff format
  --check` would reformat 34 files. Not cleaned up yet.
- ✅ Removed `storage/backend/migrations/migrations/`, a stray nested
  copy of the migrations dir (from `ece3ebb`) that alembic never used
  (`alembic check` passed without it).

## Shared package (`shared`)

- ✅ `config.py` — `Settings` (database_url, Authentik issuer/JWKS/client
  id, local JWT secret/algorithm, auth_service_url, cors_origins,
  environment) + `cors_origin_list()` helper. The old `auth_mode` toggle
  has been removed — no longer needed now that both auth paths are
  always active.
- ✅ `db.py` — async SQLAlchemy engine/session, declarative `Base`.
- ✅ `auth.py` — dual-mode token verification. Dispatches per-request by
  inspecting the JWT's signing algorithm header (`alg`): HS256 →
  local-account verification, RS256 → Authentik verification via JWKS.
  Authentik groups map to `admin`/`user`/`viewer` via the admin-editable
  `admin_group`/`user_group`/`viewer_group` config (no more hardcoded
  `GROUP_ROLE_MAP` — see 1.0.1's and 1.0.4's own entries below for that
  history); a token matching none of the three is rejected outright
  (401), not downgraded to `viewer` (see 1.0.4's own entry — this used
  to fail closed to viewer, changed once a real multi-service Authentik
  instance made the gap concrete). `require_role` dependency factory
  for route-level permission checks.
- ✅ `migrations.py` — shared Alembic `env.py` logic used by all three
  services, with a guard that raises clearly if `DATABASE_URL` is unset.

## Auth service

- ✅ Local account login (`/token`), bootstrap endpoint, user creation.
- ✅ `python-multipart` + `bcrypt<4.1` pin fixed (passlib 1.7.4
  incompatibility with bcrypt ≥4.1 was breaking password hashing).
- ✅ Alembic migrations added (previously this service had **no**
  migrations and no `create_all` either — a fresh deploy would have had
  zero tables; fixed as part of the Alembic rollout).
- ⬜ No user-management UI/API beyond what's needed for local-account
  bootstrap/login (e.g. no self-service password reset, no admin user
  list). Not currently in scope unless requested.
- ✅ **Authentik admin panel** (PROJECT_SPEC.md "Admin tools" /
  `PROJECT_STATE.md`'s own former "what's next" item 6): an admin can
  now change the Authentik connection (issuer, JWKS URL, client ID,
  authorize/token/end-session URLs, scope) through Household's Admin
  page instead of hand-editing `.env` on the server **and** both
  frontends' `config.js` — the previous reality, called out as a real
  pain point in `storage/frontend/README.md`'s own setup steps.
  - New singleton-row table `authentik_settings` in the `auth` database
    (same pattern as household's `HouseholdSettings`). `GET
    /authentik-config` is deliberately **public** (no auth) — these
    seven values were already shipped to every browser via the old
    `config.js`, and are equally discoverable from Authentik's own
    `.well-known` document, so there's nothing to protect by hiding
    them — and returns the saved row, or the static `.env`-sourced
    defaults (now all seven fields, previously only
    issuer/jwks_url/client_id — see `shared/config.py`) if nothing's
    been saved yet, so a fresh deploy with no admin-panel use still
    works exactly as before.
  - `shared/auth.py` gained `_AuthentikConfigCache` (60s TTL, polls
    `{auth_service_url}/authentik-config` — the previously-unused
    `AUTH_SERVICE_URL` setting finally has a real purpose) so every
    service's own independent JWKS-based token verification picks up a
    saved change within about a minute, with **no restart** — falling
    back to the last-known-good config, then to the static env
    defaults, if the auth service is ever unreachable, so a transient
    blip there can't take down Authentik verification everywhere else.
    `_JWKSCache` is now **keyed by jwks_url** rather than a single
    global slot, specifically so a changed JWKS URL takes effect
    immediately instead of still trusting keys fetched from the OLD
    url for up to its own 300s TTL. Also fixed, found while touching
    this code: the JWKS fetch had no error handling at all before —
    an unreachable Authentik would have 500'd; now a clean 503.
  - **The actual security design — this was the load-bearing part, not
    a UI nice-to-have.** `PUT /authentik-config` requires BOTH
    `require_role("admin")` (a currently-valid admin bearer token, same
    as every other admin route) AND a **separate re-authentication
    check**: the request body carries a local admin's username and
    password, verified with the same `verify_password` the `/token`
    login route uses. This is deliberate and was the user's own
    explicit requirement for this feature (PROJECT_STATE.md's
    pre-session backlog literally said "requires reauth before setting
    access"), not a precaution added for its own sake: whoever can
    repoint `issuer`/`jwks_url` at a JWKS they control can mint tokens
    every service in the system would accept as an admin — access that
    would outlive the bearer token used to call this endpoint and
    survive a password change on whatever account that token belonged
    to. A currently-valid admin session (Authentik OR local) is
    therefore NOT sufficient on its own to change this; the caller must
    separately know a local admin's actual password, which also means
    the panel keeps working even when Authentik itself is what's
    broken — exactly when it's needed. `POST /authentik-config/reset`
    (deletes the override row, reverting to the `.env` defaults) has
    the identical reauth requirement, same risk class in the other
    direction.
  - **Save-time validation** (`_validate_issuer`): before writing
    anything, fetches `<issuer>/.well-known/openid-configuration` and
    checks its own `issuer` field matches, then fetches `jwks_uri` and
    checks it actually returns signing keys — rejects (400) otherwise.
    Catches a typo'd URL before it locks every admin out of Authentik
    login, rather than discovering it on the next real login attempt.
    Explicit 5s timeouts throughout (this session's own `uv run`
    hang-on-unreachable-network incident, elsewhere in this file, is
    exactly the failure mode explicit timeouts prevent).
  - **Frontend**: both frontends' `config.js` no longer hardcode
    `AUTHENTIK_CLIENT_ID`/`AUTHORIZE_URL`/`TOKEN_URL`/`END_SESSION_URL`/
    `SCOPE` (only the client-computed `AUTHENTIK_REDIRECT_URI` remains,
    since that one genuinely can't come from the backend — it has to be
    wherever the page itself is being served from). `js/auth.js` (kept
    byte-identical between both frontends, the established convention)
    fetches `GET {AUTH_BASE}/authentik-config` instead, cached
    in-module per page load, and used by `loginWithAuthentik`/
    `handleAuthentikCallback`/`tryRefreshAuthentikToken`. Two traps
    caught before shipping: (1) `boot()`'s `handleAuthentikCallback()`
    must stay network-free on an ordinary page load — the config fetch
    only happens *after* the existing `if (!code && !error) return
    false` early-out, so the common case (no `?code=`) never waits on
    it, same reasoning as this session's earlier Authentik-timeout fix.
    (2) `logout()`'s Authentik end-session redirect needs
    `end_session_url` but must not need a fetch (it has to work
    instantly, including when the auth service is down) — fixed by
    stashing `end_session_url` in `localStorage` at login time
    (alongside the existing `id_token`), so logout only ever reads a
    value it already has.
  - **A real, pre-existing bug this surfaced**: storage frontend's
    `config.js` had `AUTHENTIK_CLIENT_ID: ""` — empty — meaning
    Authentik login through the storage frontend specifically was
    already broken before this change (household's copy had the
    correct value). Centralizing on the backend's `.env`-sourced value
    fixes this as a side effect for both frontends at once; also fixed
    the backend-side version of the same drift — `.env`'s
    `AUTHENTIK_AUTHORIZE_URL`/`TOKEN_URL`/`END_SESSION_URL` were still
    the unfilled `authentik.example.com` placeholders from
    `.env.example` (dead until this change, since nothing backend-side
    ever read them before), while the real working values only ever
    lived in `config.js` — corrected `.env` to the real
    `pressnet.duckdns.org` values before switching anything over to
    read from it, specifically so this change wouldn't break the live
    deployment's actual login flow.
  - **Admin UI**: a new "Authentik connection" section on Household's
    `/admin` page — seven plain text fields, a local-admin
    username/password sub-form for the reauth check, Save and "Reset to
    .env defaults" buttons (the latter behind a confirm dialog, since
    it signs out every Authentik session). A 403 from this specific
    save (wrong reauth password) needed its own handling — `api.js`
    normally turns ANY 403 into a generic "you don't have permission"
    toast, which would be actively misleading here (the caller already
    has the admin role; the reauth password is what's wrong) — `api.js`
    gained an optional `{silent: true}` 3rd argument to `put`/`post` so
    this one save can show the real backend-provided detail message
    instead.
  - **Verified end-to-end against the live stack, not just by code
    review**: generated a throwaway RSA keypair, served a real
    `jwks.json` + `.well-known/openid-configuration` from an ephemeral
    container on the `hs-internal` network (reusing the already-built
    `auth` image's `python -m http.server`, no image pulled), and
    saved that fake issuer through the actual `PUT /authentik-config`
    route with correct reauth (a temporary local admin created via
    `POST /users` for this purpose, deleted afterward via direct SQL —
    no `DELETE /users` route exists, same precedent as other
    SQL-cleanup fixtures this session). Minted an RS256 token signed by
    the fake key with `groups: ["household-system-admins"]`: **both**
    `storage-backend` and `household-backend` — neither of which was
    restarted — accepted it as a real admin within seconds, proving the
    cross-service propagation genuinely works without a restart. Reset
    to defaults via the real reset route; after the config cache's 60s
    TTL elapsed, the same fake token was rejected by both services
    again (503 specifically, because this sandbox has no real route to
    the actual `authentik.pressnet.duckdns.org` to re-fetch its real
    JWKS — confirmed that domain is genuinely unreachable from here —
    but the fake-issued admin access was conclusively revoked either
    way, which is what the test was actually checking). Also confirmed
    the reauth gate itself: a `PUT` with a valid admin bearer token but
    a wrong reauth password 403s with "Re-authentication failed" and
    saves nothing; a `PUT` with no bearer token at all 401s before
    reauth is even checked. **Could not test against the real
    Authentik instance** — it isn't reachable from this environment —
    so the actual production login flow (real Authentik, real browser
    OIDC redirect) is unverified; only the dynamic-config-propagation
    and reauth-gating mechanics were proven, against a fake IdP
    standing in for a real one.
  - New Alembic migration for the `authentik_settings` table, reviewed
    (plain `CREATE TABLE`, no backfill needed since it's a brand-new
    always-fully-specified singleton row), `alembic check` and a
    fresh-DB upgrade both verified clean.
- ✅ **Pre-deployment security pass** (full XSS/SQL-injection/route-auth/
  file-upload/JWT-verification audit across every service, requested
  explicitly before the first real deploy). Came back clean except for
  two real findings, both addressed:
  - `shared/config.py`'s `Settings` gained a `model_validator` that
    refuses to start (raises on `Settings()` construction) when
    `ENVIRONMENT=prod` and `LOCAL_JWT_SECRET` is either of its two
    known-insecure placeholder values (this class's own default
    `"dev-only-change-me"`, or `.env.example`'s
    `"changeme-generate-a-real-secret"`) or under 16 characters —
    without this, a deploy that forgot to set a real secret would
    silently run with a value anyone who's seen this repo already
    knows, letting them forge a local-account JWT for any
    subject/role, admin included. Gated on `ENVIRONMENT=prod`
    specifically (not always-on) so local dev doesn't need a
    throwaway secret generated just to run the app — `environment`
    already exists for exactly this kind of "relax a check for local
    dev" distinction (see `shared/db.py`'s SQL-echo toggle). Verified
    all three cases live: placeholder+prod raises with a clear message,
    a real secret+prod starts clean, placeholder+dev still works.
  - **`POST /token` had no rate limiting at all** — new
    `auth_service/rate_limit.py`, a small in-memory lockout (5 failed
    attempts / 15 minutes, 429 + `Retry-After` past that) keyed on the
    *username being attempted*, not client IP. IP-keying was considered
    and rejected: requests reach this service through two reverse-proxy
    hops (external Caddy, then this container's own nginx), and
    getting the real client IP right through both isn't guaranteed to
    be configured correctly in every deployment; keying on the account
    actually being targeted matches the real threat (repeated password
    guessing against one account) regardless of proxy setup. Checked
    *before* touching the DB/password, so a locked-out account can't
    keep being guessed against; only failed attempts count (a
    legitimate user logging in repeatedly is never penalized,
    `record_success` clears the counter); a nonexistent username is
    rate-limited identically to a real one, so there's no
    username-enumeration oracle via differing lockout behavior. Bounded
    to `MAX_TRACKED_USERNAMES = 10_000` distinct usernames (oldest
    evicted past that) so spraying many fake usernames at the endpoint
    can't exhaust memory — this project's actual scale (a handful of
    real accounts) never comes close. A single uvicorn worker per
    service (see `shared/entrypoint.sh`) means this in-memory state is
    authoritative for the whole process; no shared store like Redis
    needed at this scale. Verified live: 5 failed attempts against a
    bogus username pass through as 401, the 6th 429s with a correct
    `Retry-After`, and a *different* username is unaffected by another
    username's lockout.
  - **Noted, intentionally not changed**: `.env`'s current
    `LOCAL_JWT_SECRET`/`BOOTSTRAP_ADMIN_PASSWORD` share the same value
    — flagged, but the user confirmed this `.env` is dev/test-only and
    the real deployment will be a fresh machine with its own generated
    secrets, so no rotation was needed here.
  - **Accepted, lower-priority residual risk, left as-is**: the
    Authentik panel's `_validate_issuer` fetches whatever `.well-known`
    URL an admin submits — a mild SSRF primitive, but only reachable by
    an already-authenticated, already-reauth'd admin who has much
    stronger primitives available through that same endpoint anyway,
    so it doesn't meaningfully raise their actual privilege.
  - Everything else checked came back clean: no raw SQL anywhere in any
    service (confirmed via `grep` for string-built queries — ORM-only
    throughout); every route across all three backends has an explicit
    `CurrentUser` auth dependency except the intentionally-public ones
    (health checks, `/token`, `/bootstrap-admin`, the public
    `/authentik-config` GET — verified programmatically, not by eye);
    `shared/auth.py`'s HS256/RS256 dispatch is safe against
    algorithm-confusion attacks (the token's own claimed `alg` only
    selects which verifier function runs, never which key it trusts —
    each branch pins its own fixed algorithm/key pair); both image/
    photo upload routes (`storage`'s item images, `household`'s
    avatars) validate content-type against an allowlist that excludes
    `image/svg+xml` (the classic image-upload stored-XSS vector) and,
    more importantly, generate the stored filename server-side from
    that validated type plus a random UUID — never from the uploaded
    file's own name — which also makes path traversal structurally
    impossible on every file-serving route checked (item images,
    avatars, PDF reports); and a full sweep of every `innerHTML`
    assignment across both frontends for unescaped user data turned up
    nothing — `toast.js` uses `.textContent` (immune by construction),
    `confirmDialog.js`/`openModalShell` escape their whole message/
    title internally so every caller is safe by default even when the
    caller itself doesn't escape, and every other list-rendering
    template (items, tasks, categories, todos, rooms, reports) escapes
    each interpolated field individually at its actual render site.
- ✅ **Authentik group → role mapping is now admin-editable**, extending
  the Authentik connection panel rather than adding a new one — asked
  for directly after walking through the previous answer (edit
  `shared/src/shared/auth.py`'s `GROUP_ROLE_MAP` + both frontends'
  `ROLE_FROM_GROUPS`, rebuild every backend and the storage frontend,
  redeploy) and finding that friction worth removing the same way the
  issuer/JWKS/client-id fields already were.
  - `authentik_settings` gained three columns, `admin_group`/
    `user_group`/`viewer_group` (new migration, `server_default`
    matching the previous hardcoded names, `alembic check` and a
    fresh-DB upgrade both verified clean). `shared/config.py` gained
    matching `authentik_admin_group`/`_user_group`/`_viewer_group` env
    fallbacks (same default values). `GET`/`PUT`/`POST
    /authentik-config/reset` all extended to carry the three fields —
    same reauth requirement as the rest of that endpoint, same risk
    class (whoever controls the group mapping controls who's an admin,
    same as whoever controls the JWKS source).
  - **`shared/auth.py`'s `GROUP_ROLE_MAP` module-level dict is gone.**
    `_role_from_groups(groups, config)` now takes the live config
    (already fetched once per call by its only caller,
    `_verify_authentik_token`) and checks the three group names in a
    fixed admin > user > viewer precedence — simpler and more
    predictable than the old dict-based version, which effectively
    kept the token's own group *array order* as the ad-hoc tiebreak
    whenever someone belonged to more than one recognised group (an
    accident of the old implementation, not a designed behavior worth
    preserving). Relies on the three names being distinct, which...
  - **...`PUT /authentik-config` now enforces**: rejects (400) a blank
    group name, or reusing one name across two roles. Caught during
    design, before writing any save logic: reusing a name doesn't mean
    "grant both roles" the way it might sound — the fixed precedence
    check means only the first-checked role (admin) would ever
    actually be reachable through that name, silently stranding the
    other role's access. Simpler to reject outright than to document
    an edge case nobody actually wants.
  - **Verified end-to-end against the live stack**, same fake-IdP
    methodology as the original panel (fresh throwaway RSA keypair +
    ephemeral `python -m http.server` container on `hs-internal`, no
    image pulled): saved a config with `admin_group` renamed to
    `custom-renamed-admins` through the real `PUT` route with correct
    reauth; a token minted with `groups: ["custom-renamed-admins"]`
    was accepted as admin by `household-backend` (`GET /reports`, a
    real admin-only route, 200) within seconds, no restart; the exact
    same claim but with the **old** default group name
    (`household-system-admins`) was correctly rejected (403, fell back
    to `viewer`) — proving the rename actually took effect rather than
    just adding to the old mapping. Also confirmed the duplicate-name
    rejection live (`admin_group == viewer_group` → 400) and reset back
    to `.env` defaults afterward. Temporary local admin (for reauth)
    and the fake IdP container both cleaned up afterward, same
    precedent as the original panel's test.
  - **Originally shipped as deliberately out of scope — turned out to
    be wrong, fixed in 1.0.3.** The reasoning at the time: both
    frontends' `ROLE_FROM_GROUPS` (`js/auth.js`) staying a hardcoded
    mirror seemed like a UI-display-only tradeoff, not a real risk,
    since the backend independently enforces the real rule. What that
    missed: `getCurrentUserInfo()` isn't just a display label — the
    router's `/admin` route guard calls it too, so a stale mirror
    doesn't just show the wrong badge, it actively blocks a real admin
    from ever reaching the Admin panel client-side, even though the
    backend would authorize every request they could still make
    directly. This bit a real production deployment the very first
    time a group got renamed through the panel. See 1.0.3's entry
    under "Household service — frontend" for the actual fix
    (`warmGroupRoleMap()`, same dynamic config the backend uses,
    fire-and-forgotten at boot so an unreachable auth service still
    can't delay the first render).
- ✅ **1.0.4: Authentik access is now an explicit allow-list, not
  fail-closed-to-viewer.** `_role_from_groups` returns `Role | None`
  instead of always returning a `Role` — `None` means the token's
  `groups` claim matched none of the three configured group names, and
  `_verify_authentik_token` now raises `401` ("Not a member of any
  group recognized by this application") in that case, rather than
  constructing a `CurrentUser` with `role="viewer"`. A validly-signed
  token from the right issuer/audience is no longer, by itself, enough
  to get in — it also has to actually belong to this application's
  user base. Local-account tokens are untouched (they never involved
  group matching — an admin creates them with an explicit role already
  assigned via `POST /users`, which was always an allow-list of one).
  - **The actual motivating scenario, concretely**: the same real
    production token from 1.0.3's investigation carried groups like
    `svc-omada-admins`/`svc-proxmox-admins`/`svc-netbird-admins` —
    other homelab services on the same shared Authentik instance. Under
    the old design, an account in only those groups (no household-system
    group at all) would still have been let into this app as a viewer.
    Whether that's actually exploitable end-to-end also depends on
    whether Authentik's own Application-level access policy restricts
    who can reach this app's login flow at all — orthogonal to this
    app's own code, and the user's own Authentik configuration, not
    verified from here — but this app no longer silently waves through
    an unrelated account on the backend's own say-so either way, which
    is the only part of that question this codebase can actually
    control.
  - **Verified live** with the same fake-IdP methodology as every other
    Authentik-adjacent change this project: minted two tokens against a
    throwaway signed IdP — one with a recognized group
    (`svc-household-system-admins`, confirmed still works, 200 from an
    admin-only route, no regression) and one with *only* unrelated
    groups (`svc-omada-admins`, `svc-proxmox-admins`, `mgmt-users` —
    deliberately mirroring the real token's actual other-service
    groups) — confirmed the second one now gets a clean `401` with the
    new detail message, checked independently against **both**
    `household-backend` and `storage-backend` (each verifies Authentik
    tokens on its own, so both needed checking separately). Temporary
    local admin and fake IdP container cleaned up afterward, config
    reset to `.env` defaults.
  - **Frontend left as-is, deliberately, disclosed rather than silently
    decided**: an Authentik user who's now rejected still completes the
    OIDC exchange from the browser's point of view (Authentik itself
    issues them a token; this app's role check only happens once that
    token hits the backend), so the frontend stores a session and
    attempts to render before its first API call 401s — at which point
    the *existing* `api.js` 401 handler (already built for session
    expiry) clears the token and bounces them to `/login`. Functionally
    correct and secure — the rejection is real and already verified
    above — but the user-visible moment is a brief flash of the app
    before being kicked back out, not an immediate "you don't have
    access to this application" message at the point of login. Fixable
    (decode the token client-side right after the exchange, before
    ever calling `setSession`) but intentionally not built without
    being asked, since it's pure UX polish on top of an already-enforced
    rule, not a security gap.

## Storage service — backend

- ✅ Item model: name, description, aliases (many, diffed on update
  rather than replace-all — fixes a prior unique-constraint violation
  bug), quantity (countable int or free-text uncountable note),
  location (room/shelf/shelf-level), one photo.
- ✅ Search (name/description/aliases), filter (room/level/shelf,
  quantity range), sort (name/quantity/recency), pagination — verified
  end-to-end against 46 real seeded items (20/20/6 across 3 pages, no
  duplicates/gaps, correct prev/next disabled states at both ends,
  negative-offset/over-200-limit query params correctly rejected as 422).
- ✅ Bulk delete and bulk edit (location and/or quantity across a
  selected batch).
- ✅ **Rooms are now a managed entity**, not free-typed: a new `Room`
  table (`rooms`) is the single source of truth; `Location.room_id` is a
  hard FK to it (migration backfills `rooms` from every distinct
  pre-existing `locations.room` value, then converts the column to the
  FK — verified all 3 of the pre-existing test rooms preserved). `level`
  is now documented/treated as a shelf level, not a building floor.
  `GET/POST /rooms`, `DELETE /rooms/{id}` (blocked with 409 while any
  *item* — not just a leftover unused Location row — still sits in that
  room; deleting an unused room also sweeps its now-orphaned Location
  rows, since they'd otherwise block the delete on a dangling FK).
  Creating/editing an item with an unknown room name now 400s instead of
  silently creating it.
- ✅ `/locations` endpoint for level/shelf filter dropdowns (still
  derived from locations actually in use); room dropdowns (filter panel
  + item form) now come from `/rooms` instead.
- ✅ Authenticated image upload/serving.
- ✅ CORS via `cors_origin_list()`.
- ✅ Alembic migrations, baseline revision written as idempotent
  "create if not exists" so a pre-Alembic (`create_all`-created)
  database adopts cleanly without data loss.
- ✅ Role-gated writes: viewers read-only; users/admins full access.
- 🐛 Fixed: `create_item`/`update_item`/the image-upload route only
  refreshed `item.location` after a write, not the nested
  `item.location.room` — reading `location.room.name` during response
  serialization (now needed since the Room migration) then triggered an
  async-incompatible lazy load and crashed with `MissingGreenlet`.
  Consolidated into one `crud.reload_item()` used by all three call
  sites; a stray commit-then-crash from this (the commit succeeds before
  the serialization step did) left one orphaned test item behind, since
  cleaned up.

## Storage service — frontend

- ✅ Same router and sheet fixes as household (scroll reset and
  closing open sheets/lightboxes on route change; sticky sheet header;
  no page scroll behind a sheet). Overview's sort `<select>` no longer
  clips its label on a narrow phone: below 400px the Filter button
  shrinks to its content instead of taking half the row.
- ✅ Vanilla HTML/CSS/JS, no build step, clean path-based routing (see
  its own entry below for the switch away from hash-based routing).
- ✅ Black-and-white theme with semantic accent colors
  (success/warning/danger/info); theme system built on CSS custom
  properties with a small registry so more themes can be added later.
- ✅ Responsive/mobile-first layout.
- ✅ Overview page: paginated item grid, search, filter, sort, image
  "maximize" viewer, add-item flow with bulk-add ("save and add
  another"), multi-select mode for bulk edit/delete.
- 🐛 Fixed a real glitch testers hit: selecting an item in bulk-select
  mode called `refreshItems()` — a full re-fetch from the server plus a
  from-scratch rebuild of every card (skeleton flash, every thumbnail
  resetting to the placeholder icon and reloading) — on every single
  tap. Selecting a card now only toggles that one card's class/badge in
  place and re-renders the bulk bar; no fetch, no rebuild. Verified via
  a fetch-call counter in tests: 0 network calls on select/deselect.
  Also removed a duplicate, dead/conflicting second copy of the
  `.item-card`/`.bulk-bar`/`.select-badge` CSS block (the live JS never
  used `.select-badge`; the duplicate `.bulk-bar` silently overrode the
  floating-rounded positioning with a conflicting edge-to-edge one).
- 🐛 Same glitch also hit entering/exiting bulk-select mode itself (the
  checklist toggle button and "cancel selection") — both still called
  `refreshItems()`. Fixed by caching the last-fetched page's items and
  splitting `refreshItems()` (fetch + render) from a new `renderGrid()`
  (render only, from the cache); the toggle and cancel buttons now call
  `renderGrid()`, so switching selection mode makes no network call and
  shows no skeleton flash.
- ✅ Filter panel "Shelf level" is now a number input instead of a
  dropdown (native numeric keypad on mobile, consistent with the
  quantity min/max fields) instead of a `<select>` built from distinct
  known level values.
- ✅ Filter panel field order: room+quantity, then shelf+"shelf level"
  (previously room+level, then shelf+quantity) — level now visually
  groups with shelf, matching its "shelf level, not building floor"
  meaning. Add/edit item dialog: room is now a `<select>` sourced from
  the managed rooms list (see backend) instead of free text, and the
  shelf field now comes before the (renamed) "Shelf level" field.
- ✅ New Rooms page (`/rooms`, linked from Settings → Storage →
  "Manage rooms"): add a room, or delete one (blocked with a toast if
  it's still in use) — the only way rooms get created now; the item
  form's room dropdown won't let you free-type a new one.
- ✅ Settings page: theme selection, signed-in user info (subject, role,
  source), logout.
- ✅ Styled confirm-dialog modal (`confirmDialog.js`) replacing native
  `confirm()` popups everywhere (bulk delete, bulk edit, logout).
- ✅ Authenticated image loading via blob-URL pattern (`fetchImageUrl`/
  `invalidateImageUrl` in `api.js`), since `<img src>` can't carry an
  `Authorization` header.
- ✅ Authentik OIDC login integrated: Authorization Code + PKCE (S256,
  Web Crypto), "Log in with Authentik" as the primary action with a
  collapsible local-account form as fallback, silent refresh-token
  exchange on 401, Authentik end-session logout with `id_token_hint`.
- 🐛 Fixed a real hang: the code-exchange (`handleAuthentikCallback`) and
  silent-refresh (`tryRefreshAuthentikToken`) fetches to
  `AUTHENTIK_TOKEN_URL` had no timeout, so if Authentik was unreachable
  (down, DNS/network issue) the `await` just hung forever — in
  `handleAuthentikCallback`'s case, blocking `main.js`'s `boot()` before
  `startRouter()` ever runs, which looks like the whole app is stuck in
  an infinite loading loop with no recovery but a hard refresh. Both now
  go through a shared `fetchWithTimeout()` (`auth.js`, 8s, `AbortController`)
  so an unreachable Authentik is treated as an ordinary failed
  login/refresh instead — same file in both `storage/frontend` and
  `household/frontend` (kept byte-identical; see their own note above).
- ✅ `getCurrentUserInfo()` helper resolves role/subject/source for both
  local and Authentik tokens — fixes an earlier bug where
  `canWrite()`/Settings read `decodeToken().role`, which is `undefined`
  for Authentik tokens (would have silently hidden the write UI from
  legitimate Authentik admins).
- 🟡 No "remove photo" control on an existing item (upload/replace only).
- ✅ **Mobile-friendly picker dialog for Shelf** (same motivation/pattern
  as household's task picker — see its own entry under Household
  frontend): Shelf is free text accumulated from items' locations, not a
  managed list like Room, so it has no inherent size cap and can grow
  into a long, unsearchable `<select>` on mobile as a real inventory
  fills in. The filter panel's Shelf field is now a button that opens a
  popup (`openShelfPickerModal` in `overview.js`, built on the existing
  `openModalShell` helper already used by the item dialogs) with a
  search box and a scrollable list, "Any" pinned first; picking a row
  sets the filter and closes the popup. Still narrowed by Room first,
  same as before (picking a room resets Shelf and the picker only
  offers that room's shelves). Room itself stays a native `<select>` —
  it's deliberately a small, curated managed list (see the Rooms page
  below), not the problem this solves. Verified with a mocked jsdom
  pass: the old `<select>` is gone, the picker lists the right shelves
  for the current room filter (or all of them with no room picked),
  search narrows the list, picking a row updates the label and closes
  the popup, and changing Room re-narrows a subsequently-opened picker
  to the new room's shelves.
- 🐛 Fixed loading skeletons flashing on fast (typical, local-network)
  responses — they rendered immediately, so a request resolving in
  50ms still showed one for a single frame, which read as a glitch
  rather than a loading state. A small `showSkeletonAfterDelay(root,
  html, delayMs = 200)` helper (defined locally per file, same
  convention as this frontend's `escapeHtml`) starts a timer instead of
  rendering immediately; call the function it returns as soon as the
  request settles. A response faster than the delay cancels the timer
  before it ever fires, so no skeleton renders at all; a genuinely slow
  one still gets one, just not from the first instant. Applied to both
  of this frontend's skeleton call sites — the item grid (`refreshItems`)
  and the Rooms page list. Verified with a mocked jsdom pass (both the
  helper in isolation and a real page): a fast response never shows the
  skeleton at any point; a deliberately slow one still does, and clears
  correctly once the real content arrives.
- ✅ **Switched from hash-based to clean path-based routing**
  (`/overview`, `/settings`, `/rooms`, `/login` — no more `#/`).
  `router.js` reads/writes `window.location.pathname` via
  `history.pushState`/`replaceState` instead of `location.hash`,
  listens for `popstate` instead of `hashchange`, and adds a
  document-level click interceptor that turns a click on an internal
  `<a href="/...">` into client-side navigation (no full page
  reload) — the standard no-framework SPA pattern. The interceptor is
  deliberately narrow: same-origin only, path must be one of this
  app's known routes, and it explicitly skips a `target`-carrying or
  `download`-attributed anchor (needed because of the next point).
  **Traps caught before shipping**: (1) both `index.html` files loaded
  `css/...`/`js/main.js` as *relative* paths — harmless under hash
  routing, since the document URL was always `/`, but a direct load of
  a deep route like `/rooms` would have resolved those to
  `/rooms/js/main.js` and 404'd, blanking the page; fixed by making
  every asset reference root-absolute (`/css/...`, `/js/main.js`), and
  the same fix applied to `push.js`'s `navigator.serviceWorker.register("sw.js")`
  → `"/sw.js"`. (2) A naive click interceptor keying only on same-origin
  would have hijacked clicks on the admin panel's synthetic PDF-download
  `<a>` (`admin.js`'s `downloadReport`, a `blob:` URL with `download` set
  — same origin as the page) and any `/api/...` link, since `config.js`
  now points those at the same origin too; fixed by requiring the
  clicked path to be a *known route* and excluding `download`/`target`
  anchors outright. (3) The post-login redirect in `main.js`'s `boot()`
  uses `history.replaceState` directly, not the router's own
  `navigate()` — calling `navigate()` there would render once itself and
  then render again when `startRouter()`'s own initial route check runs
  right after, since the click/popstate listeners (and this app's only
  render trigger) don't exist yet at that point in boot. (4) `api.js`'s
  401 handler and `auth.js`'s local-account `logout()` branch deliberately
  do a hard `window.location.assign("/login")` / the existing `_navigate`
  test-indirection, NOT an import of `router.js`'s `navigate()` — both
  are low-level modules nearly every page imports, so importing the
  router back into them would create a router → page → api/auth → router
  cycle; a hard reload also guarantees stale module-level state doesn't
  survive a forced logout. `login.js` (itself one of the pages `router.js`
  imports) *does* import `navigate()` for the post-success redirect —
  safe here since it's only called from inside an event handler, never at
  module-evaluation time.
  nginx needed **no changes** for this — the SPA fallback
  (`try_files $uri $uri/ /index.html;`) added earlier this session
  already serves `index.html` for any unmatched path, which is exactly
  what a clean-URL deep link/refresh needs. Did add `^~` to all four
  `/api/*` proxy `location` blocks while in the area: without it, nginx
  would let a *regex* location (the JS/CSS/image cache-control blocks)
  win over the `/api/*` prefix match if an API path ever happened to end
  in one of those extensions — not currently true for any real route
  (`/items/{id}/image`, `/me/photo` etc. have no extension), but one
  route away from a request silently 404ing as a "static file" instead
  of reaching the backend, so fixed defensively rather than after the
  fact.
  Verified: curled every route on both ports directly (`/`, each real
  route, and a bogus path) and confirmed each returns `index.html` with
  `id="app"` present; confirmed the old relative-asset bug would have
  404'd (`/rooms/js/main.js` does, now that nothing requests it);
  confirmed a query string survives the `rewrite`+variable `proxy_pass`
  indirection (`?limit=999` still hit the backend's own `le=200` 422,
  not a 404 or a silently-truncated query); confirmed the `^~` change
  didn't break the auth/storage/household API proxies. No real browser
  available, so the click-interceptor/`popstate`/history mechanics were
  verified with a mocked jsdom harness instead (built and run directly
  against both frontends' real, unmodified `router.js`): boots directly
  into a deep route without bouncing to `/login`, a nav-link click
  updates `location.pathname` and calls `preventDefault` with no
  `jsdom` "Not implemented: navigation" error (proving the interceptor,
  not a real browser navigation, handled it), `history.back()` restores
  the previous path and re-renders, and a `{replace: true}` navigate
  doesn't grow `history.length`.
- ✅ **Installable to homescreen** — originally scoped to Household only
  in `PROJECT_SPEC.md`, extended to Storage on request. Same
  `manifest.json` shape as Household's (`name`/`short_name`,
  `start_url: "/overview"`, `display: "standalone"`, theme colors
  matching the shared `tokens.css` default), plus a parallel `icons/`
  directory. Different art from Household's checkmark, for the two
  apps to stay visually distinguishable on a homescreen: a solid
  three-face isometric box/package glyph (white top face, two gray
  side faces, thin dark seams) rather than a wireframe copy of the
  existing thin-stroke `box` UI icon, same "bold shape over literal
  line-icon copy" reasoning as Household's checkmark — a multi-line
  wireframe box would turn to mush at home-screen icon sizes the same
  way a 2px-stroke checklist glyph would have. 192/512/maskable-512/
  apple-touch variants, `index.html` gained the matching `<link
  rel="manifest">`/`apple-touch-icon`/`apple-mobile-web-app-*` tags,
  `Dockerfile` copies `manifest.json` + `icons/` into the image.
  **No service worker added** — unlike Household, Storage has no Web
  Push feature to justify one, and a service worker is no longer a
  hard requirement for Chrome's installability criteria (only the
  manifest + HTTPS/localhost); adding an empty no-op one just to tick
  an outdated checklist item would be pure cargo-culting. `nginx.conf`
  needed no changes, same reasoning as Household (`.json`/`.png` are
  both already handled by existing rules). Verified the same way:
  rebuilt the container, curled the manifest and all four icons (200,
  correct content-types/dimensions), and loaded the real page in
  headless Chromium at phone width for an actual screenshot.
- ✅ **Multi-language support (English/German)**, storage's own —
  frontend-only, since storage has no per-service user table to persist
  a preference against and no backend notifications/reports of its own
  to translate (see CLAUDE.md's "Storage has no admin/user distinction
  at all"). `storage/frontend/js/i18n.js` is its own independent copy of
  household's design (deliberately not shared between the two frontends
  — see CLAUDE.md's "Both frontends" under Frontend conventions),
  simplified: no `syncLocaleFromServer`/`reconcileLocale`, since there's
  no server-side value to reconcile a cached one against — the choice
  lives entirely in `localStorage` (`hs-lang`), the exact same storage
  model `theme.js` already used for the theme. `en.js`/`de.js` (114 keys
  each, verified for exact key/placeholder/plural-shape parity the same
  one-off-script way household's were). Every file swept: `overview.js`
  (the big one — search/filter/sort, the add/edit/bulk-edit item
  modals, the shelf picker, pagination), `rooms.js`, `settings.js`
  (gained a "Language" section: native self-names "English"/"Deutsch",
  writes `hs-lang`, reloads — no admin "default for new users" setting,
  since there's no admin concept here to hook one into),
  `confirmDialog.js`, `login.js`, `main.js`, `theme.js`, and — unlike
  household's own i18n round, which left this one unaddressed in ITS
  `api.js` — the generic request-error toasts in `api.js` itself
  ("Network error," "You don't have permission," session-expired).
  Plural count strings (bulk-select "N item(s) selected/deleted,"
  "Delete/Edit/Apply to N item(s)") use the same `{one, other}`
  `Intl.PluralRules` form household's own `t()` supports. An independent
  audit subagent, run the same way as household's own i18n round's,
  caught two real issues after the first sweep pass — both then fixed
  in BOTH frontends for consistency, since the same bug turned out to
  already exist in household/frontend/js/settings.js too, unnoticed
  until now: (1) the account card rendered `user.role`/`user.source`
  raw (`"admin"`, `"local"`, etc. — straight from the decoded token,
  never through `t()`); fixed with a small label-key lookup in both
  apps' `settings.js`, dropping the `text-transform: capitalize` CSS
  that only existed to dress up the untranslated raw value. (2)
  `login.js`'s failed-login toast shows `err.message` ahead of
  `t("login.failed")` — `err.message` is either `auth.js`'s own
  hardcoded `"Login failed"` default, or the backend's raw `detail`
  text (e.g. a rate-limit message), and the backend-sourced case stays
  English-only regardless of locale (the same already-documented,
  accepted gap as the backend-detail-messages limitation) — but the
  one piece that WAS fixable client-side, `auth.js`'s own default
  string, is now `t("login.failed")`. Applied to storage's `auth.js`
  only, not household's — household's own `i18n.js` has a
  `syncLocaleFromServer` → `api.js` → `auth.js` import chain that
  importing `t` into `auth.js` would turn into a genuine circular
  import (storage's `i18n.js` imports nothing that imports `auth.js`
  back, so no such risk there); left as a known, flagged gap in
  household's `auth.js` rather than risk an untested module-graph
  change to an already-shipped feature for a round scoped to storage.
  **Live-verified end to end** (CDP-driven headless Chromium, one
  throwaway local admin account): Overview/Rooms/Settings render with
  zero raw/untranslated keys in either language; switching language in
  Settings persists across navigation without a re-login; the bulk-
  select delete/edit modals, the add-item modal, and the delete/add
  confirm dialogs and toasts all render correctly in German including
  plural forms (verified by reading actual rendered DOM text, not just
  checking that `t()` was called); the account-card role/source fix
  renders correctly ("Admin · Lokal"); a deliberately-wrong password
  correctly still shows the backend's own (English) detail message,
  confirming the fix's scope boundary is exactly where intended, not
  wider. The throwaway account and every test item created during
  verification were cleaned up afterward (the bulk-delete test itself
  removed its own items as part of exercising that flow — nothing extra
  was left to clean up).

## Household service — backend

- ✅ Core chores/points domain built: `HouseholdUser` (auto-provisioned on
  first use from the JWT `subject` — this service doesn't own accounts),
  `Category`, `Task` (points, active flag, many-to-many categories,
  descriptive weekly schedule — `weekdays` 0–6 + `times_per_day` — and a
  configurable ramp-up bonus), `TodoItem` (one-off board requests with
  `due_in_days`, optional `assigned_to`), and a single `PointsEntry`
  ledger that both scheduled-task completions and completed todos write
  to (so the leaderboard/activity feed just sum/list one table).
- ✅ Routes: `/me` + `/users`, `/categories`, `/tasks` (+
  `/tasks/{id}/complete`, with ramp-up bonus logic), `/todos` (+
  `/complete`, `/cancel`), `/points/leaderboard` (excludes on-break users
  entirely, not just zeroed), `/points/recent`, `/settings` (singleton
  row, currently just `weekly_points_goal`).
- ✅ Role gating matches storage: viewers read-only, user/admin full
  access on everything, **except** `PUT /settings` (admin-only — see
  "Admin-only weekly goal" under frontend, below).
- ✅ Alembic baseline migration for the new tables, applied and verified
  with `alembic check`; `PointsEntry.task_id`/`todo_item_id` are
  `ON DELETE SET NULL` so deleting a task/todo keeps its points history.
- ✅ `GET /points/activity` — daily point totals (gap-filled with zero
  days), added to feed the Stats page's activity heatmap; `PointsEntry`
  gained a `task`/`todo_item` relationship and `PointsEntryOut` gained
  `task_name`/`todo_title` so the recent-activity feed can show a
  readable label instead of just an id (falls back to null if the
  source was since deleted).
- ✅ Points→money conversion: `HouseholdSettings.points_to_money_rate`
  (nullable float) + `currency` (ISO 4217 code, e.g. "EUR"/"USD",
  defaults to "EUR" — renamed from the original EUR-only
  `points_to_eur_rate` once currency became selectable), both
  admin-only to set via `PUT /settings`, returned by `GET /settings`
  for display anywhere points are shown. Frontend formats amounts with
  `Intl`/`toLocaleString({style:"currency", currency})`, which handles
  any valid code's symbol automatically — no manual symbol map needed
  client-side. Display/reference only, as specced — no payout process
  is connected.
- ✅ PDF reports: new `Report` table + `household_service/reports.py`
  (reportlab, pure-Python — no extra system packages in the container
  image) generates a by-week/by-month points table (plus an EUR column
  if a rate is set) and writes it to the `household-reports` Docker
  volume. `POST /reports` (admin, body `{period_type, period_date}` —
  any date within the target week/month), `GET /reports` (admin, list,
  newest first), `GET /reports/{id}/download` (admin, streams the PDF).
  Historical reports intentionally include a user's totals regardless
  of their *current* break status (`crud.leaderboard_for_period` —
  break mode affects the live leaderboard, not history).
  Designed rather than bare: letterhead header, summary stat callouts
  (total points/participants/top performer/**money per point**/total
  value — the rate itself is shown, not just the totals it produces), a
  styled leaderboard table with a per-row proportional share bar, a
  per-user converted-amount column, and a green highlight on #1, and a
  page-numbered footer — all in the app's black-and-white palette plus
  the one semantic accent (success green). Reportlab has no `Intl`, so
  the PDF renders money as `amount CURRENCY` (e.g. "35.40 USD") rather
  than a locale-specific symbol — unambiguous and font-safe regardless
  of which of the Admin panel's currencies is selected.
- ✅ Web Push: `PushSubscription` table, VAPID keys in `.env`
  (`household/backend/scripts/generate_vapid_keys.py` generates a
  pair), `household_service/push.py` wraps `pywebpush` (runs the
  blocking send in a thread) and prunes subscriptions the push service
  reports as gone (404/410). Routes: `GET /push/vapid-public-key`,
  `POST /push/subscribe` / `/push/unsubscribe` (self), `POST
  /push/nudge` (admin-only manual "send now"). Creating a todo with
  `assigned_to_id` set now pushes that person immediately
  (`crud.notify_todo_assigned`).
- ✅ **Real scheduling**, via `household_service/scheduler.py`
  (APScheduler's `AsyncIOScheduler`, wired into FastAPI's lifespan in
  `main.py` — started/shut down alongside the app). Built as the
  general-purpose piece future time-based features should register a
  job with, not a one-off for the nudge. The weekly reminder is now a
  real automatic schedule, superseding the earlier manual-only design
  (see git history if curious): an hourly tick
  (`crud.run_scheduled_nudge_if_due`) checks `HouseholdSettings.
  nudge_weekday`/`nudge_hour` (admin-configurable in the Admin panel,
  off by default) against the current time, and `last_nudge_sent_week`
  for idempotency (so a restart mid-hour, or the manual button firing
  in the same week, can't double-send). Job *definitions* are
  re-registered from code on every startup (in-memory jobstore); only
  the *effect* that must not double-fire is persisted, in the database.
- ✅ **Auto-balancing assignment tool** (PROJECT_SPEC.md), in two passes,
  both run by `crud.run_balancing` every time it's invoked. `Task` gained
  a `recurrence` column (`daily`/`weekly`/`monthly`; the old "only on
  specific weekdays" checkbox is now this 3-way picker in the Tasks
  page) and a new `TaskAssignment` table (task, user, period_start/end,
  `reassigned_at`; unique per task+period) records who holds a
  `weekly`/`monthly` task for its current week/month — a `daily` task is
  never a candidate, it stays a standing chore anyone logs any day.
  There's no separate "completed" flag: `crud._remaining_points` derives
  how much of a task's whole-period value is still outstanding by
  counting actual `PointsEntry` rows against its expected instance count
  (`weekdays × times_per_day` for weekly, `times_per_day` for monthly) —
  a completion by *anyone*, not just the holder, counts down what's left,
  so someone pitching in on another person's task is correctly reflected
  rather than double-counted as still-outstanding load.
  - `household_service/balancing.py` holds both passes as **pure
    functions** (no DB session — see its own docstring and
    `household/backend/tests/test_balancing.py`, 22 unit tests). Pass 1,
    `balance()`: candidates are every active `weekly`/`monthly` task
    without an assignment yet this period, plus every open, unclaimed
    Board todo sitting unclaimed longer than `CLAIM_WINDOW` (6h — gives a
    person first crack at claiming it before the balancer does). Each
    item is weighted by its expected points over the whole period, and
    heaviest items are placed first, each going to whoever's currently
    least loaded (points already earned this week, plus whatever they're
    already carrying into this run) — which is exactly the same ranking
    as "furthest from the weekly goal," so the goal value itself doesn't
    need to enter the comparison. A non-ramp-up task skips its last 1-2
    assignees when another eligible candidate exists (rotation); a
    ramp-up task instead stays sticky with its one current completer, as
    long as they're still eligible, since reassigning it would
    permanently kill the bonus for everyone (see `crud.complete_task`'s
    ramp-up logic). A count-based cap (`ceil(total_candidates /
    eligible_users) + 1`, counting what someone's already carrying in)
    stops any one person being handed a long string of items even when
    point values are skewed; anything left over stays unassigned (todos
    stay claimable; tasks wait for the next run).
  - Pass 2, `rebalance()` — **the mid-week fairness check**: after the
    sweep, re-reads everyone's load and pulls an unfinished task from
    whoever's most ahead to whoever's still meaningfully behind, so
    someone pulling ahead early in the week doesn't just sit uncorrected
    until the next period's sweep. A task is only a pull candidate if
    nobody's logged *any* progress on it yet (`has_progress`), it isn't
    ramp-up-enabled, it wasn't assigned today (`assigned_today` — gives
    the original holder at least a day), and it hasn't already been
    pulled once this period (`reassigned_at IS NULL` — each assignment
    can only move once per period, the guard against it bouncing back
    and forth as small day-to-day point swings flip who looks "ahead").
    A move only happens if `load[holder] − load[recipient]` is strictly
    greater than the item's own point value — enough to guarantee the
    move narrows the gap without just flipping who's ahead, with no
    separate tunable threshold to get wrong. A donor guard also blocks a
    pull that would newly drop an on-track holder below the weekly goal
    (if they were already going to miss it regardless, fairness wins
    instead). Shares the same per-run cap as pass 1, so a recipient who
    already hit it via the sweep can't also be a pull target.
  - `crud.run_balancing` gathers everyone's current load, runs the
    sweep, recomputes load, runs the rebalance pass, persists both, and
    sends one combined summary push per affected user (not one per
    item) — e.g. "2 new items (+8 pts); 1 task moved to you to even out
    the week." Always stamps `HouseholdSettings.last_balance_run` to
    today (same idempotency pattern as `last_nudge_sent_week`), so a
    manual Admin-panel run and the automatic schedule can't double-run
    the same day. `scheduler.py`'s hourly `_balancing_tick` now runs this
    **once a day** (previously Monday/1st-of-month only) — the mid-week
    pass needs regular rechecking to actually catch someone falling
    behind, not just at the start of a period; a stray bug in the
    nearby `_weekly_nudge_tick` (unpacking a 3-tuple into 2 names, so it
    raised every time the nudge actually fired) was fixed in the same
    pass.
  - Going on break (`PATCH /me` with `on_break: true`) releases whatever
    that user hasn't finished yet (now using the same remaining-points
    check, so partial progress is respected): any `TaskAssignment` with
    real work still outstanding is deleted, and any open Board todo
    still assigned to them is unassigned — so the next run (or another
    person) can pick it back up instead of it staying stuck.
  - Routes: `GET /assignments` (current week's + month's assignments,
    everyone can read), `POST /balancing/run` (admin-only; optional
    `?as_of=` date query param for testing/override — now returns
    `reassignments` too, each a task + from-user + to-user + points
    moved), `POST /todos/{id}/claim` (self-assigns an open, unclaimed
    board item via a conditional `UPDATE … WHERE status='open' AND
    assigned_to_id IS NULL`, not a read-then-write, so two people
    claiming the same item at once can't both win it — the loser gets a
    409). Admin panel's "Run balancer now" result now has a "Mid-week
    rebalancing" section listing each move (task, from → to, points),
    and each per-user row shows net points including both new work and
    reassignments.
  - Verified against the live `household-backend` with real HTTP calls
    (minted local JWTs, since the real admin password wasn't available
    this session): the sweep assigns weekly/monthly tasks and skips
    daily ones; a holder boosted 100 points ahead via a separate
    completed todo had their untouched weekly assignment (backdated by a
    day via SQL, to clear the `assigned_today` guard) pulled and handed
    to the least-loaded of two other eligible users, with the push/API
    summaries reporting the correct from/to/points; a third run of the
    same day left that same assignment alone (one-pull-per-period
    confirmed); `last_balance_run` stamped correctly (in UTC — a
    same-named local-date assertion in my own test script was the only
    thing that didn't match, not the backend). All test fixtures (tasks,
    todos, users, points entries, the settings stamp) were cleaned up
    afterward. Noticed, but did not touch, that the real pre-existing
    "Test" todo had since been cancelled and assigned to the real admin
    account between sessions — not something any of my test calls did,
    so left as-is rather than reverting what looks like genuine use.
- 🐛 Fixed a real gap: completing a task from Home never checked whether
  it had already been done enough times today, so a `times_per_day: 1`
  task never actually left the "Today" list — tapping Complete
  repeatedly just kept awarding points with no limit, and (as a side
  effect) could inflate the balancing tool's "how much of this task is
  still outstanding this period" count past what really happened.
  `crud.complete_task` now rejects (409) a completion past the task's
  own `times_per_day` for the current calendar day, counting completions
  by anyone, not just the caller — same "shared responsibility" logic as
  `_remaining_points`. New `GET /tasks/completions-today` (admin-ordered
  before `/tasks/{task_id}` in `main.py`, same `/items/bulk*`-style
  routing gotcha as storage) returns each task's count for today, so the
  frontend can show the same state the backend will enforce before the
  user even taps. Home now fetches it alongside everything else: a task
  disappears from "Today" once it hits its daily count, and shows a
  "Done today" badge with no Complete button in the full task list
  (both lists re-render after any completion — single-tap or bulk — not
  just the one it happened in, since the other list's state can change
  too). Verified live: a 1x/day task 409s on a second same-day
  completion, a 2x/day task allows exactly two and 409s a third, and
  `GET /tasks/completions-today` reports the right count; a mocked jsdom
  pass confirmed the Today-removal, the badge/button swap in the full
  list, and that completing a task's last instance for the day updates
  both lists together. Test fixtures cleaned up afterward (left an
  unrelated, clearly real completion count on the pre-existing
  `TestTask` alone, rather than deleting someone's actual point
  history).
- 🐛 Fixed another real gap: Home's "Assigned to you" and "Today"
  sections only ever read recurring `TaskAssignment` rows — an assigned
  Board todo (via "Request from" when posting it, the Claim button, or
  the balancer sweeping an unclaimed one) never showed up on Home at
  all, only on the Board page itself. Home now also fetches `GET
  /todos?status=open&assigned_to_id=<your id>` (no backend changes
  needed, that filter already existed) alongside the assignments call.
  "Assigned to you" shows every open todo assigned to you, any due date
  or none, labeled "From the board" to distinguish it from a recurring
  task; "Today" additionally surfaces just the due-today-or-overdue ones
  (same urgency tones the Board page's own due badge already uses) —
  a todo due later, or with no due date, stays out of Today the same way
  a weekly task not scheduled for today does. Each gets a one-tap
  Complete button (`POST /todos/{id}/complete`, same endpoint Board
  uses), and completing it from Home refreshes both sections immediately
  (not just the one it was tapped from, since the todo disappears from
  both at once). Verified live (claimed a todo, confirmed the exact
  endpoint/filter Home now calls returns it) and with a mocked jsdom
  pass covering all four due-date cases (overdue, due today, due later,
  no due date) plus the post-completion refresh; test fixtures cleaned
  up afterward.
- 🐛 Fixed a timezone bug in `util.js`'s `dueBadge()`: it compared a
  todo's `due_date` against the viewer's LOCAL calendar date, but the
  backend always writes that date from `datetime.now(UTC).date()`
  (`crud._todo_due_date`). For any viewer not in UTC, there's a stretch
  of every day where the local calendar date has already rolled past
  midnight but UTC's hasn't (or the reverse) — a todo due "today" by the
  backend's clock could show as "Overdue" the moment it was created,
  purely from that mismatch, not any real lateness. Both sides are now
  anchored to UTC, matching how the date was actually written. Proved
  the fix with a before/after repro (forced the clock to a late-UTC
  instant under `TZ=Pacific/Kiritimati`, +14h — enough to push the local
  calendar day past UTC's): the old code showed "Overdue", the new one
  "Due today", for the exact same `due_date`; existing "yesterday"/
  "tomorrow" cases were re-verified unaffected. This is the single
  shared `dueBadge` both Home and Board render through, so the fix
  applies everywhere a due-date badge shows up.
  - Noted but not changed (same root cause, lower visibility so far):
    `todayWeekday()`/`startOfWeekIso()` in the same file have the
    identical local-vs-UTC gap, and feed Home's "Today" weekday-match
    filter and the "points this week" leaderboard window — worth the
    same UTC-anchoring treatment if a user near this kind of day
    boundary reports a task appearing on the wrong day or points landing
    in the wrong week.
- 🐛 Removed Home's "Today" section entirely — it duplicated entries
  already shown one scroll down in the full task list (and, after the
  board-sync fix above, in "Assigned to you" too), with no behavior of
  its own beyond that filtered view. Took `loadToday()`, the now-unused
  `todayWeekday` import, and the Today-specific branches of
  `afterTaskCompletion`/`afterTodoCompletion` with it;
  `completionsTodayCache`/`doneForToday()`/the "Done today" badge stay,
  since those still drive the full task list's own complete-button
  state.
- ✅ **Mobile-friendly picker dialogs**: a native `<select>` populated
  from an open-ended backend list (tasks, specifically) turns into a
  long, unsearchable scroll on a phone once there are more than a
  handful of options — fine on desktop (type-ahead jumps to an option),
  not on mobile. Board's "New todo" modal's "From task" field is now a
  button that opens a full popup (`openTaskPickerModal` in `board.js`,
  stacked on top of the New-todo modal — same nested-overlay pattern
  `confirmDialog.js` already uses elsewhere): a search box, a category
  chip row (reusing the same categories the Tasks page manages) to
  filter by, and a scrollable list of tap targets with a "Custom
  (one-off)" option always pinned first. Selecting a row prefills the
  same three fields the old `<select>`'s change handler did and closes
  the picker; the parent modal's button updates to show the picked
  task's name. `Request from` (the assignee field) stays a native
  `<select>` — the household is capped at a handful of users (see
  PROJECT_SPEC.md), so a short fixed list isn't the problem this
  solves. Verified with a mocked jsdom pass: opening the picker stacks a
  second `.modal-overlay`, category-chip and search filtering narrow the
  list (independently and together), picking a task prefills the parent
  modal and closes the picker, and picking "Custom (one-off)" resets the
  fields back to their defaults.
- 🐛 Fixed the floating bulk bar covering the task it's about to act on:
  entering bulk-select mode on Home now measures the actual rendered
  `.bulk-bar` height (`getBoundingClientRect`, since it varies with font
  size/viewport — a guessed constant would drift) and adds that much
  bottom padding to `.page`, so the last row (and the pagination controls
  below it) stay fully visible above the bar instead of partly hidden
  behind it; the padding clears again on exiting selection mode. Visual/
  pixel verification needs a real browser (jsdom has no layout engine —
  `getBoundingClientRect()` always reports 0 there); confirmed instead
  that the mechanism fires — the padding appears the moment the bar
  shows and clears the moment it's dismissed — and relied on a sensible
  floor (64px) under the measured height for that reason too.
- ✅ Added **pagination to Home's "All tasks" list** — it was fetching
  and rendering every active task unconditionally regardless of
  search/category filters. Pagination is purely client-side (slices the
  already-fetched, already-filtered array; no new network call per
  page) since a household's task list, unlike storage's inventory, isn't
  at a scale a server round-trip per page would pay for — reconsider
  this if that stops being true. Same `PAGE_SIZE=20` convention and
  `.pagination`/`.page-label` CSS already used by storage's item grid
  (the classes existed in `components.css` unused until now). Controls
  only render once the filtered count exceeds `PAGE_SIZE`, per the
  request that a short list not show pagination it doesn't need;
  changing the search or category filter resets back to page 1.
  Verified with a mocked jsdom pass: no controls under the threshold,
  correct page contents/counts/button-disabled-state across a 3-page
  (45-task) list including the partial last page, and narrowing a
  search back under the threshold both collapses the controls and
  proves the offset reset (the matched rows still render instead of
  silently slicing into empty space at a stale page 2/3 offset).
- 🐛 Fixed break mode appearing to reset a user's own points to 0 on
  Home. It never actually did — `complete_task`/`complete_todo` don't
  check `on_break` at all, and `leaderboard_for_period` (what the weekly/
  monthly PDF reports use) never excluded break users either, so reports
  always correctly included whatever they'd earned. The *display* bug
  was narrower: Home's "Points this week" card and weekly-goal bar both
  sourced their number from `GET /points/leaderboard`, and `crud.
  leaderboard()` excludes on-break users ENTIRELY (by design — that's
  the actual "hide from the leaderboard" behavior, correct for the Stats
  page's comparison view) — so a break user's own row was simply absent
  from the list Home searched, and `mine ? mine.total_points : 0`
  silently fell back to 0. Fixed by giving `leaderboard()` an optional
  `include_user_id` that punches one specific user back into the
  results regardless of break status, and a new `include_me=true` query
  param on `GET /points/leaderboard` that resolves to the caller's own
  id server-side (never a client-supplied id, so it can only ever
  un-hide yourself, not spoof another break user back into view). Home
  now passes `include_me=true`; the Stats page's own call is untouched,
  so break users stay correctly hidden from everyone else's leaderboard/
  heatmap-household-view/balancer-eligibility exactly as before — only
  the viewer's own "how am I doing" number stops reading 0 for no
  reason. Verified live end-to-end: a test user earned 15 points, went
  on break, then correctly disappeared from the general `/points/
  leaderboard` while her own `include_me=true` call still showed the
  real 15 (confirmed a DIFFERENT user's `include_me=true` call does NOT
  leak her back in), and the weekly PDF report — downloaded and
  visually read — listed her with her full 15 points/€15.00 despite the
  break, confirming the "still receives earned points" report behavior
  was already correct rather than assuming it from a code read alone.
  Also confirmed with a mocked jsdom pass on Home itself (request
  carries `include_me=true`, stat card and goal bar both show the real
  total instead of 0 for an on-break user). All test fixtures (users,
  points entries, the generated test report and its PDF file — no
  `DELETE /reports/{id}` endpoint exists, so that one needed a direct
  SQL+volume cleanup) were removed afterward.
- ✅ **Configurable week start, auto-generated weekly reports, a "paid"
  toggle, and a "Last week" chip** (PROJECT_SPEC.md "Admin tools").
  - `HouseholdSettings.week_start_weekday` (0=Mon..6=Sun, admin-editable,
    default 0/Monday — the hardcoded behavior this app always had
    before). One new pure function, `crud.week_bounds(d, week_start)`,
    is now the SINGLE place every weekly computation in the service
    resolves a week's Monday-Sunday-shaped bounds from — points-this-
    week, the leaderboard's This/Last week filters, the balancer's
    weekly period, the nudge, and auto-generated reports all go through
    it, so they can't disagree with each other about where a week
    starts. 7 new unit tests (`tests/test_week_bounds.py`): every start
    weekday, the date landing exactly on a week's first/last day, a year
    rollover, and purity.
  - `GET /points/leaderboard` gained a `period` param
    (`this_week`/`last_week`/`this_month`/`all`), resolved server-side
    in UTC against the live setting (`crud.resolve_leaderboard_bounds`)
    — replaces client-side date math in Home/Stats that (a) had the same
    local-vs-UTC gap as the `dueBadge` bug fixed earlier this session and
    (b) couldn't have known the week-start setting without an extra
    round-trip anyway, since Home fetches `/settings` and the
    leaderboard in the same `Promise.all`. `since`/`until` still work
    directly if passed. `startOfWeekIso`/`startOfMonthIso`/
    `lastWeekRangeIso`/`todayWeekday` are gone from `util.js` — dead
    once Home and Stats stopped needing them (the last one had already
    lost its only caller when Home's "Today" section was removed).
  - **Blocking trap caught before it shipped**: the balancer matched
    existing `TaskAssignment`s by an exact `(task_id, period_start)` —
    changing `week_start_weekday` mid-period shifts what "this week's
    start date" resolves to, which would have silently double-assigned
    every weekly task on the next run. Switched to an overlap check
    (`period_start <= as_of <= period_end`) instead, which also
    simplified the "already has an assignment this period" lookup to a
    plain task-id set. Verified live: assigned a task under one
    week-start setting, changed the setting, re-ran the balancer — no
    duplicate assignment, confirmed via `GET /assignments` too.
  - **Another trap caught**: `PUT /settings` replaces the whole row, and
    `update_settings`/`admin.js`'s `patchSettings` both assign/merge an
    explicit field list — adding the two new settings fields to the
    schema without adding them to *both* of those would've meant saving
    the goal silently reset the week start back to Monday. Fixed in both
    places; verified live (and with a mocked jsdom pass) that saving one
    setting doesn't disturb the other.
  - `HouseholdUser.role` — a nullable, non-authoritative cache of the
    JWT's role claim, synced in `main._self` (called on nearly every
    route) whenever it differs. Never used for authorization — always
    the live token for that, same as everywhere else in this app — it
    exists purely so a background job can know who's an admin to
    push-notify without a live request to check against. Verified via
    `/me` calls from both an admin and a user token, confirmed against
    the DB.
  - `Report.generated_by_id` is now nullable (migration relaxes
    NOT NULL → nullable, always a safe change) for reports the scheduler
    generates with nobody behind it; `ReportOut.generated_by` is
    `None`/omitted and the PDF credits "Automatic" instead of a name.
    `Report.paid_at` (nullable timestamp; null = unpaid) tracks the new
    paid toggle — `PATCH /reports/{id}` with `{paid: bool}`, admin-only.
  - `crud.run_scheduled_auto_report_if_due` (new hourly scheduler tick,
    `HouseholdSettings.auto_report_enabled`, off by default) is a
    **catch-up check, not a weekday/hour match**: due whenever the week
    before the current one hasn't had its report generated yet, so it
    still fires correctly even if the server was down right when a week
    rolled over, instead of silently missing that week forever. Skips
    generating (but still stamps `last_auto_report_period`) if an admin
    already generated that exact period manually, so there's never a
    duplicate PDF for the same week. Verified live by invoking it
    directly inside the container (`docker compose exec household-
    backend uv run python -c ...`, since waiting for a real hourly tick
    isn't practical): first call generated the correct "last week"
    report with `generated_by_id: None`; a second call in the same
    window correctly no-opped.
  - `crud.notify_new_report` pushes "New report generated" to admins
    only (via the cached role hint above), skipping whoever just
    generated it manually themselves — one push for the event, not a
    flood. `ReportOut.is_last_week` is computed server-side per request
    (against the *current* week-start setting, never stored) and drives
    the Admin panel's "Last week" chip; verified it correctly flips once
    the real week moves on, via the same live auto-report run (the
    report for the week before "today" was correctly flagged
    `is_last_week: true`).
  - Same date-key idempotency-stamp fix applied to the pre-existing
    nudge schedule while in the area: `last_nudge_sent_week` used to
    store an ISO-calendar-week string ("2026-W41"), inherently
    Monday-anchored — left as-is, a configurable week start would have
    silently stopped agreeing with the nudge's own "once per week"
    dedupe. Now stores the resolved week's start date instead, same
    format `last_balance_run`/`last_auto_report_period` already use.
    One disclosed, one-time side effect: the stored "2026-W41"-style
    value won't match the new key format, so the nudge may send once
    more than strictly necessary the first time it fires after this
    deploys.
  - Verified live end-to-end beyond the traps above: changing the
    nudge's weekly dedupe to date-based correctly no longer collided
    with mismatched week-start settings. All test fixtures (settings
    changes, test users, a test task, generated test reports and their
    PDF files, and a real pre-existing unclaimed board todo the live
    balancer run incidentally swept up and had to be unassigned again)
    were restored to an exact pre-test snapshot afterward.
  - **Admin UI**: a new "Week start" settings-section (a day picker);
    an "Auto-generate a report for each week once it ends" checkbox in
    the Reports section with a "last auto-generated" readout; each
    report row gained a "Last week" chip (when it applies) and a
    "Paid"/"Unpaid" chip, plus a "· auto" label for one nobody
    generated by hand. **Trap caught before it shipped**: report rows
    were `<button>` elements (whole-row click = download) — a `<button>`
    can't contain another interactive element, and the paid toggle
    needed its own button inside the row. Restructured rows as `<div>`s
    with two separate, explicitly-wired buttons (download, toggle-paid)
    instead of one row-level click handler, which also avoids the
    click-bubbling bug a nested button would have caused (tapping
    "mark paid" would otherwise have also triggered a download, since
    clicks bubble up through all ancestors including a row-level
    listener). Verified with a mocked jsdom pass: chips render
    correctly per report, the row is confirmed to be a non-button
    element holding exactly two real buttons, and tapping the paid
    toggle sends exactly one correctly-shaped `PATCH`.
  - **Previously disclosed gap, now fixed**: the Stats heatmap's weekday
    columns/labels and `stats.js`'s `buildWeeks()` were hardcoded
    Monday-first, not following a changed week start. `buildWeeks(days,
    weekStart)` now rotates the leading-padding count by `weekStart`
    (`crud.week_bounds`'s own 0=Mon..6=Sun convention) instead of always
    assuming Monday=0, and a new `dayLabels(weekStart)` rotates the
    label row (derived from `util.js`'s `WEEKDAY_LABELS`, trimmed to 2
    letters, instead of a second hardcoded "Mo Tu We..." string) to
    match. `loadHeatmap()` fetches `week_start_weekday` from the
    already-cached `GET /settings` call and renders the label row from
    it before building the grid. Verified by hand-tracing the rotation
    math for a Thursday week start (weekStart=3): a Monday day correctly
    lands in grid slot 4, matching "Mo" at index 4 of the rotated label
    row; the weekStart=0 (Monday, the default) case reduces to exactly
    the old hardcoded behavior, so existing installs see no change.
    Rebuilt and confirmed the updated file serves without a syntax
    error; no real browser available to visually confirm the rotated
    grid, same disclosed limitation as the rest of this frontend.
- ✅ **Corrected stale doc, not a new feature**: this file previously
  listed profile-picture upload as not built. It already is — `POST`/
  `DELETE /me/photo` (self), `GET /users/{id}/photo` (auth-gated, same
  pattern as storage's item images), `AVATAR_DIR`/`MAX_IMAGE_BYTES` in
  `main.py`, the `household-avatars` volume, and a dedicated migration
  (`57fad95d109c`, "add profile photo to household users") are all
  already in place, with the frontend side (Settings page: upload,
  "Remove photo", avatar preview via the same `fetchImageUrl` blob-URL
  pattern storage uses) already wired up too — found while auditing this
  file for accuracy during a production-readiness pass, not something
  changed this session.
- 🐛 **Fixed: viewers permanently cluttered the points leaderboard.**
  `crud.leaderboard()` only ever excluded on-break users; role was never
  part of the filter. Since `complete_task`/`complete_todo` both require
  `can_write` (admin/user only — `main.py`), a viewer can never actually
  earn a point, so once auto-provisioned they'd sit at a permanent,
  meaningless 0 on every leaderboard view forever. Fixed by also
  excluding `HouseholdUser.role == "viewer"`, using the same cached
  `role` hint `_self()` already keeps in sync (see that function's own
  docstring) rather than a live token check. Treats an unsynced `NULL`
  role as "not known to be a viewer" (included, not excluded) —
  structurally this should never actually happen (a `household_users`
  row can't exist without `_self()` having already run once, which sets
  `role` in that same call), but costs nothing to guard against a future
  row created some other way accidentally hiding a real admin/user.
  `include_user_id` (the "show me my own total regardless" override,
  originally built for break-mode) now also bypasses the viewer
  exclusion — a viewer checking their own `include_me=true` standing
  sees their real (0) total; everyone else's view of the leaderboard
  still excludes them. Verified live: a test admin user appeared at 0
  points (existing documented behavior for any non-viewer with no
  completions yet); a test viewer user was absent from the general
  leaderboard but appeared correctly in their own `include_me=true`
  view; a real pre-existing admin user's real 352-point total was
  unaffected. Test fixtures cleaned up afterward.
- ✅ **1.1.0: Chained tasks.** A new `TaskChainLink` table
  (`parent_task_id`, `child_task_id`, `same_user`, `position`, unique on
  the parent/child pair) lets a task define "when I'm completed, also
  spawn these" — e.g. "Set the table" → "Clear the table". Routes:
  `GET`/`POST /tasks/{id}/chain-links`, `DELETE
  /tasks/{id}/chain-links/{link_id}` (`create_chain_link` rejects a
  self-link, a duplicate, and — via a DFS over the existing link graph,
  `crud._reachable_task_ids` — anything that would close a cycle).
  - **Trigger is completion, not scheduling** — deliberately, to solve
    the "overscheduling" problem named in the request: a child only ever
    gets an instance when its parent actually happened, not on its own
    independent recurring schedule. Wired into both `crud.complete_task`
    (recurring Task) and `crud.complete_todo` (a todo, including one
    that was itself chain-spawned — so a chain can run multiple levels
    deep, A→B→C, each completion re-checking for its own further links).
    Each spawned child is a `TodoItem`, not a `TaskAssignment` — a chain
    child can legitimately happen more than once a day (every time its
    parent does), which `TaskAssignment`'s one-per-task-per-period
    uniqueness can't represent.
  - **`same_user=True`** assigns the spawned todo directly to whoever
    completed the parent, bypassing the balancer entirely.
    **`same_user=False`** assigns it immediately (not left for the next
    scheduled sweep) via the pure `balancing.balance()` function — the
    same fairness picture `run_balancing`'s own sweep uses
    (`crud._gather_balancer_load`, extracted out of `run_balancing` so
    both share one implementation) — always excluding whoever completed
    the parent. Left open/unassigned on the board if nobody else is
    eligible (everyone else on break), exactly like an ordinary sweep
    leftover; `TodoItem.exclude_user_id` persists that exclusion so (a)
    the daily sweep, if it later picks up the same still-unassigned
    todo, still won't hand it to the excluded person, and (b) that
    person can't just tap "claim" on the open board item to route around
    it (`crud.claim_todo`'s conditional UPDATE now also checks
    `exclude_user_id`).
  - **One source of instances.** A task reachable only as someone's
    chain child (`crud.is_chain_child`/`chain_child_task_ids`, derived
    live from the link table on every call, never a stored flag that
    could drift) is excluded from `run_balancing`'s own sweep candidates
    (it has no independent schedule to be swept for), from the Tasks
    page's implied "pick a child task" cycle-avoidance (chain children
    are filtered out of that selector), and `crud.complete_task` rejects
    completing it directly with a 409 — its points only ever come from
    completing the spawned todo. Creating a link also deletes the
    child's own open `TaskAssignment` for the current period, if it had
    one from before becoming a chain child.
  - Push notification (`notify_todo_assigned`) fires for a
    different-person spawn, not a same-person one (nothing to notify
    someone about assigning to themselves).
  - **Found and fixed one real bug via live testing** (not caught by the
    balancing unit tests, since it only manifests with existing load):
    `crud._assign_chain_todo_now` originally hardcoded
    `max_new_items_per_user=1` for its single-item `balance()` call —
    since `balance()`'s cap filter is `count[uid] < max_new_items_per_
    user`, anyone who already held even one existing item (count ≥ 1)
    was wrongly skipped as "over the cap," even when they were the only
    eligible candidate — the todo fell through to unassigned instead of
    being handed to them. Fixed by computing the cap as `max(load_count
    .values(), default=0) + 1`, which always exceeds everyone's current
    count for this one-item call. Reproduced and confirmed fixed against
    the live dev stack (self-minted local-admin JWTs, matching this
    project's established fake-IdP/self-signed-token live-testing
    pattern): same-person spawn, different-person spawn excluding the
    completer, a 2-level chain (A→B→C) via completing the spawned todo,
    cycle rejection, self-link rejection, duplicate-link rejection,
    direct-completion-of-a-chain-child 409, and the exclude_user_id
    self-claim block. Test fixtures (tasks, todos, a temporary local
    user) cleaned up afterward.
- ✅ **1.1.0: On-break exclusion from assignment, admin reassign, and
  takeover requests.** Three related small features, built together.
  - **On-break exclusion**: `crud._check_assignable` is now the one
    place that validates "can this person be handed this" — unknown
    user id, or `on_break=True` (→ 400 "{name} is on break"). Used by
    `create_todo`/`update_todo` (closing a pre-existing gap — assigning
    a todo to an on-break user was only ever stopped by the balancer
    skipping them, never by the direct-assignment path), the new
    `reassign_todo`, and takeover-request creation.
  - **Admin reassign** (`POST /todos/{id}/reassign`, `can_admin`,
    body `{assigned_to_id}`): a direct, no-consent handoff —
    `crud.reassign_todo`. Open todos only (including a currently
    unassigned one — this doubles as an admin "just assign it"
    control). Still respects a chain todo's `exclude_user_id` (the
    "not the parent's completer" fairness rule — an admin override
    shouldn't quietly undo that), and cancels any pending takeover
    request on the item (its "requester currently holds this"
    assumption just became stale). Deliberately scoped to board
    todos only, not recurring `TaskAssignment`s — "the board" in the
    request is the Board page, which only ever showed todos; reassigning
    a recurring assignment has no existing UI to anchor it to and would
    be a bigger feature (a new "who has what" admin view) than this
    batch's "small features and improvements" framing.
  - **Takeover requests** — a new `TakeoverRequest` table/migration
    (`takeover_status` enum; `CheckConstraint` ensuring exactly one of
    `todo_item_id`/`task_assignment_id` is set; two partial unique
    indexes, one per item-kind column, each `WHERE status = 'pending'`,
    so only one pending request can exist per item — a plain composite
    unique index wouldn't have worked here, since NULL-vs-NULL never
    counts as a duplicate in SQL, so two separate single-column partial
    indexes were needed instead of one). Routes: `POST /todos/{id}
    /takeover-requests`, `POST /assignments/{id}/takeover-requests`,
    `GET /takeover-requests?direction=incoming|outgoing`, `POST
    /takeover-requests/{id}/{accept,decline,cancel}` — all `can_write`
    (any writable user, admin or not — "Non-admins can use this too"
    was explicit in the request), ownership checked in the route
    (target-only for accept/decline, requester-only for cancel).
    - **create**: requester must currently hold the item; target can't
      be self, on break, a viewer (role is only a cached hint — see
      `HouseholdUser.role`'s own docstring — but good enough to fail
      clearly at creation instead of leaving a request that can never
      be accepted, since accept is `can_write`-gated), or a chain
      todo's `exclude_user_id`; only one pending request per item.
    - **accept** re-validates the requester still holds the item with
      a conditional `UPDATE ... WHERE <holder column> = requester`
      (same pattern as `claim_todo`) rather than a read-then-write —
      the holder can change out from under a pending request (admin
      reassign, the balancer's rebalance pass, the requester going on
      break). A lost race marks the request `cancelled` and returns
      409 rather than leaving it dangling in `pending`. For an
      assignment, accepting also stamps `reassigned_at` so the
      balancer's `rebalance()` pass won't immediately pull it back —
      verified live: ran `/balancing/run` again right after an
      accepted assignment takeover and confirmed the holder stuck.
    - **Stale-request cleanup**, so a pending request never outlives
      the situation it was about: `_release_user_assignments` (break
      mode) now also cancels any pending request where this user is
      the target (can't accept while on break), and any on a todo this
      user just lost (now unassigned) — a `TaskAssignment`-based
      request cancels itself automatically via `ON DELETE CASCADE`
      when break mode deletes the assignment outright.
      `run_balancing`'s rebalance pass cancels pending requests on
      whatever it just pulled away from its holder.
      `complete_todo`/`cancel_todo`/`reassign_todo` all cancel any
      pending request on that todo (can't take over something that's
      done, cancelled, or just changed hands).
    - Push notifications: target gets one when asked
      (`notify_takeover_requested`), requester gets one when the
      target answers (`notify_takeover_responded`) — both called from
      the route AFTER the crud function's own commit, same ordering
      fix applied to `_spawn_chain_children`'s notification below.
  - **Found and fixed one real bug while wiring this up (not new code,
    pre-existing since 1.1.0's chain-tasks work)**:
    `_spawn_chain_children` was calling `notify_todo_assigned` — which
    calls `push.send_to_subscriptions`, which commits internally to
    prune dead subscriptions — *inside* the loop that spawns chain
    children, before `complete_task`/`complete_todo`'s own final
    commit. With more than one chain link, this silently split one
    logical transaction (the points entry plus every spawned child)
    into several separate commits, undermining the atomicity the
    surrounding code's own comments promised. Fixed by having
    `_spawn_chain_children` return the children that need notifying
    instead of notifying them itself, so both callers now notify AFTER
    their own single final commit.
  - Verified live against the dev stack (self-minted local-admin/user
    JWTs, same methodology as the rest of this session): on-break
    users correctly rejected (400) by todo creation, reassign, and
    takeover-create; non-admin reassign correctly 403s, admin reassign
    works and still blocks an on-break or excluded target; the full
    takeover lifecycle (create → duplicate-pending rejection → wrong-
    user accept/cancel rejected with 403 → accept → verified the item's
    new holder) for both a todo and a recurring assignment; the
    accept-time race (simulated by changing the holder out from under
    a pending request directly in the database) correctly 409s and
    auto-cancels the request; both on-break cleanup paths (target going
    on break cancels an incoming request; requester going on break
    cancels an outgoing one on their now-unassigned todo); a completed
    multi-step UI flow in a real headless Chromium session (ask →
    accept on Home, admin reassign on Board) with zero console errors.
    Test fixtures cleaned up afterward.
  - **Follow-up fix, same 1.1.0**: while testing the takeover-request
    viewer exclusion, noticed `run_balancing`'s and
    `_assign_chain_todo_now`'s own `eligible` lists only filtered on
    `on_break`, never role — meaning a viewer could still end up
    holding a balancer-swept task or a chain-spawned todo (they just
    couldn't complete it themselves, same structural gap the 1.0.2
    leaderboard fix patched a *symptom* of). Flagged rather than fixed
    unilaterally at the time; the user confirmed it should be fixed.
    Both call sites now build `eligible` via a new shared
    `crud._is_eligible_for_tasks(user)` (not on break, not a viewer).
    Verified live: with every non-viewer user on break, a weekly task
    is correctly left unassigned (`unassigned_task_count: 1`) rather
    than handed to the one remaining viewer — before the fix this would
    have gone to them, since they'd read as the only/least-loaded
    "eligible" candidate. Test fixtures cleaned up afterward.
- ✅ **1.1.0 follow-up: admin reassign now notifies the new assignee.**
  User report. `crud.notify_todo_reassigned` (new, distinct wording
  from `notify_todo_assigned`'s "asked you to" — a reassign is a done
  deal, not a request) is called from the `/todos/{id}/reassign` route
  after a successful reassign. Verified live: reassigning a todo
  returns 200 and the notify call executes cleanly (no subscriptions in
  this dev environment, so it correctly no-ops rather than erroring,
  same as every other push call in this codebase).
- ✅ **1.1.0 follow-up: chaining is now capped at exactly one level,
  closing a real gap in the earlier cycle-prevention logic.** User
  request: "chained tasks should not be able to chain another chained
  task in order to avoid a chained loop." `crud.create_chain_link` now
  rejects a new link if the proposed parent is already someone's chain
  child, **or** the proposed child already chains something else
  itself (new `crud.is_chain_parent`), **or** the proposed child is
  already someone else's chain child — a task is a pure parent, a pure
  child, or neither, never both, which makes a chained loop
  structurally impossible (a cycle needs some task with both an
  incoming and an outgoing chain edge). This replaces the older
  `_reachable_task_ids` graph-walk cycle check entirely (now provably
  redundant — removed, not just left unused) and ends support for
  multi-level chains (A→B→C) that 1.1.0's original chain-tasks work
  deliberately built; existing data from before this change isn't
  retroactively touched, only new links are affected.
  - **Caught a real bug in my own first pass at this**, via live
    testing rather than just reasoning about it: an earlier version
    only checked "is the proposed parent already a child" and "is the
    proposed child already a child" — which missed the case where the
    proposed CHILD is already a PARENT of something else. Chaining
    C→A when A already chained B silently produced C→A→B, a two-level
    chain the new rule was supposed to make impossible. Caught by
    actually attempting it against the live dev API rather than trusting
    the two-check version was complete; fixed by adding the missing
    third check (`is_chain_parent` on the proposed child) and
    re-verified all three directions live: parent-already-chained,
    child-already-a-parent (the bug), and child-already-chained-twice,
    all correctly 400; a task with multiple existing children can still
    gain another one (that's still allowed — only *depth* is capped,
    not fan-out).
  - Tasks.js's chain-link editor now shows an explanation instead of
    an "add" control when editing a task that's already a chain child
    (fetches `GET /tasks/{id}/chain-parents`, naming which task(s) it's
    chained from) rather than letting the user hit a 400 from the
    picker. Verified live.
  - Models/`PROJECT_SPEC.md`/`CLAUDE.md` updated to describe the
    one-level cap instead of the old multi-level design.
- ✅ **1.2.0: Event Groups.** User request, with a worked
  "Dinner" example: a named bundle of **root** tasks (`EventGroup` ->
  `EventGroupTask`, unique per group, ordered by `position`) that
  creates one open `TodoItem` per root in a single tap, taking the
  existing one-level chain cap into account so a handful of chain links
  can cover a whole event without any new chaining concept. New tables:
  `EventGroup` (name, unique), `EventGroupTask` (roots only — a chain
  descendant is never itself a row here, it's implied by the root's own
  `TaskChainLink`s), `EventGroupExclusion` (which of a root's chain
  descendants to leave untagged when they spawn), `EventGroupRun` (one
  row per *trigger* — lets the Board tell today's Dinner apart from a
  different day's). `TodoItem` gained `source_task_id` (which Task this
  todo is an instance of, whether from an event group root or "From
  task" on the New Todo form) and `event_group_run_id`.
  - **Exclusions are stored, not inclusions** — a deliberate inversion
    from the obvious-looking "store which descendants to include." If
    the saved state were "included descendants," a chain link added
    *after* the group was saved would silently never be grouped (it
    wouldn't be in the saved include-list). Storing the opposite —
    which descendants the creator explicitly opted *out* — means a new
    chain link is grouped by default, matching the user's own framing:
    "Empty dishwasher ... shouldn't be grouped as a dinner activity" is
    phrased as an exception, not as an inclusion.
  - **Stateless preview** (`crud.preview_event_group`): takes raw task
    ids, not a saved group, so the exact same computation serves the
    create-modal's live preview (before a group has ever been saved)
    and a fresh preview right before trigger — it always walks
    `TaskChainLink` live, never cached membership, so a chain link added
    after the group was saved shows up automatically either way.
  - **Completing a root todo now correctly fires its own chain
    children** — the one gap that would have made this feature useless
    without a fix. A chain only used to fire off `TodoItem
    .chain_link_id`, which is null for a todo created directly from a
    task (an event group's own roots, or "From task" on the New Todo
    form) rather than spawned by another chain link. `complete_todo` now
    resolves `represented_task_id = chain_link.child_task_id if
    chain_link_id else source_task_id` and spawns from that — so
    "Fill dishwasher," created as an event-group root with no
    `chain_link_id` of its own, still spawns "Handwash cutlery" and
    "Empty dishwasher" on completion.
  - **Fixed a real double-counting gap found along the way**:
    `complete_todo` only ever set `PointsEntry.todo_item_id`, never
    `.task_id`, for a todo sourced from a task — so a task-sourced todo's
    completion didn't count toward that task's own `times_per_day` cap
    or assignment-progress queries, the same as a direct Task completion
    would. Now sets both.
  - **Trigger-time fair assignment** (`crud.trigger_event_group`):
    creates all root todos in one batch, then runs the balancer's own
    fairness pass (`_gather_balancer_load` + `balancing.balance`) once
    immediately, rather than leaving them for the 6-hour sweep — a
    "hosting dinner now" task is time-sensitive, unlike a routine weekly
    chore. Re-validates every root fresh (a task could have gone
    inactive or become a chain child since the group was saved) instead
    of trusting the saved membership blindly.
  - Root validation (`crud._validate_event_group_roots`) rejects an
    inactive task or an existing chain child as a root — a chain child
    already has one source of instances (its parent's completion); a
    second, independent one via an event group would violate the same
    "one source of instances" rule chain tasks already follow. Checked
    at create, at update, **and** again fresh at trigger time.
  - **Scheduling** (follow-up user request): `EventGroup` gained
    `schedule_recurrence` (`"daily"`/`"weekly"`/`None` — a plain
    `String(10)`, not a Postgres enum, so adding/dropping a choice
    later never needs its own migration dance; `"monthly"` deliberately
    not offered, since there's no "sometime this month" concept that
    makes sense for an immediate-creation trigger), `schedule_weekdays`
    (0=Monday..6=Sunday, only for weekly), `schedule_hour` (UTC, same
    convention as `HouseholdSettings.nudge_hour`). A new hourly
    `household_service.scheduler._event_group_tick` calls
    `crud.run_scheduled_event_groups_if_due`, which checks every
    scheduled group against a pure, independently unit-tested predicate
    (`crud._event_group_due` — `household/backend/tests/
    test_event_group_schedule.py`, 9 cases): an **exact** hour match,
    not `>=` (mirrors `run_scheduled_nudge_if_due`'s own reasoning —
    `>=` would fire the instant a schedule whose hour already passed
    today gets saved, and fire a whole backlog of missed hours after
    downtime instead of the one tick actually due), and "already ran
    today" checks for ANY `EventGroupRun` today, manual or scheduled —
    triggering "Dinner" by hand earlier the same day correctly
    suppresses tonight's automatic one rather than producing a second
    Dinner. One group's `ValueError` (e.g. a root went inactive since
    the group was saved) is caught and rolled back per-group, not
    left to abort every other group checked in the same tick.
    `trigger_event_group`'s `user` param is now `HouseholdUser | None`
    (`None` for a scheduled auto-trigger — there's no human actor for
    that), which made `TodoItem.created_by_id`/`EventGroupRun
    .triggered_by_id` both need to become nullable (new migration
    `0b83dc22261d`, on top of the `created_at`/… one from the base
    feature — never folded into that already-applied one, per
    `CLAUDE.md`'s "never edit an applied migration"). A scheduled
    trigger's notification can't reuse `notify_todo_assigned`'s "X
    asked you to" wording (no requester), so it gets its own body
    naming the group instead. **Caveat, not fixed**: a daily-scheduled
    group's todos stack on top of yesterday's if those are still open
    — no de-duplication against an already-open, not-yet-completed
    instance from a previous trigger.
  - `_todo_query()` eager-loads `TodoItem.event_group_run ->
    EventGroupRun.event_group` (needed by `TodoOut.event_group_name`);
    manually audited all 9 `TodoOut.from_model()` call sites to confirm
    each either sources from that query, only partially refreshes
    already-loaded relationships, or has a guaranteed-null
    `event_group_run_id` — avoiding a repeat of the lazy-load-outside-
    a-session (`MissingGreenlet`) class of bug.
  - **Caught my own bug before it shipped**: a first draft of the
    create/update helper (`_add_event_group_members`) computed the
    root/exclusion id sets correctly but never actually called
    `db.add(...)` — the group's membership would have saved as
    permanently empty. Caught re-reading the function, not by testing;
    fixed by making it take `db` explicitly and actually construct +
    add each `EventGroupTask`/`EventGroupExclusion` row.
  - New routes: `POST /event-groups/preview` (declared before
    `/event-groups/{group_id}` — same "literal route before dynamic"
    ordering this codebase already uses for storage's `/items/bulk*`),
    `GET`/`POST /event-groups`, `GET`/`PATCH`/`DELETE
    /event-groups/{group_id}`, `POST /event-groups/{group_id}/trigger`.
    Gated `can_read`/`can_write`, not admin-only — same as chain links.
  - Verified live against the running dev backend using the user's own
    "Dinner" example end to end: preview output structurally matches the
    example; group creation persists roots/exclusions correctly; trigger
    creates one todo per root, fairly split across two different
    eligible users; completing a root todo fires its own chain children,
    with the excluded one ("Empty dishwasher") still created but
    correctly left untagged; two separate triggers of the same group
    produce two independently-tagged runs; a chain-child or inactive
    task as a root is rejected at both save and trigger time; deleting
    the group leaves its todos in place, just ungrouped (cascade-then-
    `SET NULL`). Test fixtures cleaned up afterward. The scheduling
    follow-up was separately verified live, inside the running
    container, by calling `run_scheduled_event_groups_if_due` directly
    with an injected `now`: a daily group scheduled for 18:00 UTC fired
    at `now=18:00` (created its todo, fairly assigned, `created_by_id`
    correctly null, tagged with a fresh `EventGroupRun`, and wrote a
    "New scheduled task" in-app `Notification` for the assignee), and a
    second call with the same `now` correctly triggered nothing (today
    already had a run). Test fixtures cleaned up afterward.
- ✅ **1.2.0 follow-up: chain tasks spawn at parent creation, not
  completion.** User request, explicit: "Tasks should appear not only
  after finishing the pre chained task but should already be created
  on task creation." A real reversal of 1.1.0's original design (see
  that entry above) — the user also specified two constraints up
  front, both implemented exactly as asked: "Reassignment only changes
  the reassigned task without touching the chain task" and "if the
  parent task gets cancelled the chain task gets deleted with it (add
  a separate confirmation warning)."
  - New `crud._spawn_chain_children_on_creation(db, *, parent_todo,
    event_group_run_id=None)` — the creation-time sibling of the
    existing `_spawn_chain_children` (completion-time). Both now share
    a common tail, `_spawn_one_chain_child`, factored out specifically
    so the two paths can't quietly drift apart on the actual
    TodoItem-building logic; they only differ in what `anchor_user_id`
    resolves to (whoever completed the parent, vs. whoever the parent
    is CURRENTLY assigned to) and what gets stamped for idempotency
    (`spawned_by_entry_id` vs. the new `spawned_by_todo_id`).
  - Called from `create_todo` (a manually-posted "from task" todo) and
    from `trigger_event_group`, for every root, right AFTER the
    group's batch balance pass finalizes each root's `assigned_to_id`
    — a same_user child's anchor, or a different_user child's
    exclusion, has to be the root's FINAL assignee, not an
    intermediate unassigned one. `EventGroupTriggerResult.todos` now
    includes the spawned children too, not just the roots, so the
    trigger toast's count is accurate.
  - New `TodoItem.spawned_by_todo_id` (self-FK, `ON DELETE CASCADE` —
    the only FK on this model that cascades instead of `SET NULL`,
    since a pre-spawned child only exists as a forecast of its parent
    happening; hard-deleting the parent takes it with it) with its own
    `uq_todo_chain_spawn_by_todo` unique constraint (new migration
    `91f748ff9d57`, on top of the scheduling one — never folded
    together, per `CLAUDE.md`'s "never edit an applied migration").
    Both unique constraints (the older entry-keyed one, this new
    todo-keyed one) can be null at once for an ordinary todo, but never
    both set for the same row — exactly one spawn mechanism per child.
  - New `TodoItem.chain_spawn_handled` (default false) — set true on
    the PARENT the instant creation-time spawning runs for it, whether
    it actually spawned anything or the poster explicitly opted out.
    `complete_todo` checks this before falling back to the old
    completion-time `_spawn_chain_children` call, so a todo that
    already got its children at creation never gets a second set.
    Deliberately defaults false so a todo from before this change
    (`chain_spawn_handled` still false, no `spawned_by_todo_id` row
    exists for it) still falls back to spawning at completion exactly
    like it always did — this round doesn't retroactively touch
    anything already in flight.
  - **Reassignment never touches an already-spawned child** — this
    needed no new code at all, just discipline about NOT adding any:
    `reassign_todo`, `claim_todo`, and `accept_takeover_request` are
    completely unchanged. A same_user child's assignee is decided once,
    at the moment both it and its parent exist, and never re-derived
    afterward.
  - **Cancelling deletes still-open chain children** (`crud.
    cancel_todo`): `DELETE FROM todo_items WHERE spawned_by_todo_id =
    :id AND status = 'open'`, added right alongside the existing
    pending-takeover cleanup. Deliberately scoped to OPEN children
    only — one someone's already completed keeps standing on its own
    merit (cancelling the parent afterward shouldn't claw back real
    work), and one already cancelled on its own is left exactly as is.
    New `GET /todos/{id}/chain-children` (`crud.list_chain_children`)
    lets the frontend name them in a confirmation before this happens,
    rather than deleting silently.
  - **The checkbox** ("Also create its chain task(s) now," board.js's
    New Todo form): `TodoCreate.spawn_chain_children` (default true).
    False "deactivates" it for that one todo specifically and
    permanently — `create_todo` sets `chain_spawn_handled = true`
    either way, so unchecking it isn't just a delay, `complete_todo`
    will never spawn it later either. Per the user's explicit framing
    ("Adding/Removing chain tasks will only be possible from the tasks
    view"), there's no equivalent control on event groups — only
    which chain descendants get the group's TAG is adjustable there
    (the pre-existing `EventGroupExclusion`), not whether they're
    created at all.
  - **Notification wording**: a creation-time spawn gets its own body
    ("New chain task" / `After "{parent}": {child}"`) rather than
    reusing `notify_todo_assigned`'s "X asked you to" — nobody asked
    for this, it's an automatic side effect of the parent now existing.
    Unlike the completion-time path (which never notifies a same_user
    pick, since that's the person who just acted), a creation-time
    same_user pick IS notified — the anchor is whoever the parent
    happens to be assigned to, not necessarily whoever's online right
    now doing something.
  - **Scope, stated rather than assumed**: only `TodoItem`-creating
    paths (`create_todo`, `trigger_event_group`) spawn at creation. A
    `Task` completed directly from Home — a daily standing chore, or a
    weekly/monthly one via its balancer-assigned `TaskAssignment`,
    neither of which is ever a `TodoItem` — has no "creation" moment to
    hook a spawn into, so `complete_task` still spawns at completion,
    unchanged. This inconsistency (board-posted chain tasks appear
    immediately; recurring-task-driven ones still appear on
    completion) was flagged to the user rather than silently decided
    either way.
  - Verified live against the running backend: a same_user chain
    posted "from task" spawned its child immediately, assigned to the
    SAME person as the parent; a different_user one spawned assigned
    to someone else entirely (excluding the parent's assignee);
    reassigning the parent to a third person left the already-spawned
    child's assignee untouched; completing the parent afterward did
    NOT spawn a second child; the opt-out checkbox (`spawn_chain_
    children: false`) correctly produced zero children, and completing
    that parent afterward still didn't spawn one; `GET /todos/{id}
    /chain-children` correctly listed an open child before cancelling,
    and cancelling correctly deleted it; a SEPARATE run confirmed a
    child already completed before its parent was cancelled survived
    the cancel untouched; triggering an event group with both a
    same_user and a different_user root-chain pair correctly spawned
    all 4 todos (2 roots + 2 children) in the one trigger, each with
    the right assignee and all 4 tagged with the new `EventGroupRun`.
    Test fixtures cleaned up afterward.
- ✅ **1.2.0 follow-up: bulk-delete an event group run, and a scheduled
  overdue cleanup — both real hard deletes.** User requests: "Board:
  Ability to bulk delete event group -> Warning message shows which
  tasks will get deleted" and "Option in Admin panel to delete overdue
  taks after a set amount of days."
  - **"Delete" has to mean delete.** A soft `cancel_todo`-style status
    change would leave the rows visible again under the
    Cancelled/All filters — not what either request asked for. Both
    features hard-delete via a new shared `crud._hard_delete_todos
    (db, todo_ids)`.
  - **Why a shared helper was necessary, not just convenient**:
    `TodoItem.spawned_by_todo_id`'s `ON DELETE CASCADE` doesn't look at
    status — deleting an open parent would otherwise also wipe out a
    child that's already completed (and earned real points) or already
    cancelled on its own. `_hard_delete_todos` first nulls
    `spawned_by_todo_id` on any NON-open child of the ids being
    deleted (the same "stays, just loses the why pointer" treatment
    `chain_link_id`'s own `SET NULL` already gets elsewhere), then
    deletes. `delete_todo` (the pre-existing single-item route) now
    routes through this too, not just the two new features — it had
    the exact same latent gap before this.
  - **The warning has to match reality exactly, so it's computed on
    the server, not guessed from the frontend's already-loaded
    `todosCache`.** `crud._event_group_run_cleanup_candidates(db,
    run_id)` is every todo a bulk delete of one run would consider:
    todos actually tagged with the run, PLUS any chain descendant
    spawned by one of those that ISN'T tagged (excluded from the
    group's own tag via `EventGroupExclusion` — still part of "this
    event" for a bulk delete, even though it never showed up clustered
    or badged for it). A naive `todosCache.filter(run_id)` on the
    frontend would have silently missed exactly that excluded
    descendant. `event_group_run_delete_preview` (dry run) and
    `delete_event_group_run_todos` (the real thing) share this same
    candidate computation, so the two can never disagree about what's
    affected — new `GET`/`POST /event-group-runs/{run_id}/delete-
    preview`/`delete`, both returning the same `EventGroupRunCleanup`
    shape (`to_delete`/`to_keep`, each a list of `TodoStubOut`).
  - **Overdue cleanup**: new `HouseholdSettings.overdue_delete_after_
    days` (`None` default = off, migration `e8639b5f66da`, on top of
    the chain-tasks-at-creation one — never folded together). A new
    hourly `_overdue_cleanup_tick` calls `crud.
    run_scheduled_overdue_cleanup`, which hard-deletes (via the same
    shared helper, so a completed chain child of an overdue parent is
    spared the same way) any still-open todo whose `due_date` is more
    than the configured number of days in the past — "overdue" defined
    exactly the way the Board's own due-date badge already does
    (`util.js`'s `dueBadge`: `due_date < today`, UTC-anchored). No
    "already ran today" bookkeeping needed, unlike the nudge/event-
    group ticks — the delete query is naturally idempotent.
  - Verified live against the running backend: built a parent with a
    same_user child (excluded from an event group's tag) and a
    different_user child (tagged), triggered the group, completed the
    excluded child, then called the delete-preview — it correctly
    listed the parent and the tagged child as `to_delete` and the
    completed (untagged!) child as `to_keep`; the real delete matched
    exactly, and the kept child's own `PointsEntry` (confirmed via
    `GET /points/recent`) survived completely intact, `todo_item_id`
    still pointing at the surviving row. For overdue cleanup: backdated
    a dedicated test fixture 30 days via raw SQL inside the running
    container (the API can't backdate — `due_in_days` must be `>= 0`),
    temporarily set `overdue_delete_after_days=10` through the real
    admin endpoint, ran the cleanup with an explicit `today` so the
    test wasn't racing the real clock, and confirmed it deleted only
    the 30-days-overdue fixture while leaving a real pre-existing
    1-day-overdue row (already in this dev database, not mine) alone
    — then immediately turned the setting back off. Test fixtures
    cleaned up afterward.
- ✅ **1.2.0 follow-up: a household-configurable timezone for the two
  "at this hour" schedule pickers.** User report: "Time for time
  scheduled event groups is in UTC -> Admin setting for Timezone."
  - New `HouseholdSettings.timezone` (`String(64)`, `NOT NULL`, default
    `"UTC"` — migration `7a2baea5f6dc`). Validated against the real
    IANA database with `ZoneInfo(v)` in `HouseholdSettingsUpdate`'s own
    field validator (422 on an unrecognized name), not a hand-maintained
    allow-list.
  - `crud._event_group_due` gained a `tz: str = "UTC"` keyword-only
    param — converts `now` to that zone (`now.astimezone(ZoneInfo(tz))`)
    before reading `.hour`/`.weekday()`, instead of assuming `now` is
    already the right clock to read directly. Defaults to `"UTC"`
    specifically so every pre-existing call/test that doesn't pass it
    keeps its exact old behavior unchanged — confirmed live: all 9
    pre-existing tests still pass with zero edits.
  - `run_scheduled_event_groups_if_due`'s "already ran today" window
    is now the household's own LOCAL calendar day (not UTC's) —
    computed as that local day's midnight-to-midnight span in its own
    zone, then converted to UTC for the actual query bounds. This
    stays correct across a DST transition (that local day is 23 or 25
    hours long in UTC terms; converting the local boundaries captures
    exactly that span, not a naive flat 24h window).
  - **`run_scheduled_nudge_if_due`/`send_weekly_nudge` got the full
    same treatment**, not just a label change — this wasn't explicitly
    asked for, but leaving the nudge schedule in raw UTC right next to
    the now-fixed Event Group one, on the exact same Admin panel page,
    would have been a confusing inconsistency I chose not to ship.
    Both the weekday/hour check AND the `last_nudge_sent_week` dedup
    stamp now derive from the same local-time `now` — stamping from a
    DIFFERENT basis than the check would risk a double-send or a
    skipped week right around a local midnight that falls on the other
    side of the UTC day boundary; keeping both on one shared local
    `now` avoids that by construction, not by coincidence.
  - **DST edge case, documented rather than solved**: on a spring-
    forward day, a schedule set for the local hour that gets skipped
    entirely (e.g. `02:00` in a zone that jumps straight to `03:00`)
    simply never matches that one day — there's no such local time to
    compare against. Noted in `_event_group_due`'s own docstring.
  - Added 5 new unit tests to the existing 9 in `test_event_group_
    schedule.py` (41 → 46 passing overall): a default-tz regression
    guard, Europe/Berlin firing correctly in both CEST (+2) and CET
    (+1) for the same wall-clock hour, and — the one that actually
    proves this isn't just a fixed-offset shift — a weekday-crossover
    case where 2026-10-06 03:00 UTC (a Tuesday in raw UTC) is still
    Monday evening in `America/Los_Angeles`, and a Monday-only schedule
    correctly fires there while a Tuesday-only one correctly doesn't.
  - Verified live against the running backend end to end, not just in
    tests: set the household timezone to `Europe/Berlin` through the
    real `PUT /settings`, created a daily Event Group scheduled for
    `18`, and called `run_scheduled_event_groups_if_due` directly
    inside the running container — it fired at `now=16:00 UTC`
    (=18:00 CEST) and correctly did NOT fire at raw `18:00 UTC`
    (=20:00 CEST) on either that same day or a fresh day with no prior
    run, proving the hour conversion itself rather than just the
    dedup. A second call at the hour it DID fire on produced nothing
    (already ran that local day). Reset the timezone back to `UTC` and
    cleaned up all test fixtures (the group, its task, both triggered
    todos) afterward.

- ✅ **Always-assign (pinned) tasks.** *(Single-owner design as originally shipped — superseded by the group-pin round near the top of this file: `Task.pinned_user_id` is now `Task.pinned_users`, any number of people, not just one. The mechanics below — bypassing the fairness pool, `correct_pins()`, admin-only gating, chain-child inertness — all still apply, just scoped to "whichever eligible member of the group is fairest" instead of "this one person."* `Task.pinned_user_id` (migration `141c12efdcbb`, named FK constraint `fk_tasks_pinned_user_id_household_users`, `ON DELETE SET NULL` — applied and round-tripped cleanly) — a standing household agreement ("Alex always does the bathroom"), opting a weekly/monthly task out of the auto-balancer's fairness pool entirely rather than merely biasing it. Implemented as pure functions in `balancing.py`, not a crud-level special case, specifically so `test_balancing.py` covers it the same way as everything else (11 new tests): `CandidateTask`/`CandidateTodo.pinned_user_id` makes `balance()` hand the item straight to its owner — bypassing both the fairness pick AND the per-run cap, since a pin was never a "new fairness-allocated item" to begin with — or leave it unassigned if they're not currently eligible (**deliberately** not handed to anyone else just because the pinned person is on break; that's the whole point of pinning, a decision explicitly flagged rather than silently made). `rebalance()` skips any `PullableAssignment` with `pinned=True` unconditionally. A third pure function, `correct_pins()`, handles an EXISTING assignment held by the wrong person (the pin was just set, or changed, after this period's sweep already ran) — moves it back, gated on `has_progress` and `already_reassigned` (the SAME `TaskAssignment.reassigned_at` column both `rebalance()`'s own pull AND `crud.accept_takeover_request`'s consent-based move stamp). `crud.run_balancing` runs `correct_pins()` first, then threads `pinned_user_id` through the normal `candidate_tasks`/`balance()` call for the sweep, then sets `pinned=` on every `PullableAssignment` for the rebalance pass. Also covers `run_balancing`'s unclaimed-board-todo sweep (`CandidateTodo.pinned_user_id` resolved from a todo's own `source_task_id` via one small targeted query) and `trigger_event_group`'s batch balance (resolved from each root's own task, paired back to its spawned todo via `zip()` since both lists are built in lockstep) — NOT `_assign_chain_todo_now` or `claim_todo` (deliberately out of scope; see CLAUDE.md's own entry for the full reasoning on both). Auto-cleared to `None` by `crud.update_task` the moment recurrence becomes `daily` (same pattern `weekdays` already gets); naturally inert (not auto-cleared, since chain-child status is dynamic, not a stored column) for a chain-child task, via the sweep's pre-existing `excluded_chain_child_ids` filter. **Admin-only to set or change** — `main.create_task`/`patch_task` check `"pinned_user_id" in data.model_fields_set` (not `is not None`, so explicit `null` can actually clear an existing pin — unlike every other `TaskUpdate` field) and the value actually changed before requiring `user.role == "admin"`; every other task field stays an ordinary `can_write` edit. `crud._validate_pinned_user` rejects an unknown or viewer-role pinned user (400) — a viewer can never complete anything, so pinning one would leave the task permanently stuck. `HouseholdUserOut` gained a `role` field (previously visible only for the CURRENT user via their own decoded JWT, never for anyone else) specifically so the frontend's pinned-owner picker can exclude viewers client-side the same way the backend already would reject one — not secret, household members already know each other's roles. Frontend: Tasks page's task-edit modal gained an "Always assign to" select (visible to everyone, enabled only for `isAdmin()`, hidden when recurrence is Daily or the task `is_chain_child`), and the task list row gained an `"Always: {name}"` badge. The save payload always includes `pinned_user_id` (explicit `null` for "No one"), since the PATCH route's clearing logic needs the field present in the request, not just non-null. **Live-verified end to end** (CDP-driven headless Chromium, three throwaway local accounts: one admin, two user-role): an admin-created task pinned to A landed on A via a real balancer run even though the fairness math alone would have picked differently; a non-admin's attempt to repin it got a 403, while the SAME non-admin editing an unrelated field with the pin left untouched succeeded normally; A requested a takeover to B, B accepted, and — the exact bug an advisor review caught before this was called done — running the balancer AGAIN afterward did **not** silently move it back to the pinned owner, confirming `already_reassigned`'s shared-column reasoning actually holds up live, not just in the unit tests; a second pinned task with its owner on break came back from a real balancer run correctly unassigned, not handed to the other eligible user; and a real Event Group trigger with that same task as its one root assigned the spawned todo straight to the pinned owner. Before this round's own fixtures were created, `HouseholdSettings.default_language` was found back at `"de"` despite being restored to `"en"` at the end of the i18n round above — cause not tracked down (not this round's own code; `Task.pinned_user_id` never touches it), just reset to `"en"` again before proceeding. All three throwaway accounts and every test task/event-group/run from this round were cleaned up afterward.
- ✅ **Manual (non-repeating) tasks, and pinning extended to every recurrence.** `Recurrence.manual` — no automatic occurrence at all; the only way an instance is created is a deliberate action (an Event Group trigger, a chain spawn, or the Board's "From task" picker). `crud.complete_task` originally rejected completing one directly with a 409 and no `force` override (unlike the chain-child rejection beside it); a later round lifted that specifically for Home's direct-completion path on explicit user request ("allow manual completion of manual tasks from the home screen... even if they aren't assigned to an event group or chain") — a `manual` task with no event-group/chain instance of its own would otherwise be permanently uncompletable from Home. The event-group/chain-spawned-todo completion path (`complete_todo`) is unaffected either way, since it never called `complete_task` to begin with. **`Task.recurrence` converted from a Postgres enum to a plain `String`** (migration `a74f9c9fa5ed`, hand-written — autogenerate omitted the `USING recurrence::text` cast and left a now-invalid enum-typed default in place; the generated file needed the default dropped first, the cast added, the default reset to plain `'daily'`, and the orphaned `task_recurrence` type dropped, in that order) — same precedent `EventGroup.schedule_recurrence` already set, trading one `ALTER TYPE ... ADD VALUE` migration now for never needing that dance again. `Recurrence` stayed a normal Python `(str, Enum)`, so no `crud.py` comparison code needed to change; empirically verified live (a scratch write through the real async ORM, not just reasoned about) that this doesn't hit the Python 3.11+ `str(enum_member)` formatting change some other mixed-in str enums fall into — the stored value really is `"weekly"`, never `"Recurrence.weekly"`. **Caught in review, not live**: the sweep's old `Task.recurrence != Recurrence.daily` filter would have let `manual` through, and `_task_period`'s weekly-or-else-monthly fallback would have then auto-swept a REAL `TaskAssignment` for every `manual` task once a month — exactly the "gets automatically created" behavior this recurrence exists to not have. Fixed with an explicit `Task.recurrence.in_([Recurrence.weekly, Recurrence.monthly])` allow-list. Pinning (see the entry above) was originally weekly/monthly-only, with `daily` auto-cleared — that restriction is now lifted on explicit request: a pin on a `daily`/`manual` task shows as a badge and still routes any todo CREATED from that task to the pinned person (the exact same `CandidateTodo.pinned_user_id` path a weekly/monthly task's own spawned todos already used — no new code needed for this half), but does not restrict who can tap "complete" on a `daily` task from Home; offered as a follow-up in this round's report rather than built. `home.js` originally filtered `manual` tasks out of its own "All tasks" list client-side — a later round reversed this on explicit user request ("Manual tasks should appear in Home All tasks"), since direct Home completion (above) needs them visible there too; the Board/Event-Group-root/chain-link pickers still reuse the same unfiltered `GET /tasks` endpoint, now for the same reason rather than a different one. Board's New Todo form now prefills "Request from" with a picked task's pinned owner, if assignable — convenience only, since left on "Anyone" it still reaches them eventually via the sweep, just with a visible `CLAIM_WINDOW` delay that otherwise looks broken. **Live-verified end to end**: a manual task created via the API; still returned by `GET /tasks` (for the pickers) but absent from Home's rendered list and present on the Tasks page and the Board's "From task" picker (checked by reading actual rendered DOM text, not just the API response); direct completion returned 409; a real balancer run created no `TaskAssignment` for it; pinning it then triggering an Event Group with it as the one root assigned the spawned todo straight to the pinned person, and completing THAT todo (not the task) succeeded normally; a daily task created with a pin kept it through a daily→weekly→daily recurrence round-trip. Also this round: reworded the Tasks page's German "Event Groups" info box (the previous wording used "Ein Tipp," the noun for a piece of advice, where "Ein Antippen"/"tippen" — tapping — was meant; also corrected to a proper closing „…" quote instead of a plain `"` within that one string) and removed the now-redundant description paragraphs under the Admin panel's "Timezone" and "Default language for new users" headings (both self-explanatory from their own heading + control). **Flagged, not fixed**: the straight-`"`-as-closing-quote mismatch found in that one string is systemic across `de.js` and `household_service/i18n.py` — every other German string with embedded quotes has the same issue (proper „ opening, plain `"` instead of „…" closing) — left alone everywhere else since only the one string was actually asked to be reworded; a dedicated typography pass across both files is its own, separate task. Cleaned up all test fixtures afterward; `HouseholdSettings.default_language` checked again at the end and found unchanged (`"en"`, as left at the start of this round) — the mystery reset noted in the entry above has not recurred.
- ✅ **Multi-language support (English/German), backend half.** `household_service/i18n.py` — a flat `dict[str, dict[Lang, str]]` plus `t(lang, key, **params) -> str`, English-fallback for a present-but-missing language, `KeyError` for a genuinely unknown key. Two call sites, each with its own "whose language" rule (documented in the module's own docstring): all 8 `crud._notify()` call sites (chain-task spawn, chore request, reassign, takeover requested/responded, weekly nudge, new report, scheduled-event-group creation) render in the RECIPIENT's `HouseholdUser.preferred_language`; `reports.py`'s PDF generation renders in the household's shared `HouseholdSettings.default_language` instead, including German-idiomatic date (`06.10.2026`) and decimal-comma (`12,50 EUR`) formatting via new `_fmt_date`/`_fmt_datetime`/`_fmt_amount` helpers — not just string lookups. `HouseholdUser.preferred_language` (`String(5)`, default `"en"`) and `HouseholdSettings.default_language` (same type/default) added via migration `59982065edd0` — both plain non-FK columns with `server_default`, applied and round-tripped (`upgrade` → `downgrade` → `upgrade` → `alembic check`) cleanly on the first attempt, no FK-naming fix-up needed this time. `crud.get_or_create_household_user` seeds a brand-new row's `preferred_language` from the admin-configured `default_language` at creation time only — changing the admin default afterward is deliberately **not retroactive** (same reasoning as every other per-user default this service has). New `PATCH /me/language` route, `can_read`-gated (not `can_write` like the broader `PATCH /me`) so a viewer can set their own language even though they can't touch `display_name`/`on_break`. `household/backend/tests/test_i18n.py` (5 tests): every key has both languages, no empty translations, `{param}` placeholders match between `en`/`de` for every key (a mistyped placeholder in just one language would otherwise only surface as a live `KeyError` for that language's recipients), substitution correctness, and the unknown-language fallback chain. Caught and fixed by an advisor review before this was called done: a `chain_task.body` German string that read as "parent already done" when chain children now spawn at the parent's CREATION, not completion (see "Chained tasks" above) — reworded to the same neutral "After: X" framing English already used. Smoke-tested `generate_report_pdf` directly (English, German, and the empty-rows/no-rate branch) against a scratch `REPORTS_DIR` outside the container, all three render without error. Live-verified end to end against the running backend+frontend together — see the frontend entry below for the full verification narrative (both halves were verified in the same pass, logged-in as real throwaway accounts, not just unit tests).

- ✅ **NFC tags — tap a sticker to complete a task** (2026-12-16, not yet live-deployed). `NfcTag` (`nfc_tags`: random `code` from `secrets.token_urlsafe(9)`, unique-indexed; `task_id` FK `ON DELETE CASCADE`; optional `label`; migration `b5e2c7a91d04`, hand-written since no stack was running, then applied from scratch on a throwaway Postgres and `alembic check`-clean). A tag only stores the URL `{origin}/nfc/{code}`, so any phone opens the app on tap with nothing installed beyond the PWA. Random code rather than the task id, so a lost/misused sticker can be revoked without touching the task; several tags per task allowed. Routes: `GET`/`POST /tasks/{id}/nfc-tags`, `DELETE /nfc-tags/{id}` (all `can_admin`), `GET /nfc/{code}` (`can_read`, resolves to the task), `POST /nfc/{code}/complete` (`can_write`; a POST on purpose so a link preview/prefetch can never log anything). `crud.complete_via_nfc` resolution order: (1) swallow a repeat by the same user for the same task within `NFC_DEDUP_WINDOW` (45s — NFC readers commonly fire twice) and return the earlier entry with `duplicate: true`, skipped when an override is being sent; (2) an open Board todo representing the task (`source_task_id`, or `chain_link.child_task_id` for a chain child) that's assigned to the tapper, or unassigned and not excluding them, gets completed via `complete_todo` — without this a tap would double-count the occurrence and leave the todo open, and a chain-child task ("Empty dishwasher") couldn't be tapped at all; (3) otherwise `complete_task`, same as Home's button. Refusals come back as 409 with a structured `detail` (`code`: `inactive`/`chain_child`/`daily_cap`, plus `done_today` and `held_by` — the name of whoever holds an open todo for it, if someone else does) so the tap screen can offer the same informed overrides Home has (`force`/`force_daily_cap` on `NfcCompleteRequest`). **`DELETE /points/{id}` now also undoes a todo completion**, but only the caller's own (400 otherwise, even for an admin): `crud.delete_points_entry` puts the TodoItem back to `open` and clears `completed_by`/`completed_at` (a takeover request `complete_todo` cancelled is not restored). Built for the tap screen's Undo; Stats' Recent-activity trash button still only shows for task-sourced entries. **Verified** with an httpx/ASGI script against that throwaway database (21 checks, roles enforced): non-admin tag creation 403, viewer tap 403, unknown/deleted code 404, plain tap, duplicate read, daily cap 409 + override, task undo, chain child without a todo → `chain_child`, with the todo held by someone else → `chain_child` + `held_by`, holder's tap completes the todo (`kind: todo`), a non-completer can't undo it, the completer's undo reopens it, and tags cascade away with their task.
- ✅ **NFC tags offer several tasks + admin-panel tag editor** (2026-12-16, not yet live-deployed). `NfcTag.task_id` moved into a `nfc_tag_tasks` join table (`tag_id`/`task_id` composite PK, both `ON DELETE CASCADE`, plus `position` for the admin's order; migration `c3017b207e80` — autogenerated, then hand-edited to backfill every existing tag's task as position 0 before dropping the column; downgrade keeps each tag's first task and deletes tags with none). Tested on a throwaway Postgres holding two pre-existing tags: upgrade → downgrade → upgrade, then `alembic check` clean; also applied to the dev database. Deleting a task now only removes it from the tags offering it; a tag left with no tasks stays (its sticker URL still resolves) and says so. `NfcTag.label` is the tag's name — required by the API (`NfcTagIn`/`NfcTagUpdate`), still nullable in the DB for older unnamed tags. Routes replaced: `GET`/`POST /nfc-tags`, `PATCH /nfc-tags/{id}` (rename and/or replace `task_ids`, order kept, duplicates dropped, max `crud.NFC_TAG_MAX_TASKS` = 20; **`code` is never changed by an edit**, so already-written stickers keep working), `DELETE /nfc-tags/{id}` — all `can_admin`; the per-task `/tasks/{id}/nfc-tags` routes are gone. `GET /nfc/{code}` now returns `{label, tasks: [...]}`. `POST /nfc/{code}/complete` takes an optional `task_id`: required (400) when the tag offers several tasks, and must be one the tag offers (404 otherwise — a tag's code can't be used to complete arbitrary tasks); a tag with no tasks is 400. `crud.complete_via_nfc` now takes the `Task` instead of the tag; its logic (dedup per user+task, todo preference, 409 codes) is unchanged. **Verified** with the same httpx/ASGI script, extended to 39 checks (all pass): the original single-task flow plus multi-task create (deduped + ordered), blank name / no tasks / unknown task rejected, multi-task resolve, missing `task_id` → 400, foreign `task_id` → 404, completing two different tasks from one tag, non-admin list/edit → 403, edit keeps the code and replaces/reorders tasks, rename-only keeps tasks, a removed task is no longer completable, a deleted task drops out of the tag, and a tag whose last task was deleted resolves with no tasks.

## Household service — frontend

- ✅ Self-service removal of your own completions in Stats' "Recent
  activity": `DELETE /points/{entry_id}` is now `can_write` instead of
  `can_admin`. An admin can still remove anyone's entry; any other user
  only their own (403 otherwise). Still only for a direct task
  completion (`source == task`); a todo completion stays non-removable
  for the same reason as before. `stats.js` shows the trash button on
  your own rows (all rows for an admin), with its own confirm text for
  your own entry, and refreshes the heatmap afterward too. Not tested
  against a live stack yet.
- ✅ Undoing a direct completion now also removes the chain todos it
  posted that are still open (`crud.delete_points_entry`, via
  `_hard_delete_todos`). Before, `spawned_by_entry_id` (`ON DELETE SET
  NULL`) left them on the Board, and completing the task again posted a
  second set beside them. Matters more now that any user can undo their
  own. A chain todo someone already completed or cancelled is kept.
  Verified against a throwaway migrated database (old code: open child
  left behind; new code: open child gone, completed one kept, re-
  completion posts exactly one fresh set). Both confirm texts mention it.
- ✅ Mobile review fixes (checked in the browser at 320/360/390px and on
  desktop):
  - Route changes reset scroll to the top (a page used to open at the
    previous page's offset — e.g. Settings halfway down after Stats).
  - Route changes close any open sheet (`router.js`'s
    `closeOpenOverlays()`, by clicking its backdrop so its own cleanup
    runs). The phone's back gesture used to change the page underneath
    while the sheet stayed open on top. The router marks these closes
    (`data-closed-by-route`), so the New Task wizard keeps its draft
    for them — only a deliberate X/backdrop tap discards it (checked in
    the browser). Trade-off: with `history.scrollRestoration =
    "manual"`, going back also lands at the top of the page, not where
    you were.
  - Notification panel: "Nothing new" only when the whole panel is
    empty; it used to sit above a list of unread notifications whenever
    there were no takeover requests. The takeover section has its own
    heading when it has rows (`notif.takeover_requests`).
  - Home no longer scrolls sideways at 320px (`.search-bar` and its
    input get `min-width: 0`).
  - Sheets: sticky header (title/close button stay visible on long
    steps of the task wizard), and the page behind an open sheet no
    longer scrolls.
  - Board: "by {name}" stays on one line (ellipsis + full-text
    `title`) instead of breaking after "by".
  - Edit task's chain-tasks explanation (`tasks.chain_tasks_desc`, en
    and de) described the old completion-time spawning only; now says
    chain tasks are posted when a todo is created, or on completion for
    a task completed directly from Home.
- ✅ Board's blue event group chip no longer wraps its text inside the
  pill when there's room: `.list-row-meta > .badge` is
  `flex-shrink: 0; white-space: nowrap`, so a chip moves to the next
  line whole if it has to. The event badge also uses `.badge-truncate`,
  so a name longer than the whole row gets an ellipsis.
- ✅ Built on the same vanilla HTML/CSS/JS conventions as
  `storage/frontend` — `css/tokens.css` is kept in lockstep (same
  black-and-white palette, dark theme, spacing/radius/shadow tokens),
  plus a new monochrome `--heat-0..4` scale for the activity heatmap so
  it stays within the b&w design rather than introducing a new hue.
  `js/auth.js`, `theme.js`, `toast.js`, `confirmDialog.js`, `main.js`
  are carried over unchanged; `api.js` is the same pattern minus the
  image-blob helpers (no photos in this domain).
- ✅ Six path-routed pages (`#/...` switched to clean `/...` URLs — see
  the storage-frontend entry above): **Home** (your points this week + weekly
  goal progress, an "Assigned to you" section covering both recurring
  Task assignments and assigned Board todos, full task list with
  one-tap complete/search/select-to-bulk-complete, category filters —
  there is deliberately no separate "Today" list: it only ever
  duplicated entries from the full task list one scroll up, with no
  behavior of its own, so it was removed rather than kept as
  a redundant filtered view), **Board** (the todo board —
  post/complete/cancel one-off requests, optionally directed at someone;
  the "New todo" modal's "From task" field is a popup picker, not a
  native `<select>` — see "Mobile-friendly picker dialogs" below — so
  posting an existing recurring task as a one-off board request doesn't
  mean retyping its title/description/points by hand; picking one
  prefills those three fields, still editable, and still creates a
  plain `TodoItem` with no link back to the `Task` row, matching the
  board's "one-off, decoupled from the recurring schedule" design),
  **Stats** (leaderboard by
  all-time/this-week/**last week** (a closed, final range)/month, with
  the EUR-equivalent shown next to each total when an admin has set a
  rate; a GitHub-style activity heatmap — weekday labels fixed outside
  the horizontally-scrolling grid and all 7 shown, not GitHub's
  Mon/Wed/Fri — household-wide/just-me toggle, recent-activity feed),
  **Tasks** (category + task management: points, a Daily/Weekly/Monthly
  "Repeats" picker — replaces the old "only on specific weekdays"
  checkbox, with the weekday grid now only shown for Weekly — and
  ramp-up bonus config), **Settings** (break-mode toggle, a
  push-notification toggle, read-only weekly goal, theme, account,
  logout — reached via a topbar icon now, not the bottom nav),
  **Admin** (`/admin`, admin-only: editable weekly points goal, a
  currency picker (EUR/USD/GBP/CHF/SEK/NOK/DKK/PLN/CZK/JPY/CAD/AUD) +
  conversion rate, a "send weekly reminder now" button plus an optional
  automatic weekly-reminder schedule (weekday + UTC hour, off by
  default) with a "last sent" readout, a "Run balancer now" button with
  a per-user result summary (new task/todo counts, expected points,
  leftover-unassigned counts), and generate/list/download PDF reports).
- ✅ Balancing tool, frontend side: Home gained an "Assigned to you"
  section (above Today) listing your current weekly/monthly task
  assignments with their period range, and every task row in Today/All
  tasks shows an "Assigned to you"/"Assigned to {name}" badge when one
  exists — both read `GET /assignments`. Home's Today filter now also
  correctly excludes `monthly` tasks (previously `!t.weekdays` would
  have shown them every day, same bug a daily task's missing `weekdays`
  would trigger). Board gained a Claim button (raised-hand icon) on any
  open, unassigned todo — `POST /todos/{id}/claim` — right next to
  complete/cancel; already-assigned/requested todos don't show it.
- ✅ Role gating mirrors storage's UX-only client-side pattern: viewers
  get every page read-only (no FABs, no select/complete/edit controls);
  the backend independently enforces the same rule. The weekly points
  goal goes one step further and is the one place this app actually
  distinguishes `admin` from `user` (both client-side — the Settings
  page only shows the Admin panel link to admins, and the router
  redirects a non-admin away from `/admin` — **and** server-side —
  `PUT /settings` now requires the `admin` role, not just `can_write`).
- ✅ Bottom nav is 4 tabs (Home/Board/Stats/Tasks); Settings moved to a
  gear icon in the topbar so the bar doesn't get cramped on narrow
  screens. Admin has no nav entry of its own — reached only via the
  link on Settings (admins) or `/admin` directly.
- ✅ Activity heatmap: weekday labels are a fixed column outside the
  horizontally-scrolling grid (previously they scrolled away with it —
  now they don't), and the grid opens pre-scrolled to the current day
  instead of the oldest one.
- ✅ Checked, not a bug: Stats' "Recent activity" was already properly
  limited, both ends — `stats.js` requests `GET /points/recent?limit=20`
  and the route caps `limit` itself (`ge=1, le=100`, default 20), so it
  was never loading every `PointsEntry` regardless of what the frontend
  asked for. Verified against the live backend's real data (55 rows at
  the time): no `limit` param and `limit=20` both correctly return 20;
  `limit=100` (the max) returns all 55, proving the cap tracks the
  requested count rather than coincidentally equaling it; `limit=500`
  (over the server's own bound) 422s instead of silently clamping — the
  backend enforces its own cap independent of whatever the frontend
  happens to send.
- 🐛 Fixed the leaderboard's period toggle (`#period-segmented`: All
  time/This week/Last week/Month) visibly colliding with the
  "Leaderboard" title on a narrow phone — 4 buttons with longer labels
  than any other segmented control in the app (vs. Activity's 2-button
  Household/Just me, which already fit) don't fit beside the title on
  one line. `.section-heading` gained `flex-wrap: wrap` generally
  (harmless for anything that already fits — it only kicks in when
  content doesn't), and `#period-segmented` specifically goes full-width
  with evenly-stretched buttons below the title on mobile, reverting to
  the normal compact inline-pill look everything else uses once there's
  room (`min-width: 560px`, the same breakpoint value already used
  elsewhere in this file). This is a pure CSS/layout change with no
  real browser available in this environment to confirm the pixel
  result — reasoned through standard, well-defined flexbox behavior
  (an explicit `width: 100%` on a flex item forces it onto its own line
  in a wrapping row container) rather than visually verified; worth a
  quick look on an actual phone.
- ✅ Web Push: `sw.js` (push + notificationclick only — no offline
  caching, that's the separate unbuilt PWA-installability item) plus
  `js/push.js` (subscribe/unsubscribe, wraps the VAPID public key fetch
  and `PushManager`). Settings has a notification toggle per device;
  degrades to a plain "not supported" message in browsers without the
  Push API rather than erroring. `nginx.conf` serves `sw.js` as
  `no-cache` specifically (everything else is long-cached) so an
  updated service worker is picked up promptly.
- ✅ `docker-compose.yml` gained a `household-frontend` service (same
  shape as `storage-frontend`, behind the `household` profile);
  `household/frontend/README.md` covers the Caddy wiring and notes this
  is a **separate origin** from storage's frontend, so it needs adding
  as an extra Redirect URI on the same Authentik provider.
- ✅ Functionally tested end-to-end against the live stack with a
  jsdom-based harness (real DOM, real click events, real HTTP calls to
  the running auth/household containers) rather than just read —
  covered: today/all-tasks completion incl. ramp-up bonus, multi-select
  bulk complete, todo board complete, leaderboard + heatmap + recent
  feed rendering, task/category edit-modal round-trip, break-mode
  toggle, the admin-only weekly-goal flow (403 for `user`/200 for
  `admin` at the API, admin-page save round-trip, link/route visibility
  by role), the `/admin` router redirect, and viewer-role control
  hiding on every page. No real browser was available in this
  environment to eyeball it visually — functionally verified, not
  visually (heatmap auto-scroll-to-today in particular: the code path
  is exercised, but jsdom has no real layout engine, so the actual
  visual scroll position is unverified).
- 🐛 Fixed loading skeletons flashing on fast (typical, local-network)
  responses across every page in this frontend — same fix/rationale as
  storage's own entry above, `showSkeletonAfterDelay(root, html,
  delayMs = 200)`, here added once to the shared `util.js` (not
  duplicated per file, this frontend's existing convention for anything
  more than a one-line helper) and imported wherever a loader shows a
  skeleton: Home (stat cards — now built empty in the initial template
  and filled in by `loadStats` itself rather than inline HTML, same
  reasoning as the fix below applies to a first-paint skeleton as much
  as a reload one — "Assigned to you", the task list), Board (the todo
  list), Admin (all four settings sections), Settings (break mode, push
  notifications, the read-only household-settings row), Tasks (the task
  list), and Stats (the leaderboard, recent activity). A response faster
  than the delay cancels the pending timer before it ever fires, so
  nothing renders at all; a genuinely slow one still shows the skeleton,
  just not from the first instant. Verified with a mocked jsdom pass
  (the helper in isolation, plus Home's stat cards end-to-end for both a
  fast response that never shows a skeleton and a deliberately slow one
  that does, then clears correctly once real content arrives).
- ✅ **Installable to homescreen** (PROJECT_SPEC.md — the one spec item
  that had never been built). New `manifest.json` (`name`/`short_name`,
  `start_url: "/home"`, `display: "standalone"`, `background_color`/
  `theme_color` matching the app's white default theme) plus a new
  `icons/` directory: 192×192 and 512×512 PNGs (`purpose: "any"`), a
  separate 512×512 `purpose: "maskable"` variant with extra padding so
  the glyph stays inside the safe zone when an OS crops it to a circle
  or squircle, and a 180×180 `apple-touch-icon.png` (iOS ignores the
  Web App Manifest's own icons entirely and needs its own `<link
  rel="apple-touch-icon">` plus `apple-mobile-web-app-*` meta tags to
  behave like an installed app rather than a bookmarked Safari tab —
  all added to `index.html`). Icon art: a bold white checkmark on the
  app's `--color-text` near-black, generated from a small master SVG
  (shipped alongside the PNGs in `icons/` for future edits) via
  `rsvg-convert` — deliberately a single bold glyph rather than a
  literal copy of the thin-stroke `checklist` UI icon, since a 2px
  stroke turns to mush at a 48px home-screen size. No offline
  caching/fetch handler added to `sw.js` — PROJECT_SPEC.md scopes this
  feature to installability only ("not necessarily full offline
  support"), and the existing push-only service worker already
  satisfies Chrome's installability requirement of having one
  registered at all.
  `Dockerfile` copies `manifest.json` and `icons/` into the image;
  no `nginx.conf` change needed — `.json` is already in nginx's
  default `mime.types` (serves as `application/json` out of the box)
  and `.png` already matches the existing image-caching regex
  location. Verified live: rebuilt the container, curled
  `manifest.json` and all four icon files (200, correct content-types,
  correct pixel dimensions), and — able to go further than every
  earlier "no real browser available" disclosure in this file, since a
  headless Chromium turned out to be available in this environment —
  loaded the real page in headless Chromium at a 390px phone width and
  took an actual screenshot, confirming the login page renders
  correctly rather than just passing a jsdom-mocked assertion.
- 🐛 **Fixed (1.0.3): a renamed Authentik group left the renamed-to admin
  stuck on `viewer` client-side**, even though the backend was already
  authorizing them correctly. Root cause: `js/auth.js`'s
  `ROLE_FROM_GROUPS` was a hardcoded mirror of the generic default
  group names, shipped alongside 1.0.1's admin-editable backend mapping
  but never made to read it — so saving a custom `admin_group` through
  the panel updated the backend (verified correct: an admin-only route
  called directly with the same bearer token returned 200) but left
  this frontend constant untouched, silently falling through to
  `"viewer"` for any group name it didn't recognize. Worse than a
  cosmetic mislabel: the router's `/admin` guard reads
  `getCurrentUserInfo()` too, so this actively blocked the real admin
  from ever reaching the Admin panel through the UI, not just showing
  them a wrong badge.
  - **Diagnosed on a real production deployment**, not reproduced
    locally first: confirmed the configured `admin_group` and the
    actual Authentik group name matched exactly (`GET
    /authentik-config` vs. Authentik's own Groups page), confirmed
    group *membership* was correct too, then had the user decode their
    own live token in the browser console
    (`JSON.parse(atob(localStorage.getItem("hs_token").split(".")[1]...))`)
    — `svc-household-system-admins` was sitting right there in
    `groups`, ruling out every config-side explanation. The decisive
    check: calling an admin-only route directly from the browser
    console with that same stored token (`fetch("/api/household/reports",
    {headers: {Authorization: "Bearer " + localStorage.getItem("hs_token")}})`)
    returned 200 — proving the backend was correct and isolating the
    bug to the frontend's own role display/routing.
  - **Fix**: `getCurrentUserInfo()` now reads a module-level
    `groupRoleConfig` (same `admin_group`/`user_group`/`viewer_group`
    shape, and the same fixed admin > user > viewer precedence, as
    `shared.auth._role_from_groups` — previously this frontend copy
    used "whichever recognized group the token lists first," an
    accident of the old hardcoded dict's lookup order, not a real
    design). A new `warmGroupRoleMap()` fetches the real values from
    the same `/authentik-config` this file's `getAuthentikConfig()`
    already calls for the OIDC flow, and updates that module-level
    config on success. Deliberately starts at the old generic defaults
    (safe fallback before the first fetch resolves or if it fails) and
    is called from `main.js`'s `boot()` **without `await`** — an
    unreachable auth service must not delay the very first render, the
    same principle behind every other network call in `auth.js` (see
    `fetchWithTimeout`'s own comment) — so it self-corrects within the
    same page load once the fetch resolves rather than blocking
    startup. The brief window before it resolves only matters for
    role-gated UI a user couldn't reach that fast anyway (reaching
    `/admin` needs at least one more navigation/render cycle).
  - **Verified with a real reproduction of the exact bug**, not just
    code review: a jsdom test imported the actual, unmodified
    `auth.js` from both frontends, stored a fake-but-decodable token
    carrying `groups: ["svc-household-system-admins"]` (mirroring the
    real token's custom, non-default group name), and asserted
    `getCurrentUserInfo().role` was `"viewer"` *before*
    `warmGroupRoleMap()` resolved — reproducing the live bug exactly —
    then `"admin"` immediately after, on the same token, with no other
    change. Ran against both frontends' copies (kept byte-identical,
    the established convention). Hit an unrelated jsdom/Node version
    incompatibility in this environment (`atob`/`btoa` throwing on
    valid input) while building the test harness — worked around with
    a `Buffer`-based polyfill in the test only; not a real app bug,
    the actual app runs these in a real browser, already verified
    separately via headless-Chromium screenshots earlier this session.
- ✅ **1.1.0: Chained-tasks UI.** The Tasks page's edit-task modal grew a
  "Chain tasks" section (existing-task edit only — a link needs a real
  parent id) listing that task's chain links with a remove button, plus
  an add control (a select of eligible child tasks — excludes itself,
  anything already linked to it, and any task that's already someone
  else's chain child, to keep the obvious cycle case out of the picker
  entirely rather than relying on the backend's 400) and a same/
  different-person select. A task that's someone else's chain child
  shows a "Chained" badge in the Tasks list. Home's "Assigned to you"
  and the Board both label a chain-spawned todo "After: {parent task
  name}" instead of the generic "From the board" (`TodoOut
  .chain_parent_task_name`). Completing a task now also refreshes
  "Assigned to you" on Home (`afterTaskCompletion` now calls
  `refreshMyTodos`/`renderAssignedToYou`, not just the stats/task-list
  refresh it already did) — without this, a same-person chain spawn
  wouldn't show up there until an unrelated reload. Verified against
  the live dev stack with Playwright + the system's actual Chromium
  binary (not a mocked DOM): created a parent/child task pair, added a
  chain link through the real modal, confirmed the child picked up the
  "Chained" badge after a reload, completed the parent, and confirmed
  the spawned todo appeared on the Board with the correct "After: …"
  label and assignee, with zero console/page errors throughout. Test
  tasks/todos cleaned up afterward.
- ✅ **1.1.0: On-break hiding, admin reassign, takeover requests UI.**
  - Every "assign this to someone" picker (Board's "Request from" on a
    new todo, the new admin reassign modal, the new "ask someone to
    take over" modal) filters out on-break users client-side
    (`assignableUsers()` in board.js, inlined in home.js) — the
    backend's `_check_assignable` is still the real enforcement, this
    is just so the option isn't offered in the first place. The user
    list backing these pickers is now force-refetched each time one of
    these opens (`loadUsers(true)`) rather than the page-load-cached
    list the Board already had — break status changes often enough
    that a stale cache would show someone who's since gone on break.
  - Board rows gained an admin-only reassign button (the new `swap`
    icon) next to claim/cancel/complete, gated on
    `getCurrentUserInfo().role === "admin"` the same way Tasks/Admin
    already gate admin-only controls — opens a small picker, posts to
    `POST /todos/{id}/reassign`.
  - Home gained a "Takeover requests" section above "Assigned to you"
    (hidden entirely when there are none pending) listing incoming
    requests with Accept/Decline. Every row in "Assigned to you" — both
    the recurring-assignment rows and the board-todo rows — now renders
    either an "ask someone to take over" button or, if one's already
    pending, an "Asked {target}" badge with a cancel control
    (`takeoverControls()`, shared by both row shapes since both post to
    their own `/todos/{id}/takeover-requests` or `/assignments/{id}
    /takeover-requests`). A completion/claim/accept doesn't leave stale
    pending-request state on screen — every action that changes this
    state refetches both the assignment/todo lists and the takeover
    lists together (`afterTakeoverAction`).
  - Verified in a real headless Chromium session end to end: admin asks
    uitest2 to take over a board todo → "Asked uitest2" badge appears
    on admin's own "Assigned to you" row → uitest2 sees it under
    "Takeover requests" on their own Home → accepts → item moves to
    their "Assigned to you" → admin reassigns it back via the Board's
    new button. Zero console/page errors throughout. Test fixtures
    cleaned up afterward.
  - **Follow-up, same 1.1.0 — user feedback: "can't really tell the
    difference" between reassign and a takeover request, and couldn't
    ask for one from the Board at all.** Three fixes:
    - The reassign icon (`icons.swap`) and the ask-to-take-over icon
      got visually separated — ask now uses a new `icons.send` (paper
      plane) instead of also being `swap` — plus explicit tooltips:
      reassign says "moves it instantly, no approval needed"; ask says
      "they'll need to accept before it moves."
    - The Board now offers "ask to take over" too, not just admin
      reassign — on any open row the viewer currently holds
      (`todo.assigned_to.id === me.id`), writable or admin alike. This
      needed the Board to start tracking who "me" is at all
      (`meCache`, fetched via `/me` alongside the todo list) and to
      fetch outgoing requests the same way Home does, so a pending ask
      shows the same "Asked {target} [cancel]" state there too.
    - Extracted the actual modal + pending/cancel row-builder (previously
      duplicated between home.js's `takeoverControls`/`openTakeoverModal`
      and the new Board code) into a shared `household/frontend/js
      /takeover.js` (`takeoverControl()`, `outgoingRequestFor()`) — both
      pages now import the same implementation instead of drifting.
    - Verified live (mobile viewport, Playwright): the Board row for an
      item admin holds shows both the send and swap icons with the
      expected tooltip text; asking from the Board opens the same modal
      Home uses. Zero console errors.
- ✅ **1.1.0 follow-up: mobile-friendly chain-task picker.** User
  feedback: the chain-link "pick a child task" native `<select>` would
  flood with every task in the household on a real-sized list. Fixed by
  reusing board.js's existing task-picker popup (search box + category
  chips + scrollable list) instead of a native dropdown — extracted it
  out of board.js into a shared `household/frontend/js/taskPicker.js`
  (`openTaskPickerModal()`, parameterized with an optional `customOption`
  row so board.js's "Custom (one-off)" escape hatch still works, and an
  optional `title`/`emptyMessage`), so it's no longer board.js-only.
  Tasks.js's chain-link section now opens this picker from a button
  instead of a `<select id="chain-child-select">`. Verified live at a
  390px mobile viewport with Playwright and 15+ candidate tasks: the
  picker opens, search narrows the list, category chips filter it,
  picking a task sets the add button's target and label, and adding
  the link works end to end — zero console errors. (While debugging an
  apparent search-filter miss during this verification, traced it to a
  stale test assumption, not a real bug — a task that an *earlier* test
  run in the same session had already linked as a chain child was
  correctly excluded from the picker's candidate list; re-tested
  against an unlinked task and confirmed search filtering narrows the
  list exactly as expected.) Test fixtures cleaned up afterward.
- 🐛 **Fixed: picking a chain task and pressing Save silently didn't
  chain it.** User report: "I select the task to be chained and press
  save → No result, task stays unchained." Root cause was a UX trap the
  mobile-picker refactor above introduced: picking a task in the popup
  only staged it (set a label, enabled a separate "Add chain task"
  button) — it didn't persist anything. A user who pressed the Edit
  Task modal's main **Save** button afterward, reasonably assuming the
  pick was already part of the form state being saved, got no chain
  link and no error, since Save only ever persisted the task's own
  fields. Fixed by collapsing pick-and-add into one action — picking a
  task in `taskPicker.js`'s popup now immediately posts the chain link
  and refreshes the list, with no separate confirm step to forget.
  Verified live: picked a task, pressed **only** the main Save button
  (not any chain-specific control, reproducing the reported flow
  exactly) — the link was already attached, and survived a full page
  reload. Test fixtures cleaned up afterward.
- ✅ **1.1.0 follow-up: notification inbox.** A bell icon next to
  Settings in the topbar (`household/frontend/index.html`, wired from
  `household/frontend/js/notifications.js`) — a persistent, checkable
  inbox on top of the one-shot Web Push notifications this app already
  sent. Currently surfaces incoming takeover requests (the only
  notification kind that exists so far), each **actionable right from
  the panel** — Accept/Decline without navigating to Home. A numeric
  badge (polled every 30s, plus refreshed immediately after any
  takeover action anywhere in the app) shows the pending count, capped
  at "9+". Hidden entirely for a viewer (and before login) — a viewer
  can never be a takeover request's target (`crud._validate_takeover_
  target`), so their inbox is structurally always empty.
  - `api.get()` gained an optional `options` passthrough (previously
    `post`/`put` had it, `get` didn't) so the 30s poll can pass
    `{silent: true}` and not toast a "network error" on every
    transient hiccup, the way an interactive action correctly does.
  - **Local login doesn't reload the page** (`navigate("/home")`, not a
    real browser navigation — unlike the Authentik redirect flow,
    which does), so the one-time `initNotificationInbox()` call from
    `main.js`'s `boot()` can't just check "is this a writable user" once
    at startup and be done — at boot time, before login, nobody's
    logged in yet. Fixed by having `refreshNotificationBadge()` (not
    just the one-time init) re-check role on every call, including
    every poll tick, so the bell self-corrects within 30s of a login
    either way; `login.js` also calls it directly right after a
    successful local login so it doesn't have to wait that long.
  - Verified live: badge shows the correct count for a real pending
    request, the panel lists it with the requester's name, Accept from
    the panel moves the item and clears both the panel and the badge,
    and the bell stays hidden for a viewer-role token. Zero console
    errors. Test fixtures cleaned up afterward.
- ✅ **1.1.0 follow-up: confirm-and-override completing a chain-child
  task directly.** User request, after clarifying between three
  readings of the ask (completing directly / editing its schedule /
  chaining it twice — the user picked the first): tapping Complete on a
  task that's someone's chain child used to be a flat, unexplained 409.
  Now Home shows a confirm dialog naming which task(s) chain it (new
  `GET /tasks/{id}/chain-parents`, the reverse of chain-links — backed
  by a new `crud.list_chain_parents`/`ChainParentOut`) and asks "Complete
  it directly anyway?"; confirming sends `TaskCompleteRequest.force:
  true`, which is the only thing `crud.complete_task`'s existing
  chain-child check now accepts as a bypass (`if is_chain_child and not
  force: raise ...`) — every other rule (the `times_per_day` cap,
  ramp-up bonus, chain-spawning the task's own children) still applies
  exactly as normal. Home's task rows also gained the same "Chained"
  badge the Tasks admin page already had, so this is visible before
  tapping Complete, not just after. Deliberately does **not** auto-
  cancel any already-spawned, still-open todo for the same chain link —
  with `times_per_day` > 1 or multiple same-day parent completions,
  more than one could legitimately still be outstanding, and guessing
  which one(s) to cancel risks losing a real occurrence; the person
  confirming the dialog is making the same kind of judgment call
  `times_per_day` already leaves to them. Verified live: the dialog
  shows the exact expected parent name; Cancel leaves the task
  untouched; confirming awards points and marks it "Done today"; the
  raw API confirms a force:false request still 409s and force:true
  succeeds. Test fixtures cleaned up afterward.
- 🐛 **Fixed: `.hidden = true/false` on a `.btn`-classed element didn't
  actually hide it.** Found while verifying the chain-link "add"
  button's new disabled state (below), then confirmed the SAME bug had
  already shipped last round in the notification bell's viewer-hiding
  (`#notif-bell`) without being caught — the earlier test only checked
  `getAttribute("hidden") !== null`, which confirms the IDL
  property/attribute was set, not that the element was actually
  invisible. Root cause: the browser's built-in `[hidden] { display:
  none }` rule and `.btn { display: inline-flex }` have equal CSS
  specificity, and `.btn`'s rule comes later in the stylesheet, so it
  wins the cascade — the `hidden` attribute ends up present in the DOM
  but has no visual effect on anything with a `.btn`-family class. This
  codebase already has a `.hidden { display: none !important; }` class
  (`base.css`) for exactly this, used elsewhere via
  `classList.toggle("hidden", ...)` (e.g. login.js's form toggle) — the
  bell and the chain-notice button just weren't using it. Fixed both
  (`notifications.js`'s `refreshNotificationBadge`, `tasks.js`'s
  `renderCappedNotice`) to use the class instead of the native
  attribute; `index.html`'s `#notif-bell`/`#notif-badge` now start with
  `class="... hidden"` rather than a `hidden` attribute, so the
  default/pre-JS state is correctly invisible too. Verified live with
  `isVisible()` (not just attribute presence) this time: a viewer-role
  token on a chrome-visible page (not the login page, which would have
  hidden the whole topbar and masked the bug) now actually hides the
  bell; an admin token still shows it; the chain-notice button is
  actually hidden, not just attribute-flagged.
- 🐛 **Fixed: an admin reassign (and several other events) never showed
  up in the notification bell.** User report: "Notification about new
  admin assignment don't show up in the notifications window." Root
  cause wasn't a bug in the reassign code itself — the bell's "Takeover
  requests" panel only ever read `TakeoverRequest` rows; every OTHER
  notification-worthy event (admin reassign, a new chore request, a
  takeover request's response, the weekly nudge, a new report) only
  ever fired a one-shot Web Push, which silently no-ops with no
  subscription, a denied permission prompt, or a browser that lost it —
  invisible with nothing in the UI to show for it. Fixed by making the
  in-app record the primary thing, not an afterthought of push: new
  `Notification` table/migration (`household_user_id`, `title`, `body`,
  `url`, `created_at`, `read_at`) and a single `crud._notify()` that
  every notify_* function now goes through — it always creates the
  in-app row, then attempts push as a best-effort bonus, returning the
  push-specific success count for the one caller (`send_weekly_nudge`)
  that tracks delivery stats separately. New routes: `GET
  /notifications` (`unread_only`/`limit`), `POST /notifications/{id}
  /read`, `POST /notifications/read-all` (ownership-checked — a 404 if
  the notification isn't yours, not someone else's to mark read). The
  bell's badge count is now incoming-takeover-requests + unread-
  notifications combined; the panel grew a "Recent" section below the
  existing takeover-requests one, each entry dismissible (mark read) or
  tappable (navigates to its `url` and closes the panel).
  - **Found and fixed a second, more serious bug while verifying this**:
    `pywebpush`'s `webpush()` call had no timeout, and the underlying
    `requests.post()` it wraps has none by default either — a single
    slow or unreachable push endpoint could hang the call, and
    everything awaiting it (an admin's `/todos/{id}/reassign` request,
    specifically, since that awaits `notify_todo_reassigned`
    synchronously), for however long the OS-level TCP timeout happens
    to be. Not hypothetical: reproduced live at **2+ minutes** hung on
    a real stale subscription in a sandboxed dev environment with
    restricted container network egress. Fixed with an explicit
    `timeout=10` on the `webpush()` call in `push.py`'s `_send_one` —
    a slow subscription now fails fast (caught by the existing generic
    exception handler, same as any other delivery failure) instead of
    blocking an unrelated request indefinitely.
  - Verified live: reassigning a todo to a fresh user with no push
    subscription now completes instantly and the recipient's `GET
    /notifications` shows the "Task reassigned to you" entry — the
    exact case the user reported as missing. Also verified: a
    read notification drops out of `unread_only=true` but stays in the
    full list; another user can't mark your notification read (404);
    the bell badge count and panel update live in a real browser
    session (dismiss clears the badge). Test fixtures cleaned up
    afterward.
- ✅ **1.1.0 follow-up: calendar view on the Tasks page.** A List/
  Calendar toggle (chip-row, same pattern as Board's status filter)
  next to the "Tasks" heading. The calendar is a standard month grid
  (prev/next navigation, `Intl.DateTimeFormat` for the month/year
  label, today's cell outlined) showing every **weekly** task on each
  of its scheduled weekdays across the visible month, with every
  **monthly** task called out in a separate "This month:" strip above
  the grid (a monthly task has no specific day of the month to place it
  on). Excludes chain-child tasks (no independent schedule of their
  own) — see the 1.2.0 follow-up directly below for daily tasks, which
  this originally also excluded. The grid's column order
  respects the admin-configured week start (`GET /settings`'s
  `week_start_weekday`), same rotation math as Stats' activity heatmap
  (`(weekday - weekStart + 7) % 7`) — kept independent of that module
  rather than importing it, since this is a one-off month grid, not a
  scrolling year of days, and the padding logic differs (leading *and*
  trailing blanks to complete the last week, not just leading). Minimal
  new CSS (`.cal-grid`/`.cal-day`/`.cal-day-task`/`.cal-daylabels`).
  Verified live: October 2026 showed the configured weekly task on
  exactly 13 cells (4 Mondays + 4 Wednesdays + 5 Fridays, matching that
  month's actual calendar — the weekday-math a manual check would
  easily get subtly wrong), the monthly task only in the summary strip,
  the daily task nowhere on the grid, today's cell visibly outlined,
  and prev/next navigation working, all with zero console errors. Test
  fixtures cleaned up afterward.
- ✅ **1.2.0 follow-up: daily tasks now show on the calendar.** User
  report: "Tasks set to daily don't show up in calendar as scheduled."
  The exclusion above was deliberate at the time (a daily task's own
  docstring already explains it's "on every cell by definition"), but
  that reasoning didn't match what the user actually wanted — seeing a
  task they set to Daily show up as scheduled somewhere on this page.
  Now shown on **every** day cell, styled with a new `.cal-day-task-
  daily` class (reduced opacity, italic) so a weekly task — the one
  actually scheduled for that specific day — still reads as the more
  notable entry at a glance. Chain-child tasks are still excluded
  regardless of recurrence. Verified live at phone width: 31 non-empty
  day cells in October 2026, 62 daily-task entries (2 daily tasks × 31
  days), zero console errors.
- ✅ **1.2.0: Event Groups UI.** Tasks page gained an "Event
  Groups" section below Categories/Tasks: a list of saved groups
  (viewer-visible, read-only), each writable user's row carrying a
  one-tap trigger button. The create/edit modal avoids the exact
  "dropdown floods with too many tasks" complaint that drove the
  chain-link picker's redesign — root tasks are added the same way a
  chain child is (the existing `openTaskPickerModal` search+category
  popup, picking = adding immediately), shown afterward as removable
  chips, not a native multi-select or a wall of checkboxes.
  - **Live preview inside the modal**: every root add/remove calls
    `POST /event-groups/preview` and re-renders the full list — each
    root plain, each chain descendant with its own checkbox (checked =
    grouped) labelled "After: {root}". A request-sequence counter
    discards a stale response if a fast double-click fires two preview
    calls back to back. Checkboxes are keyed by `task_id`, not list
    position: the one-level chain cap still allows the same task to be
    chained from two different roots in one group, so two checkboxes
    can represent the same real task — toggling either one syncs both,
    since they're the same `EventGroupExclusion` row. On save, any
    exclusion the most recent preview response didn't confirm still
    exists gets dropped, so a stale exclusion can't silently reappear
    if that same task is chained again later under a different link.
  - **A saved root can go stale** (deactivated, or chained under
    another task, since the group was last saved) — shown as a dimmed,
    flagged chip ("⚠", tooltip explaining it'll be removed) rather than
    either silently vanishing or letting Save 400 against
    `crud._validate_event_group_roots`. Dropped from the payload
    automatically, never sent.
  - **Trigger confirmation shows the full tree before anything is
    created** — the user's explicit ask ("Shows all tasks that will be
    created by the group in an overview before creation"). Re-fetches
    `POST /event-groups/preview` fresh (not the group's last-saved
    shape) right before showing the confirm modal, marking every row
    both by timing ("Created now" for a root, "After: {root}" for a
    descendant — a descendant isn't created until its root is actually
    completed) and by grouping ("Grouped"/"Not grouped"). `showConfirmDialog`
    only takes a plain string, so this needed its own small modal
    rather than that shared one.
  - **Board**: a "Group by event" toggle chip, sharing the same row as
    the Open/Completed/Cancelled/All status chips (moved there in a
    1.2.0 follow-up — see below; originally its own row underneath),
    localStorage-persisted per viewer and wrapped in try/catch, default
    on, clusters open/completed todos sharing an `event_group_run_id`
    under a header naming the group and the trigger date (e.g. "Dinner
    — Oct 6"). A header is inserted once, the first time a run's id is
    seen in the list's existing order — a chain descendant tagged with
    the same run usually spawns later (after its root is completed) and
    so lands far below with no second header of its own. Every todo row
    still carries a small "Dinner"-style badge regardless of the toggle
    (`todosCache` is kept so toggling re-renders instantly, no refetch),
    since a row can end up far from its header, and there's no header
    at all when the toggle is off.
  - New CSS: `.list-group-header` (Board's cluster header),
    `.eg-preview-row`/`.eg-preview-descendant` (the preview rows in both
    the create modal and the trigger-confirm modal).
  - **1.2.0 follow-up: schedule UI.** The create/edit modal gained a
    "Also trigger this automatically" checkbox revealing a Repeats
    select (Every day / Specific weekdays — mirrors the Task modal's
    own recurrence UI, including reusing its `.weekday-pill` picker)
    and an "At (UTC)" hour select, labelled and laid out the same way
    the Admin panel's weekly-nudge schedule already is. Each saved
    group's list row shows a badge summarizing its schedule (e.g. "Tue
    Thu · 09:00 UTC") when one is set. Verified live: enabling a weekly
    schedule, picking Tue/Thu at 09:00, saving, and reopening the same
    group round-tripped every field correctly (checkbox, recurrence,
    both weekday pills, hour), with the list row's badge matching.
  - **1.2.0 follow-up: "Group by event" moved onto the status row.**
    User feedback: it read as an odd extra row below
    Open/Completed/Cancelled/All. Moved into the same `#status-chips`
    chip-row. This meant three existing selectors needed scoping to
    `.chip[data-status]` specifically, or they'd also catch the new
    chip: the status click handler (would have set `state.status =
    undefined` and cleared every status chip's active state when the
    toggle was clicked), its own active-state reset, and
    `openTodoModal`'s post-save reset-to-"Open" line (would have
    silently turned the toggle off every time a todo was posted, since
    `c.dataset.status === "open"` is false for a chip with no
    `data-status` at all). Verified live at 375px width: the row wraps
    onto a second line rather than overflowing (`flex-wrap: wrap`
    already in `.chip-row`), and clicking either the toggle or a status
    chip only ever changes that chip's own active state.
  - **Found and fixed a real, pre-existing bug while verifying the
    above at phone width** — unrelated to Event Groups itself, surfaced
    by filtering the Board to "Completed" during this round's
    verification: `board.js`'s `iHoldIt` (whether to show the
    takeover-ask control on a row) didn't check `todo.status ===
    "open"`, only whether you're the assignee. The `.takeover-slot`
    element it replaces only renders inside the open-only actions
    block, so holding a todo that's since been completed or cancelled
    (nothing clears `assigned_to` on either) crashed `replaceWith()`
    against an element that was never there. Fixed by adding the status
    check to `iHoldIt` itself.
  - Verified in a real headless Chromium session (driven directly over
    the DevTools protocol — Playwright itself isn't installed in this
    sandbox, so the harness talks CDP via Python's `websockets` package
    instead) against the running dev stack, using the user's own Dinner
    example: searched and added both roots through the picker, watched
    the live preview populate with the correct "After: {root}" rows,
    unchecked "Empty dishwasher," saved, opened the trigger-confirm
    modal and confirmed it showed all 5 rows with the correct now/later
    and grouped/not-grouped marks, triggered it, confirmed the Board
    clustered the two created todos under a "EGUI Dinner — Oct 6"
    header, toggled grouping off and confirmed the header disappeared
    while the badges stayed, reloaded and confirmed the toggle's OFF
    state persisted, then logged in as a fresh local viewer account and
    confirmed the section is visible but has no add/trigger controls and
    its rows aren't clickable. Zero console exceptions at every step.
    Test fixtures (tasks, todos, the event group) cleaned up afterward
    via the API; the throwaway local viewer account itself was left in
    place, since the auth service has no delete-user endpoint yet.
- ✅ **1.2.0 follow-up: notification panel flicker fixed.** User
  report: "Notification window closes and reappears for a moment after
  pressing mark all read or x." Root cause: `renderPanelList` cleared
  `#notif-panel-plain` to an empty string and `#notif-panel-takeover`
  to a loading skeleton BEFORE the refetch even started, then refilled
  both once it landed — on a re-render of an already-open panel (every
  call except the very first), that put a real empty/skeleton gap
  between the old content disappearing and the new content appearing.
  Confirmed live by polling the panel's DOM every 20ms through a click
  on "Mark all read": `#notif-panel-plain`'s `innerHTML` length went
  non-zero → 0 → non-zero again within about 90ms — a real, measured
  blank flash, not a guess. Fixed by only doing the initial clear-to-
  skeleton on the panel's true first render (`renderPanelList(overlay,
  { initial: true })`, called only from `openNotificationPanel`); every
  other call now leaves the old content on screen untouched until
  `renderTakeoverSection`/`renderPlainSection` swap it for the new
  content in one atomic step, so there's nothing in between to see.
  Re-verified the same way after the fix: the DOM polling showed the
  list going directly from the old full content to the new full
  content, no zero-length sample in between, across both "Mark all
  read" and the "x" dismiss button. Zero console exceptions.
- ✅ **1.2.0 follow-up: Event Groups can now be triggered from the
  Board, not just the Tasks page.** User request. The New Todo modal's
  footer gained a second button, "Event group…", next to "Post to
  board" — closes that modal and opens a simple pick-one list of saved
  event groups (`eventGroups.js`'s `openEventGroupPickerModal`, no
  search/category filter like `taskPicker.js`, since a household
  realistically has a handful of these, not dozens of tasks), then the
  same trigger-confirmation modal the Tasks page already uses
  (`openTriggerConfirmModal`, now pulled out of `tasks.js` into the new
  shared `eventGroups.js` module rather than duplicated — its unused
  `container` parameter from the original version was dropped in the
  move, and it gained an `onTriggered` callback so board.js can refresh
  the todo list afterward; `tasks.js`'s own call site needs neither).
  Verified live end to end: opened the New Todo modal, clicked "Event
  group…", confirmed that modal closed and the picker opened listing
  the real saved groups, picked one by name, confirmed the trigger
  modal showed the correct preview, confirmed, saw the success toast,
  and confirmed the newly created todo appeared on the Board tagged
  with that group — then separately re-verified the Tasks page's own
  trigger button still works unchanged after the extraction. Zero
  console exceptions either way. Test fixtures cleaned up afterward.
- ✅ **1.2.0 follow-up: Event Groups made easier to find and create.**
  User feedback: "the event group button is hard to find and not well
  placed." It previously sat below the Tasks list (often the longest
  section on the page, so Event Groups needed a scroll past it) with
  only a small icon-only "+" matching Categories' own minor "+" button
  — nothing signaled it as a feature worth noticing. Moved the whole
  section between Categories and Tasks; replaced the icon button with
  a full-width labelled "New event group…" one (keeping the id
  `add-event-group-btn` stable); and turned the empty state from quiet
  muted text into a real call to action (a centered "Create your first
  one" button). The Board's own picker (see the entry above) got the
  same treatment for ITS empty state — "create one on the Tasks page"
  is now an actual button that calls `navigate("/tasks")`, not just
  text naming where to go. Verified live at 375px width: the "Event
  Groups" heading and its new button both measured well within the
  viewport height on page load (no scroll needed), and the button
  still opens the create modal correctly. Zero console exceptions.
- ✅ **1.2.0 follow-up: chain-task UI for the creation-time spawn
  change above.** The New Todo form (board.js) gained a checkbox,
  "Also create its chain task(s) now" (`#t-spawn-chain`, defaults
  checked), shown only when the picked "from task" actually has an
  outgoing chain link (`GET /tasks/{id}/chain-links`, fetched the
  moment a task is picked) — nothing to deactivate otherwise, so the
  field stays hidden. Unchecking it sends `spawn_chain_children: false`
  with the post.
  - **Cancel confirmation now warns by name.** Before showing the
    cancel confirm dialog, board.js calls the new `GET /todos/{id}
    /chain-children`; if it comes back non-empty, the dialog's message
    becomes "Cancel '{title}'? This will also delete its chain
    task(s): {names}." instead of the plain "Cancel '{title}'?" — the
    user explicitly asked for this as "a separate confirmation
    warning," not just a silent cascade delete.
  - **Wording swept clean of the now-false "After" timing claim.**
    Chain descendants used to only ever exist because their parent HAD
    happened, so "After: {parent}" was literally true; now that they
    spawn alongside the parent instead, a todo tagged "After: Set the
    table" can sit open on the board at the same time "Set the table"
    is still open too — reading "after" there would look like a bug,
    not a feature. Every "After: X" badge became "Chained from: X"
    (lineage, not timing) in three places: the Board's own chain badge
    on a todo row (`chain_parent_task_name`), the create/edit Event
    Group modal's live preview (`tasks.js`), and the trigger-confirm
    modal (`eventGroups.js`, shared with the Board's own trigger
    button) — which also now marks every row "Created now" uniformly
    (root AND descendant alike), since both really are created in the
    same trigger now.
  - Verified live in a real headless Chromium session: picking a task
    WITH a chain link correctly revealed the checkbox (hidden
    beforehand and for a task with none); unchecking it and posting
    produced zero chain-spawned todos on the board, confirmed via the
    API; cancelling a parent with an open pre-spawned child showed the
    exact warning text naming the child, and confirming it removed
    BOTH from the board. (Caught two of my own test-script bugs along
    the way, not product bugs — a picker click that landed on the
    wrong row, and a cancel click that landed on the child's own row
    instead of the parent's, both because my selector matched on
    whatever text was ANYWHERE in the row rather than the row's own
    title specifically; the "Chained from: X" text on a child's row
    made this easy to trip over by searching for the parent's name.
    Re-verified correctly once the selectors targeted `.list-row-title`
    exactly.) Zero console exceptions once corrected. Test fixtures
    cleaned up afterward.
- ✅ **1.2.0 follow-up: event-group entry points moved to a secondary
  FAB, Board clusters into real cards, bulk delete, and a chain-task
  preview.** User feedback, several items at once: the Board's event-
  group button "doesn't feel intuitive and is hard to find"; "Group
  Event Views in a new top card instead of just a heading... to make
  them identifiable as an event that belongs together"; "Replace [the
  Tasks page's] add event group button with a button similar to
  [creating something else already on that page]"; "Display in task
  creation view which chain tasks will be created if Also create
  chain tasks is selected"; and the bulk-delete UI for the backend
  entry above.
  - **New `.fab-secondary`** (`components.css`) — a second, smaller
    FAB stacked 68px above the primary one, same accent color (not
    muted) specifically so it reads as an equally real action, not an
    afterthought. Both the Board (`#trigger-event-group-fab`, opens
    the group picker directly — no more detour through the New Todo
    modal, whose footer button is gone entirely now) and the Tasks
    page (`#add-event-group-fab`, replacing last round's full-width
    inline button) use it, specifically because repeated "hard to
    find" feedback on two different placements pointed at the same
    fix: a real, persistent, thumb-reachable button, not a button
    competing for attention inside other UI.
  - A page using two stacked FABs needs the new `.page-dual-fab` class
    too (extra `padding-bottom`) or the primary FAB visually covers
    the last rows once scrolled to the bottom — verified live at
    375px width by actually scrolling to the bottom and comparing the
    true last row's position against both FABs (an initial version of
    this check, done without scrolling first, wrongly flagged a false
    positive — a row still above the fold at the top of the page looked
    "covered" by the fixed-position FAB's own screen coordinates, which
    only means something once you're actually scrolled down).
  - **Tasks-page wording note**: the user's exact phrase was "replace
    [...] with a button similar to group creation," which is genuinely
    ambiguous between "similar to how Categories' own creation button
    looks" (a small heading-icon) and "similar to how Task creation
    works" (the existing FAB) — I read it as the latter, since it's
    consistent with the Board fix the same message explicitly asked
    for, but didn't confirm this before building it. Flagged in the
    report.
  - **Event cards**: new `.event-card`/`.event-card-header`/`.event-
    card-title-group`/`.event-card-title`/`.event-card-date` CSS.
    `board.js`'s `renderTodoList` now pulls EVERY member of a run into
    one card together, regardless of where each one sits in the
    fetched list order — a chain descendant tagged with the same run
    can spawn well after its root and used to land far below it in a
    flat render; now it's inside the same card regardless. The card
    only exists while "group by event" is on — there's nothing to put
    it on when grouping is off, so the bulk-delete button (below) is
    only reachable in grouped view; stated here rather than silently
    decided either way.
  - **Bulk delete UI**: the card header's trash-icon button
    (`eventCard`'s `[data-action="delete-event"]`) calls
    `openDeleteEventModal`, which fetches the real server-side preview
    (`GET /event-group-runs/{run_id}/delete-preview`) and builds the
    confirm dialog's message from it — naming every affected task by
    title, plus a note on how many completed tasks are being kept, if
    any — rather than guessing from `todosCache`. Confirming calls
    `POST /event-group-runs/{run_id}/delete` and refreshes the board.
  - **Chain-task preview**: the New Todo form's "Also create its chain
    task(s) now" checkbox (added last round) now has a line underneath
    naming what it would create ("Will also create: Clear the table"),
    built from the exact same `GET /tasks/{id}/chain-links` fetch that
    already decided whether to show the checkbox at all — no second
    network call. A request-sequence counter guards against picking
    task A then quickly task B before A's own fetch lands, which could
    otherwise show A's chain task names under B's checkbox. The line
    toggles off when the checkbox is unchecked (reinforcing what
    unchecking it actually does) and back on when re-checked.
  - Verified live in a real headless Chromium session at 375px width:
    both FABs render without overlapping each other, the Tasks page's
    FAB opens the create-group modal, the Board's FAB opens the group
    picker directly; an event card renders with the correct title/date
    and a working delete button; the full bulk-delete flow (open →
    server preview → confirm dialog naming the task → confirm → card
    disappears from the board) worked end to end; the chain-task
    preview correctly showed/hid/re-showed the child task name as the
    checkbox was toggled. Zero console exceptions. Test fixtures
    (tasks, an event group, its triggered todos) cleaned up afterward.
- ✅ **1.2.0 follow-up: FAB centering fix, and an admin timezone
  picker.** User reports: "Event group button on Board and Tasks is
  not centered" and "Time for time scheduled event groups is in UTC ->
  Admin setting for Timezone."
  - **FAB centering**: `.fab-secondary`'s `right` was the exact same
    value as `.fab`'s own (`var(--space-5)`), but the two buttons are
    different widths (48px vs. 56px) — right-aligning two different-
    width boxes to the same edge leaves their CENTERS 4px apart, not
    stacked on one vertical axis. Fixed by adding half that 8px
    difference (`+4px`) to `.fab-secondary`'s own `right`. Verified
    live by measuring `(left + right) / 2` for both buttons on both
    the Board and Tasks pages at 375px width — both now report the
    identical center-x (diff of `0`), not just "looks closer."
  - **Timezone picker**: new "Timezone" settings block on the Admin
    panel (`admin.js`'s `loadTimezone`), placed right before
    "Reminders" since that section's own hour picker depends on it.
    Populates a real `<select>` from `Intl.supportedValuesOf
    ("timeZone")` when the browser supports it (with `"UTC"` prepended
    if the browser's own list omits that plain alias — confirmed
    Chrome's does), falling back to a free-text input (still server-
    validated) otherwise. `admin.js`'s `patchSettings` — the single
    shared `PUT /settings` call site, since that route replaces the
    whole settings row — needed `timezone: current.timezone` added to
    its spread-defaults, or every OTHER unrelated Save (goal, nudge,
    overdue) would have silently reset it back to the schema's own
    `"UTC"` default; this is the exact same gap `overdue_delete_after_
    days` had the round before, caught this time before shipping by
    grepping for every `PUT ${HB}/settings` call site up front rather
    than after the fact.
  - Every `"At (UTC)"` label became the real configured zone instead:
    `admin.js`'s nudge-hour label, and both the label and explanatory
    paragraph next to `tasks.js`'s Event Group schedule-hour picker. A
    new module-level `timezoneCache` in `tasks.js` (fetched once per
    page load, alongside categories/tasks) backs both that label and
    the schedule-summary badge on each saved group's own list row
    (e.g. "Tue Thu · 09:00 Europe/Berlin") without a network round
    trip per row.
  - Verified live: set the household timezone to `Europe/Berlin`
    through the real Admin panel UI, confirmed the nudge-hour label
    updated to say so, reset it back to `UTC` through the same UI, and
    confirmed on reload that both the picker's selected value and the
    label text reverted correctly. Zero console exceptions.
- ✅ Alembic set up per service (independent revision histories), using
  the shared `shared/migrations.py` env logic.
- ✅ `shared/entrypoint.sh` runs `alembic upgrade head` before `uvicorn`
  in every container, for all three services.
- ✅ `MIGRATIONS.md` documents the day-to-day workflow and known gotchas
  (renames, NOT NULL additions, Postgres enum handling, pre-deploy
  backup via `pg_dumpall`).
- ✅ **Multi-language support (English/German), frontend half.**
  `js/i18n.js` — `en.js`/`de.js` (421 keys each, hand-verified for exact
  key/placeholder parity with a one-off Node script, since nothing
  enforces this automatically on the frontend the way the backend's
  `test_i18n.py` does) are static ES-module imports, so a locale is
  resolved (localStorage → `navigator.language` → `"en"`) and `<html
  lang>` set before any other module's own top-level code runs. `t(key,
  params)` falls back de → en → the raw key itself (never silently
  blank); a value may be a plain string or a `{one, other}` plural form
  picked via `Intl.PluralRules` against `params.count`.
  `applyStaticTranslations()` handles index.html's own static chrome
  (`data-i18n`/`data-i18n-attr` on the topbar/bottom-nav) once at boot,
  since there's no in-place re-render system for a language change —
  every change-of-language path (Settings' own switcher, and a stale-
  cache mismatch found at boot or right after a local login) ends in
  exactly one `window.location.reload()`, guarded by a `sessionStorage`
  flag so a persistently-disagreeing value can't become a reload loop.
  Every one of the ~17 JS files was swept (`main.js`, `login.js`,
  `settings.js`, `home.js`, `board.js`, `tasks.js`, `stats.js`,
  `admin.js`, `notifications.js`, `takeover.js`, `taskPicker.js`,
  `eventGroups.js`, `confirmDialog.js`, `theme.js`, `push.js`,
  `util.js`) — every `innerHTML`/`textContent` literal, `aria-label`/
  `title`/`placeholder`, `showToast`/`showConfirmDialog` call, and
  thrown `Error` message now goes through `t()`; `util.js`'s
  `WEEKDAY_LABELS()`/`WEEKDAY_NAMES()` became functions (not static
  arrays) returning the current language's weekday names/abbreviations
  — German's natural 2-letter abbreviation (`Mo`, `Di`, ...) vs.
  English's 3-letter one (`Mon`, `Tue`, ...) both flow through the
  exact same `.slice(0, 2)` the heatmap's tight day-label row already
  did, so no special-casing was needed there. One real bug an
  independent audit subagent caught after the first sweep pass: a
  leaderboard "money per point" stat that string-`.replace()`d a
  pluralized task-count string into a todo-count one instead of using
  its own plural key — harmless in English (`task`→`todo`) but would
  have silently mangled German's `Aufgaben`/`Aufgabe` via a partial
  substring match; fixed with its own `common.todo_count` plural key.
  The same audit caught two leftover hardcoded English strings (an
  Authentik-callback-failure toast in `main.js`, and the free-text
  timezone fallback input's "e.g. Europe/Berlin" placeholder in
  `admin.js`) before this was called done.
  Settings gained a "Language" section (native self-names "English"/
  "Deutsch", never run through `t()` — they name the language itself,
  not UI text) that `PATCH /me/language`s then reloads; Admin gained a
  "Default language for new users" block, and `admin.js`'s
  `patchSettings` had to gain `default_language: current.default_
  language` in its spread-defaults — the same gap `timezone`/
  `overdue_delete_after_days` each had their own round before.
  **Live-verified end to end** against the real running stack (CDP-
  driven headless Chromium, not just unit tests): created three
  throwaway local accounts (admin, viewer, user role) via direct SQL
  insert (passlib/bcrypt hash generated inside the real `auth`
  container, so it matches its exact hashing config) since no password
  was known for the pre-existing dev fixtures, logged in as each for
  real. Confirmed: every route (Home, Board, Stats, Tasks, Settings,
  Admin) renders with zero raw/untranslated `t()` keys visible on
  screen in either language (a text-node walk flagging anything
  matching a bare dotted-key pattern); switching language in Settings
  persists server-side (`GET /me` reflects it after reload) and updates
  `<html lang>`; a brand-new account's first `/me` correctly inherited
  the admin-configured `default_language`; saving an unrelated Admin
  setting (the weekly goal) does **not** reset `default_language`
  (the exact `patchSettings` bug class fixed above, regression-tested
  live); a viewer successfully called the `can_read`-gated `PATCH /me/
  language`; and a real chore-request notification created by one
  throwaway account for another rendered in the recipient's own
  German preference end to end (`"Neue Aufgabenanfrage" / "{name}
  bittet dich darum: ..."`), confirming the backend and frontend halves
  agree all the way through a real request. German money/date
  formatting confirmed correct too (`38,00 €` vs. `€38.00`,
  `06.10.2026` vs. `06 Oct 2026`). All three throwaway accounts, the
  one test todo created, and the admin-default-language change were
  deleted/reverted afterward — confirmed the household/auth databases
  match their exact pre-test row counts and values.
  **Two deliberate, documented gaps**, flagged rather than silently
  decided: backend `ValueError`/`HTTPException` `detail` messages stay
  English-only (would need real error codes to translate, a
  meaningfully bigger change than this round); and the storage frontend
  was left untouched entirely — it has no admin/settings concept to
  hook a default-language setting into (see CLAUDE.md's "Storage has
  no admin/user distinction at all"), so a German-preferring storage
  user still gets English there. Also not done: translating
  `manifest.json`'s `name`/`short_name`/`description` (PWA install-time
  metadata, not something this app re-serves per-viewer) or
  `sw.js` (its push notification title/body already arrive pre-
  translated from the backend; its own hardcoded `"Household"` fallback
  title is an untranslated last-resort for a malformed push payload,
  not a real-world code path). German translations use the informal
  "du" register throughout (matching `household_service/i18n.py`'s own
  choice on the backend side) — a deliberate choice for a household
  chores app used by people who already know each other, not a formal
  business tool; stated here rather than left silent.
  **Addendum, from storage's own i18n round below**: an audit run
  against storage's equivalent `settings.js` caught `user.role`/
  `user.source` being rendered raw (never through `t()`) there, and the
  identical bug turned out to already exist in THIS app's `settings.js`
  too — fixed here at the same time, with the same small label-key
  lookup; see storage's own entry for the full writeup.

- ✅ **NFC tap screen + tag manager** (2026-12-16; syntax-checked and locale-key parity checked only — **not yet clicked through in a browser or tried with a real tag**). `js/nfc.js`. `/nfc/<code>` is the router's only prefix-matched route (`NFC_ROUTE` in `router.js`). `renderNfc` immediately `replaceState`s the URL to `/home` (a refresh, PWA resume, or Back must never complete twice), waits for `groupRoleMapReady()` (so a custom-named Authentik group isn't mistaken for a viewer), resolves the tag, POSTs silently, and shows a result card: points + "Undo" (`DELETE /points/{id}`, then "Complete again"), or for a 409 the reason plus "Complete anyway"/"Log it anyway" (re-POST with `force`/`force_daily_cap`), and "{name} currently has it on the Board" when `held_by` is set. `ApiError` gained a `detail` field for that structured 409. **Logged-out tap**: `router.js` parks the path in `localStorage` (`hs-pending-nfc`, 10-minute TTL so an abandoned tap can't fire at some later login); `main.js` (after the Authentik callback) and `login.js` (after local login) resume it via `takePendingNfcPath()` instead of going to `/home`; the tap screen also keeps it parked across its own POST, so an expired-session 401 mid-tap resumes after re-login. Tag management: admin-only "NFC tags" block at the bottom of the task edit wizard's page 3 (`nfcTagsSectionHtml`/`initNfcTagsSection`) — create with an optional label, copy the tag URL, delete (confirm dialog), and "Write" via Web NFC's `NDEFReader.write` where it exists (Chrome on Android only; not auto-fired after create, since `write()` needs a fresh user gesture). en/de keys under `nfc.*`. **Platform caveat**: on iPhone a tag opens in Safari, not the home-screen PWA, and the two don't share storage — each person logs in once in Safari; Android Chrome normally hands the URL to the installed PWA.
- ✅ **NFC tag editor in the Admin panel + multi-task tap screen** (2026-12-16; syntax-checked and locale-key parity checked only — **not yet clicked through in a browser**). Admin panel gained an "NFC tags" section (`nfc.js`'s `initNfcAdminSection`, after Money): each tag shows its name, its tasks, whether a tap completes instantly or asks, and its URL, with Write (Web NFC, where available)/Copy link/Edit/Delete. New/Edit opens a modal: name (required), an ordered task list (add via the shared `openTaskPickerModal`, active tasks only; ↑ to reorder; × to remove). The old per-task "NFC tags" block on the task wizard's page 3 was removed, so tags are edited in one place. Tap screen: a tag with one task behaves exactly as before; a tag with several shows its name, "Which task did you do?" and one row per task, each with its own Done button — rather than checkboxes + one submit, because each completion can be refused on its own (daily cap, chained task) and needs its own override button and its own Undo. Inactive tasks are listed but greyed out. The URL is still replaced with `/home` before anything completes; the list itself completes nothing until a row is tapped, so resuming after login just shows the list again.
- ✅ **Search results stay above the on-screen keyboard** (2026-12-16). Reported: the NFC editor's task search on a phone hid its results behind the keyboard when only a few matched. Mobile keyboards overlay the page, so bottom sheets and mid-page search bars ended up under them. New `js/keyboard.js` (see CLAUDE.md's "On-screen keyboard" convention): all `.modal-overlay` sheets now shrink to the area above the keyboard; the shared task picker (`taskPicker.js` — NFC editor, Event Group roots, chain tasks, Board "From task") has a fixed height so the search field stays at the top; Home's and the Tasks page's search keep their results list one screen tall while searching and scroll the bar under the topbar. Verified in headless Brave at phone size with a simulated 330px keyboard (picker: sheet ends at the keyboard's top edge, search + both results visible; page search: bar pinned under the topbar with results directly below after filtering 30 rows to 2). **Not yet tried on a real phone keyboard.**
- ✅ **NFC taps take over Board items held by someone else** (2026-12-16). A tap now completes ANY open Board todo for the tapped task, not only the tapper's own or an unassigned one — preference: own, unassigned, someone else's; a chain todo whose `exclude_user_id` is the tapper only last (the person tapping has physically done it, so leaving it open would have someone do it twice). A held todo is reassigned to the tapper and completed in one step (no takeover request / admin reassign), the original holder is notified ("{completer} did … and took it over from you", en/de), and the tap screen says "taken over from {name}". New `TodoItem.nfc_taken_over_from_id` (migration `8585ee5b1956`, FK `SET NULL`; round-tripped + `alembic check` on a scratch DB, applied to dev) lets Undo (`crud.delete_points_entry`) hand it back to the original holder. `held_by` dropped from the 409 detail (the case it described no longer refuses). API script now 44/44, incl. takeover, notification, undo-returns-it, holder's own tap without takeover, and free-before-someone-else's ordering. Frontend change is text-only (`doneLine`), syntax + key parity checked, not clicked through.
- 🟡 **Silent Authentik sign-in** (2026-12-16, both frontends). Reported: with an active Authentik session the app still showed its login page and needed "Log in with Authentik" pressed (new browser, iPhone Safari next to the PWA, NFC taps, or an expired refresh token). The login page now tries `prompt=none` first (see CLAUDE.md's `js/auth.js` bullet for the guards). Checked against Authentik's `authorize.py`: `prompt=none` + no session → `login_required` before any login page; active session → straight redirect with a code. If the provider requires explicit consent, the consent screen may still be shown once. **Not verified end-to-end**: the local dev stack's Authentik client ID is rejected by the real Authentik ("Client ID Error", shown as a page, not redirected back), so only the redirect URL (`prompt=none`) and the fallback to the login page were seen locally. A misconfigured client ID/redirect URI would now strand a logged-out user on that Authentik error page automatically (at most once per 2 minutes) instead of only after pressing the button.

## Authentication & permissions (cross-cutting)

- ✅ Both local (HS256) and Authentik (RS256) tokens verified at all
  times, dispatched per-token — not a global env-switched mode. Local
  login keeps working even if Authentik is unreachable.
- ✅ Three roles (`admin`/`user`/`viewer`) consistent across services;
  Authentik groups (`household-system-admins/-users/-viewers`) mapped
  to roles, failing closed to `viewer`.
- 🟡 User-side setup still pending on the user's end: creating the
  Authentik provider (public/PKCE client), the custom `groups` Scope
  Mapping, the `household-system` Application, and the three groups.
  Documented in `storage/frontend/README.md`, but this is a manual step
  on the user's Authentik instance, not something built in this repo.
- ✅ Admin/user distinction is real but intentionally asymmetric across
  the two apps, confirmed via `grep -n 'Depends(can_admin)'`:
  **Storage** has none at all (admin = user everywhere) — by design,
  not a gap: the household is a trusted group and nothing in Storage's
  domain needs gatekeeping beyond logged-in-vs-viewer (see
  `PROJECT_SPEC.md`). **Household** gates 7 routes to admin-only
  (`can_admin = require_role("admin")` in `main.py`) — weekly
  goal/money-rate/reminder-schedule settings, running the balancer on
  demand, generating a report, marking one paid, and the Authentik
  connection panel — because those genuinely are settings one person
  should own, unlike anything in Storage. Local-account user management
  (`auth`'s `POST /users`, also admin-only) still has no UI in either
  frontend — API only.

## Deployment / infra fixes already applied

- ✅ `docker compose --profile <name> up/down` usage corrected (the flag
  must precede the subcommand).
- ✅ Postgres init/healthcheck fixed to target the correct database
  name explicitly rather than a nonexistent default.
- ✅ Alpine/slim image healthchecks use Python's `urllib` instead of
  relying on `curl`, which isn't installed.
- ✅ `storage/backend/pyproject.toml` fixed to include a `[tool.uv.sources]`
  section that had been missing entirely.
- 🟡 Known constraint: a `POSTGRES_PASSWORD` containing `: / # @`
  breaks DSN parsing — documented as "use an alphanumeric password for
  now"; proper URL-encoding of special characters is a possible future
  fix but not implemented.
- ✅ Local dev CORS/proxy routing: works when pointing `config.js`
  directly at exposed backend ports (the commented-out fallback lines
  in both `config.js`); production routing of `/api/*` is now handled
  by each frontend's own nginx (see the proxy entry below), so the
  external Caddy only needs one `reverse_proxy host:port` line per app
  — documented in both frontend READMEs, including the exact bind-IP
  caveat for a Caddy that runs outside Docker (confirmed true of this
  user's own setup: Caddy in a separate Proxmox LXC).
- ✅ **Both frontends' own nginx now proxy `/api/*` internally**, so the
  external Caddy reverse proxy no longer needs a per-backend `handle`
  block. `storage/frontend/nginx.conf` gained `location /api/auth/` →
  `auth:8000` and `location /api/storage/` → `storage-backend:8000`
  (plus a 10MB `client_max_body_size` on the storage one, for item
  photo uploads); `household/frontend/nginx.conf` gained the matching
  `/api/auth/` and `/api/household/` → `household-backend:8000` blocks,
  ahead of its existing `/sw.js` no-cache rule. Both use nginx's
  trailing-slash `proxy_pass` prefix-stripping (the same idiom Caddy's
  `uri strip_prefix` + `reverse_proxy` already did) and forward
  `Host`/`X-Real-IP`/`X-Forwarded-For`/`X-Forwarded-Proto`. This means
  Caddy's own config collapses to one `reverse_proxy storage-frontend:80`
  / `reverse_proxy household-frontend:80` rule per app — the old
  multi-`handle` version is still documented as an alternative in both
  READMEs, for anyone who'd rather have the external proxy do that
  routing instead. Rebuilt both containers and verified live: from
  inside each frontend container, `/api/auth/health`,
  `/api/storage/health`, and `/api/household/health` each return
  `{"status":"ok"}` through the new proxy; also confirmed externally
  via the host-published `storage-frontend` port (`8080`).
  `household-frontend` has no published host port by default, so that
  one was checked via `docker compose exec` only.
  - Both frontends' `js/config.js` now default to the `/api/auth`/
    `/api/storage`/`/api/household` relative paths (the old direct-port
    `http://127.0.0.1:PORT` lines are kept, commented out, for anyone
    running the backends standalone without any proxy in front and
    willing to eat the CORS hit that implies).
  - **🐛 Real bug caught and fixed by this testing, not hypothetical**:
    a literal hostname in `proxy_pass` (no nginx variable) only
    resolves ONCE, at nginx's own startup — reproduced live by running
    `docker compose up -d --force-recreate storage-backend` (or
    `household-backend`) while the frontend container kept running:
    the backend came back up healthy and reachable by IP and by its
    host-published port, but the frontend's nginx kept 502ing every
    request by hostname, forever, since it never re-resolves on its
    own. Fixed in both `nginx.conf`s with `resolver 127.0.0.11 valid=10s;`
    (Docker's embedded DNS) plus a `set $xxx_upstream http://...;` +
    `proxy_pass $xxx_upstream;` per location, which forces a fresh
    resolve on every request instead of once at config load. Re-ran the
    same force-recreate test afterward: proxy survives it correctly.
    **Sub-trap caught in the same fix**: `set` must come *before*
    `rewrite ... break;` in the same location block — `break` halts
    every later rewrite-module directive, `set` included, so writing
    them the other way around left the variable permanently
    uninitialized and 500'd every request ("using uninitialized
    variable" in the nginx error log). Also fixed a second, independent
    bug the same investigation surfaced: `shared/entrypoint.sh` ran
    plain `uv run` for both the migration and uvicorn steps, which
    performs its own implicit sync-check on every container start even
    though the image's build stage already ran `uv sync --frozen` for
    that exact package — caught live when a force-recreated
    `household-backend` hung indefinitely mid-migration with 0% CPU;
    `/proc` on the stuck process showed it blocked on a `futex`, holding
    an open HTTPS connection out to a package-index CDN. Fixed by adding
    `--frozen --no-sync` to both `uv run` invocations, so container
    startup never has a network dependency it was never supposed to
    need — confirmed with a cold full-stack restart afterward: every
    backend reached "Uvicorn running" within a couple of seconds, no
    hung connections. **Bonus**: the `resolver`+variable fix also fully
    eliminated a separate cold-start race this same round of testing
    turned up — on `docker compose up -d` from a clean `down`, both
    frontend containers routinely start before their backend containers
    even exist yet, and the *old* literal-hostname config crashed nginx
    outright at boot with `host not found in upstream` (self-healing
    only because `restart: unless-stopped` retried it moments later,
    once the backend existed) — the new config never resolves eagerly
    at startup at all, so this no longer happens; verified with a full
    `down` + `up -d` cold start, checked both frontends' logs for the
    old crash message (none) and confirmed every service reached
    healthy within ~25s.

## Documentation

- ✅ `PROJECT_SPEC.md` — full design-decision summary (this session).
- ✅ `PROJECT_STATE.md` — this file.
- ✅ `MIGRATIONS.md` — Alembic workflow.
- ✅ `storage/frontend/README.md` — Authentik setup walkthrough + known
  gaps/notes.
- ✅ `.env.example` — reorganized (Auth / Authentik OIDC / Local
  fallback auth sections), `AUTH_MODE` removed as it no longer exists.

## Summary of what's next (not started, no action taken yet)

1. The scheduler (`household_service/scheduler.py`) now has two tenants
   (the weekly nudge, the balancing run). Still built generically — reach
   for it before hand-rolling another background loop.
2. A browser pass of both frontends was done 2026-11-17 (Chrome,
   desktop + 320/360/390px, light and dark; fixes listed under each
   frontend's section). Narrow widths were emulated in a same-origin
   iframe (the window couldn't be resized), so still untested: a real
   touch device (swipe/back gesture, the mobile address bar's effect
   on `100vh`, safe-area insets) and the Web Push permission
   prompt/toggle. On narrow screens the stacked FABs can still cover
   a row's complete button until you scroll — inherent to the FAB
   pattern, left as is.
3. Optional smaller gap: "remove photo" on Storage items (Household's
   equivalent control already exists, see its own entry above). (Clean
   URL routing and the PWA manifest both shipped this session — see
   their own entries above.)
4. User's own action items: complete the Authentik-side GUI setup
   (provider, groups scope mapping, application, groups), add the
   household frontend's origin as an extra Redirect URI on that same
   provider, and set a real `VAPID_SUBJECT`/regenerate VAPID keys for
   production rather than the dev ones currently in `.env`. Production
   Caddy routing for `/api/*` no longer needs per-path setup on Caddy's
   side at all now (see the reverse-proxy entry above) — just a single
   `reverse_proxy` rule per app, pointed at the Docker host's LAN IP
   and published port if Caddy runs outside Docker (confirmed to be
   the case here: Caddy runs in its own Proxmox LXC, not a container on
   this Compose project's network).
5. Auto generate fallback admin credentials on deployment to avoid
   unsafe passwords or forgetting to setup a fallback user.
6. Migration `673a349db745` (`add_assigned_user_id_to_event_groups`) was
   hand-written this session and never applied — no containers were
   running at the time. Before relying on `EventGroup.assigned_user_id`
   in production, run (from the repo root, with `DATABASE_URL` pointed
   at the `household` database — see MIGRATIONS.md):
   ```
   uv run --package household-backend alembic -c household/backend/alembic.ini upgrade head
   uv run --package household-backend alembic -c household/backend/alembic.ini check
   ```
