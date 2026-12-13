// timeout: 60
// In a split view, what you type in the floating address bar opens in the pane you're on, and the
// others stay as they are.
const wait = ms => new Promise(r => setTimeout(r, ms));
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
await wait(800);
const [a, b, c] = ["about:robots", "about:mozilla", "about:license"].map(u => gBrowser.addTrustedTab(u));
gBrowser.addTabSplitView([a, b, c]);
gBrowser.selectedTab = b;
await wait(1000);
gURLBar.focus();
gURLBar.value = "about:logo";
gURLBar.inputField.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "o" }));
await wait(500);
const out = { floats: document.getElementById("urlbar").hasAttribute("aether-floating") };
gURLBar.handleCommand(new KeyboardEvent("keydown", { key: "Enter" }));
await wait(1500);
out.paneOnly = b.linkedBrowser.currentURI.spec === "about:logo" && a.linkedBrowser.currentURI.spec === "about:robots"
  && c.linkedBrowser.currentURI.spec === "about:license";
out.settled = !document.getElementById("urlbar").hasAttribute("aether-floating");
return { ok: Object.values(out).every(Boolean), ...out };
