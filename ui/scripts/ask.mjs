// A question for the person in a bar above the page (a newer Astrelle; Firefox's menus in their
// language). Firefox's bars belong to one tab and go with its next page, so one asked of the tab
// that was open then was gone as soon as you moved on, unanswered and easy to miss. This one stays
// through that tab's pages and comes along to each tab you go to, until it's answered (a button)
// or put away (its ✕, or closed by Astrelle); then it's gone from every tab.
export async function askInEveryTab(win, value, details, buttons) {
  const tabs = win.gBrowser.tabContainer;
  const shown = new Set();
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    tabs.removeEventListener("TabSelect", show);
    for (const bar of shown) if (bar.isConnected) bar.close();
    shown.clear();
  };
  // A button that doesn't keep the bar (Firefox's rule: its callback returns true to keep it)
  // answers it everywhere.
  const answers = buttons.map(button => ({
    ...button,
    callback: (...args) => {
      const keep = button.callback?.(...args);
      if (!keep) close();
      return keep;
    },
  }));
  async function show() {
    if (!open || win.closed) return null;
    const box = win.gBrowser.getNotificationBox();
    const there = box.getNotificationWithValue(value);
    if (there) return there;
    const bar = await box.appendNotification(value, {
      ...details,
      // Put away (✕) or closed: answered. (A tab closing takes its bar without either.)
      eventCallback: event => (event === "dismissed" || event === "removed") && close(),
    }, answers);
    if (!bar) return null;
    bar.persistence = Number.MAX_SAFE_INTEGER; // through the tab's next pages
    shown.add(bar);
    return bar;
  }
  tabs.addEventListener("TabSelect", show);
  return show();
}
