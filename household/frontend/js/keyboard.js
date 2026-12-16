// Keeping inputs and their results above the on-screen keyboard.
//
// Mobile browsers (Chrome on Android since v108, Safari on iOS) open the
// keyboard OVER the page: only the visual viewport shrinks, the layout
// viewport — and everything `position: fixed` to it — stays full-height.
// So a bottom-anchored sheet (.modal-overlay) sat partly behind the
// keyboard, and a page search whose results shrank the page slid down
// under it. Two fixes:
//
// 1. installKeyboardInsets(): mirrors the visual viewport into CSS vars
//    (--vv-top/--vv-bottom), which .modal-overlay uses as its own top/
//    bottom, so every sheet sits in the area the keyboard leaves free.
//    The focused field inside a sheet is then scrolled back into view.
// 2. keepSearchResultsInView(): for a search bar in the middle of a page
//    (Home's "All tasks", the Tasks page) — holds the results list at
//    least one screen tall while searching, so filtering down to a few
//    results can't shrink the page and drag the search bar down behind
//    the keyboard, and scrolls the bar to just under the top bar so the
//    results right below it are what's visible.

const KEYBOARD_MIN_PX = 120; // smaller differences are browser chrome, not a keyboard

function viewportState() {
  const vv = window.visualViewport;
  if (!vv) return { top: 0, bottom: 0, height: window.innerHeight };
  const top = Math.max(0, vv.offsetTop);
  const bottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  return { top, bottom, height: vv.height };
}

export function installKeyboardInsets() {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement;
  let frame = 0;
  const update = () => {
    frame = 0;
    const { top, bottom } = viewportState();
    root.style.setProperty("--vv-top", `${top}px`);
    root.style.setProperty("--vv-bottom", `${bottom}px`);
    root.classList.toggle("keyboard-open", bottom > KEYBOARD_MIN_PX);
    const el = document.activeElement;
    if (el && el.matches("input, textarea, select") && el.closest(".modal")) {
      // The sheet just got shorter — bring the field being typed in back.
      el.scrollIntoView({ block: "nearest" });
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  vv.addEventListener("resize", schedule);
  vv.addEventListener("scroll", schedule);
  update();
}

/** `input`: a search field on a scrolling page; `listEl`: the element its
 * results render into (its own innerHTML may be replaced freely). */
export function keepSearchResultsInView(input, listEl) {
  const bar = input.closest(".search-bar") || input;

  function scrollBarToTop() {
    if (document.activeElement !== input) return;
    const topbar = document.querySelector(".topbar");
    const offset = (topbar ? topbar.getBoundingClientRect().bottom : 0) + 8;
    const y = bar.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }

  input.addEventListener("focus", () => {
    listEl.style.minHeight = `${Math.round(viewportState().height)}px`;
    // Wait for the keyboard to finish opening (the browser does its own
    // scroll-into-view meanwhile), then put the bar at the top.
    const vv = window.visualViewport;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      vv?.removeEventListener("resize", go);
      requestAnimationFrame(scrollBarToTop);
    };
    vv?.addEventListener("resize", go);
    setTimeout(go, 400);
  });

  input.addEventListener("blur", () => {
    // Kept while a query is active, so tapping a result (blur fires
    // before the click) can't shift the list out from under the finger.
    if (!input.value) listEl.style.minHeight = "";
  });
  input.addEventListener("search", () => {
    if (!input.value && document.activeElement !== input) listEl.style.minHeight = "";
  });
}
