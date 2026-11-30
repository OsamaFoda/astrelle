// Every interface script starts without an error: boot.sys.mjs logs "Astrelle: scripts/x.mjs failed"
// when one throws (scripts/updates.mjs once did, for want of setTimeout, so updates never checked).
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(3000);
const storage = Cc["@mozilla.org/consoleAPI-storage;1"].getService(Ci.nsIConsoleAPIStorage);
const failed = storage.getEvents()
  .filter(e => e.level === "error")
  .map(e => (e.arguments || []).map(a => String(a?.message ?? a)).join(" "))
  .filter(text => /^Astrelle: scripts\/\S+ failed/.test(text));
return { ok: failed.length === 0, failed };
