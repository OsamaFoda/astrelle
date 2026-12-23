// The welcome's tour: each thing Astrelle does, acted out in its little window (#pv), over and over
// while its step is shown. A demo is a list of moments: when (ms), what's happening then (welcome.css,
// "The tour": [data-at]), and, with it, where the mouse goes ([x, y], in hundredths of the window; `top`
// with tabs on top), a click of it, the keys going down. `keys` or `click` marked `first` is where
// it starts when someone tries it. With reduced motion it's the one moment marked `still`.

const DEMOS = {
  data: { lasts: 6500, moments: [[500, "grow", { first: true }], [2100, "grow warn", { still: true }], [6000, ""]] },
  search: { lasts: 7000, moments: [[800, "float", { keys: true, first: true }], [1350, "float found", { still: true }], [5600, ""]] },
  compact: { lasts: 7600, moments: [[0, "", { to: [62, 58] }], [900, "away", { keys: true, first: true, still: true }], [2300, "away", { to: [0.6, 46], top: [48, 0.6] }],
    [3050, "", {}], [4600, "", { to: [62, 58] }], [5200, "away"], [7200, ""]] },
  split: { lasts: 7600, moments: [[900, "two", { keys: true, first: true }], [2500, "three"], [4000, "four", { still: true }], [6700, ""]] },
  peek: { lasts: 6400, moments: [[0, "", { to: [66, 86] }], [500, "", { to: [46, 57], top: [27, 67] }], [1400, "open", { click: true, keys: true, first: true, still: true }],
    [3600, "open", { to: [36, 91], top: [8, 90] }], [4500, "", { click: true }]] },
  workspaces: { lasts: 6000, moments: [[1000, "play", { keys: true, first: true, still: true }], [3900, ""]] },
  clean: { lasts: 6200, moments: [[1400, "gone", { keys: true, first: true, still: true }], [5400, ""]] },
  video: { lasts: 7400, moments: [[0, "", { to: [62, 72] }], [900, "", { to: [16, 37], top: [25, 7] }], [1750, "away", { click: true, first: true, still: true }],
    [4300, "away", { to: [16, 28], top: [9, 7] }], [5100, "", { click: true }], [5900, "", { to: [62, 72] }]] },
  settings: { lasts: 8200, moments: [[0, "", { to: [62, 60] }], [600, "", { to: [8, 28], top: [5, 7] }], [1400, "set", { click: true, first: true }],
    [2000, "set", { to: [52, 17], top: [38, 36] }], [2850, "set part", { click: true }], [3400, "set part", { to: [80, 46], top: [72, 57] }],
    [4250, "set part pick", { click: true }], [4800, "set part pick", { to: [89, 65], top: [86, 74] }], [5650, "set part pick flip", { click: true, still: true }], [7800, ""]] },
};

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const stage = document.getElementById("pv"), cursor = stage.querySelector(".pv-cursor");
let timers = [];
const later = (ms, what) => timers.push(setTimeout(what, ms));

export function stopDemo() {
  timers.forEach(clearTimeout);
  timers = [];
  stage.removeAttribute("data-demo");
  stage.removeAttribute("data-at");
  cursor.removeAttribute("shown");
  for (const line of document.querySelectorAll(".try[pressed]")) line.removeAttribute("pressed");
}

// Plays a step's demo; tried, from where it happens, at once.
export function play(step, tried = false) {
  const name = step.dataset.demo, { lasts, moments } = DEMOS[name], line = step.querySelector(".try");
  timers.forEach(clearTimeout);
  timers = [];
  const act = ([, at, { to, top, click, keys } = {}]) => {
    stage.dataset.at = at;
    stage.toggleAttribute("compact", name === "compact" && at === "away"); // (whatever they chose)
    const place = (stage.dataset.layout === "top" && top) || to;
    if (place) {
      cursor.style.setProperty("--x", `${place[0]}%`);
      cursor.style.setProperty("--y", `${place[1]}%`);
    }
    if (click) {
      cursor.setAttribute("down", "");
      later(170, () => cursor.removeAttribute("down"));
    }
    if (keys && line) {
      line.setAttribute("pressed", "");
      later(420, () => line.removeAttribute("pressed"));
    }
  };
  stage.dataset.demo = name;
  if (calm.matches) return act(moments.find(([, , how]) => how?.still));
  cursor.toggleAttribute("shown", moments.some(([, , how]) => how?.to));
  const start = tried ? moments.findIndex(([, , how]) => how?.first) : 0;
  if (tried) act([0, "", moments[start - 1]?.[2] ?? {}]);
  else act([0, ""]);
  // (Just come to its step, the window is still on its way in.)
  const wait = tried ? 60 - moments[start][0] : 500;
  for (const moment of moments.slice(start)) later(Math.max(0, moment[0] + wait), () => act(moment));
  later(lasts + wait, () => play(step));
}
