// A mouse wheel's notch (line or page units) scrolls the sidebar's tools row by a tool or more, as a touchpad's pixels do.
// Right to left (Arabic) too, where the row starts at the right: down goes on along it, and the fade
// that says there's more is at its far end (the left), then at both ends once it's moved along.
Services.prefs.setBoolPref("sidebar.verticalTabs", true);
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(1200);
const main = document.querySelector("sidebar-main");
await main.updateComplete;
Services.prefs.setStringPref("sidebar.main.tools", "aichat,syncedtabs,history,bookmarks,passwords");
main.style.width = "150px";
document.getElementById("sidebar-container").style.width = "150px";
await wait(800);
const row = main.shadowRoot.querySelector(".tools-and-extensions");
const wheel = async (mode, dy) => {
  row.scrollLeft = 0;
  await wait(150);
  const rr = row.getBoundingClientRect(); // (right to left, the sidebar is at the window's right)
  window.windowUtils.sendWheelEvent(rr.left + rr.width / 2, rr.top + rr.height / 2, 0, dy, 0, mode, 0, 0, mode ? dy : 0, 0);
  await wait(500);
  return Math.round(row.scrollLeft);
};
const out = { overflow: row.scrollWidth - row.clientWidth, pixel: await wheel(0, 40), line: await wheel(1, 3), page: await wheel(2, 1) };
const enough = Math.min(32, out.overflow);
// Right to left.
Services.locale.availableLocales = ["en-US", "ar"];
Services.locale.requestedLocales = ["ar"];
document.documentElement.dir = "rtl";
await wait(800);
const fades = () => [row.style.getPropertyValue("--aether-fade-start"), row.style.getPropertyValue("--aether-fade-end")];
row.scrollLeft = 0;
await wait(300);
out.rtlAtStart = fades();
out.rtlMask = getComputedStyle(row).maskImage.includes("to left");
out.rtlLine = Math.round(-(await wheel(1, 3)));
await wait(200);
out.rtlMoved = fades();
Services.locale.requestedLocales = ["en-US"];
document.documentElement.dir = "ltr";
const rtlOk = out.rtlMask && out.rtlLine >= enough && out.rtlAtStart.join() === "0px,24px" && out.rtlMoved[0] === "24px";
return { ok: out.overflow > 0 && out.pixel >= enough && out.line >= enough && out.page >= enough && rtlOk, ...out };
