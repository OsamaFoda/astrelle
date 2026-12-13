// Notification bars ("Pop-up blocked", an update ready to restart into, Astrelle asking something)
// float over the page's top edge (styles/aether.css), in either layout: their toolbar is moved
// from Firefox's toolbars into the page's card as the window opens, before it's first drawn. In
// the sidebar, of which only the top rows and the foot show, they were out of sight; with tabs
// on top they pushed the page down and back up, laying it out again on every frame of the slide.
// The global bars and every tab's go with it: Firefox finds them all by the toolbar's id.
//
// A bar lays its buttons out on one line, which then sets its width: in a narrow window or split
// pane, with longer text or buttons (French "Pas maintenant"), the words ran past its edge and its
// ✕ was out of sight. Inside each bar as it appears (Firefox draws it in a shadow tree, where the
// page's styles don't reach), the buttons wrap onto lines of their own and the words take only the
// room there is.

export function early(win) {
  const doc = win.document;
  const bars = doc.getElementById("notifications-toolbar");
  const card = doc.getElementById("tabbrowser-tabbox");
  if (bars && card && bars.parentNode !== card) card.prepend(bars);
}

const RULES = `
  .content { min-width: 0; }
  .text-container, .text-content { min-width: 0; overflow-wrap: anywhere; }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; max-width: 100%; }
`;

export function init(win) {
  const sheet = new win.CSSStyleSheet();
  sheet.replaceSync(RULES);
  const fit = bar => {
    const root = bar?.shadowRoot;
    if (root && !root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  };
  // Every bar announces itself as it shows (AlertActive), wherever it is.
  win.addEventListener("AlertActive", event => {
    if (event.target.localName === "notification-message") fit(event.target);
  }, true);
  for (const bar of win.document.querySelectorAll("notification-message")) fit(bar);
}
