// Astrelle Settings' Shortcuts card is made from the command list's own shortcuts, so it lists
// every one the keys really have: the command list's (Ctrl+Alt+K or F2) first, then compact mode,
// split view and the workspaces', each named, before Peek's Shift+click.
const wait = ms => new Promise(r => setTimeout(r, ms));
const tab = gBrowser.addTrustedTab("about:astrelle#shortcuts");
gBrowser.selectedTab = tab;
await wait(2500);
const doc = tab.linkedBrowser.contentDocument;
const rows = [...doc.querySelectorAll("#shortcut-list > li")].map(row => ({
  command: row.dataset.command ?? null,
  keys: [...row.querySelectorAll("kbd")].map(kbd => kbd.textContent).join(" "),
  text: row.textContent.replace(/\s+/g, " ").trim(),
}));
const row = id => rows.find(r => r.command === id);
const want = {
  "palette": "Ctrl Alt K F2",
  "compact-mode": "Ctrl Alt C",
  "split-view": "Ctrl Alt S",
  "split-layouts": "Ctrl Shift Alt S",
  "workspace-next": "Ctrl Alt E",
  "workspace-previous": "Ctrl Alt Q",
  "workspace-move-next": "Ctrl Shift Alt E",
  "workspace-move-previous": "Ctrl Shift Alt Q",
  "workspace-new": "Ctrl Alt N",
  "search-results": "Ctrl Alt L",
  "clean-page": "Ctrl Alt D",
};
const keysRight = Object.entries(want).every(([id, keys]) => row(id)?.keys === keys);
const named = rows.filter(r => r.command).every(r => r.text.length > r.keys.length + 6 && !/astrelle-/.test(r.text));
gBrowser.removeTab(tab);
return {
  ok: rows[0]?.command === "palette" && /Command list/.test(rows[0].text) && keysRight && named &&
    rows.findIndex(r => /Shift \+ click/.test(r.text)) === Object.keys(want).length,
  rows,
};
