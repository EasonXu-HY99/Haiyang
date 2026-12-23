const $ = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const nav = $("#main-nav"),
  menu = $(".menu-toggle"),
  body = document.body;
body.classList.add("enhanced");
function toggleMenu(open) {
  nav.classList.toggle("is-open", open);
  menu.setAttribute("aria-expanded", open);
}
menu.hidden = false;
menu.onclick = () => toggleMenu(!nav.classList.contains("is-open"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("is-open")) {
    toggleMenu(false);
    menu.focus();
  }
});
matchMedia("(min-width:901px)").addEventListener("change", () => toggleMenu(false));

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let userPaused = false;
try {
  userPaused = localStorage.getItem("portfolio-motion-paused") === "true";
} catch {}
const animate = () => !reduced.matches && !userPaused;
function setMotion() {
  body.classList.toggle("motion-paused", !animate());
  document.documentElement.style.scrollBehavior = animate() ? "smooth" : "auto";
  const label = reduced.matches ? "Reduced motion" : userPaused ? "Resume motion" : "Pause motion";
  for (const b of all(".motion-toggle")) {
    b.hidden = false;
    b.disabled = reduced.matches;
    b.title = label;
    b.setAttribute("aria-label", label);
    b.setAttribute("aria-pressed", !animate());
    if (!b.querySelector("svg")) b.textContent = label;
  }
  document.dispatchEvent(new Event("motionchange"));
}
all(".motion-toggle").forEach(
  (b) =>
    (b.onclick = () => {
      userPaused = !userPaused;
      try {
        localStorage.setItem("portfolio-motion-paused", userPaused);
      } catch {}
      setMotion();
    }),
);
setMotion();
reduced.addEventListener("change", setMotion);

const track = all('.site-header a[href^="#"],.article-toc a[href^="#"]').map((link) => ({
  link,
  target: $(link.hash),
}));
if ($("#knowledge")) track.push({ link: $(".nav-blog"), target: $("#knowledge") });
track.sort((a, b) => a.target.getBoundingClientRect().top - b.target.getBoundingClientRect().top);
let queued = false;
function progress() {
  const total = document.documentElement.scrollHeight - innerHeight;
  document.documentElement.style.setProperty(
    "--read-progress",
    total ? Math.min(1, Math.max(0, scrollY / total)) : 0,
  );
  const atEnd = total > 0 && scrollY >= total - 4;
  const active = atEnd && $("#contact")
    ? track.find((x) => x.target.id === "contact")
    : track.filter((x) => x.target.getBoundingClientRect().top <= innerHeight * 0.31).at(-1);
  for (const item of track) {
    if (item === active) item.link.setAttribute("aria-current", "location");
    else item.link.removeAttribute("aria-current");
  }
  queued = false;
}
function schedule() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(progress);
  }
}
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", schedule);
new ResizeObserver(schedule).observe(body);
const observer = new IntersectionObserver(
  (entries) =>
    entries.forEach((entry) => entry.target.classList.toggle("is-reading", entry.isIntersecting)),
  { threshold: 0.18 },
);
all(".job").forEach((el) => observer.observe(el));
all("details").forEach((el) =>
  el.addEventListener("toggle", () => {
    if (el.open && animate())
      el.querySelector("ul").animate(
        [
          { opacity: 0, transform: "translateY(-6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 300, easing: "ease-out" },
      );
  }),
);
all(".capability").forEach((el) =>
  el.addEventListener("pointermove", (e) => {
    const b = el.getBoundingClientRect();
    el.style.setProperty("--mx", e.clientX - b.left + "px");
    el.style.setProperty("--my", e.clientY - b.top + "px");
  }),
);

// Fetch the lightweight index only when the visitor opens the command menu.
const finder = $("#finder"),
  search = $("#finder input"),
  trigger = $(".open-search"),
  results = $(".results");
const sections = ["Home", "About", "Experience", "Expertise", "Work", "Contact"].map((title) => ({
  title,
  url: "/#" + title.toLowerCase(),
}));
sections.push(
  { title: "Selene · Lunar atlas", url: "/work/selene.html", keywords: "demo moon nasa apollo space landing" },
  { title: "Matinée · Cinema booking", url: "/work/matinee.html", keywords: "demo matinee film movie seats tickets" },
  { title: "Relay · Security triage lab", url: "/work/relay.html", keywords: "demo cybersecurity soc incidents alerts investigation" },
  { title: "Kiso Prints · Frame a print", url: "/work/kiso.html" },
  { title: "Loopline · Drum machine", url: "/work/loopline.html" },
  { title: "Rosso Osteria · Restaurant", url: "/work/osteria.html" },
  { title: "Lune Studio · Beauty & wellness", url: "/work/studio.html" },
  { title: "Ledgerly · Cash flow", url: "/work/ledger.html" },
  { title: "AI Journal", url: "/ai.html" },
  { title: "Résumé (PDF)", url: "/resume.pdf" },
);
let posts = [],
  pending,
  selection = 0,
  state = "";
const matches = (q, text) =>
  q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.toLowerCase().includes(word));
function showResults() {
  const items = [...sections, ...posts].filter((x) =>
    matches(search.value, [x.title, x.date, x.keywords].join(" ")),
  );
  results.replaceChildren();
  selection = 0;
  for (const item of items) {
    const a = document.createElement("a");
    a.href = item.url;
    if (item.date) {
      const meta = document.createElement("span");
      meta.textContent = item.date;
      a.append(meta);
    }
    a.append(item.title);
    a.onclick = () => finder.close();
    results.append(a);
  }
  if (state || !items.length) {
    const msg = document.createElement("p");
    msg.textContent = state || "No results. Try a topic or date.";
    results.append(msg);
  }
  results.querySelector("a")?.classList.add("selected");
  results.scrollTop = 0;
}
async function openFinder() {
  if (finder.open) return;
  toggleMenu(false);
  finder.showModal();
  search.value = "";
  search.focus();
  if (!posts.length) {
    state = "Loading briefings…";
    showResults();
    try {
      pending ??= fetch("/briefings.json").then((r) => r.json());
      posts = await pending;
      state = "";
    } catch {
      state = "Article search unavailable. Browse the AI Journal.";
      pending = null;
    }
  }
  showResults();
}
trigger.hidden = false;
trigger.onclick = openFinder;
finder.onclick = (e) => {
  if (e.target === finder) finder.close();
};
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    finder.open ? finder.close() : openFinder();
  }
});
search.oninput = showResults;
search.onkeydown = (e) => {
  if (!["Enter", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  e.preventDefault();
  const links = all(".results a");
  if (!links.length) return;
  if (e.key === "Enter") {
    links[selection].click();
    return;
  }
  links[selection].classList.remove("selected");
  selection = (selection + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
  links[selection].classList.add("selected");
  links[selection].scrollIntoView({ block: "nearest", behavior: "instant" });
};

function copyButton(button, value) {
  if (!button || !navigator.clipboard) return;
  button.hidden = false;
  const original = button.innerHTML;
  let id;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy manually";
      window.prompt("Copy this text", value);
    }
    clearTimeout(id);
    id = setTimeout(() => (button.innerHTML = original), 1800);
  };
}
copyButton($(".copy-email"), $(".email-link")?.href.slice(7));
copyButton($("#share"), location.origin + location.pathname);
const sizeButton = $("#type-size");
if (sizeButton) {
  sizeButton.hidden = false;
  function setSize(large) {
    body.classList.toggle("large-text", large);
    sizeButton.setAttribute("aria-pressed", large);
  }
  try {
    setSize(localStorage.getItem("journal-large") === "true");
  } catch {}
  sizeButton.onclick = () => {
    setSize(!body.classList.contains("large-text"));
    try {
      localStorage.setItem("journal-large", body.classList.contains("large-text"));
    } catch {}
  };
}
if ($("#filter")) {
  const input = $("#filter"),
    select = $("#month"),
    more = $("#more"),
    count = $("#count");
  const entries = all(".journal-list .journal-entry").map((el) => ({
    el,
    text: el.innerText + " " + el.dataset.topics,
    month: el.querySelector("time").dateTime.slice(0, 7),
  }));
  for (const month of new Set(entries.map((e) => e.month))) {
    const name = new Date(month + "-01T00:00:00").toLocaleString("en", {
      month: "long",
      year: "numeric",
    });
    select.add(new Option(name, month));
  }
  const params = new URLSearchParams(location.search);
  input.value = params.get("q") || "";
  select.value = params.get("month") || "";
  let limit = 12;
  function filter() {
    let n = 0;
    for (const item of entries) {
      const match = (!select.value || item.month === select.value) && matches(input.value, item.text);
      item.el.hidden = !match || ++n > limit;
    }
    more.hidden = limit >= n;
    count.textContent = n
      ? "Showing " + Math.min(limit, n) + " of " + n + " briefing" + (n === 1 ? "" : "s")
      : "No briefings found. Try another topic or month.";
  }
  function refresh() {
    limit = 12;
    filter();
    for (const [key, val] of [
      ["q", input.value],
      ["month", select.value],
    ])
      val ? params.set(key, val) : params.delete(key);
    history.replaceState(null, "", location.pathname + (params.size ? "?" + params : ""));
  }
  input.oninput = refresh;
  select.onchange = refresh;
  more.onclick = () => {
    const before = all(".journal-entry:not([hidden])").length;
    limit += 12;
    filter();
    all(".journal-entry:not([hidden])")[before]?.querySelector("h3 a").focus({ preventScroll: true });
  };
  $(".filters").hidden = count.hidden = false;
  filter();
}

// An oscillating mesh is UI decoration, separate from each article's sourced media.
const wave = $(".wave");
if (wave) {
  const ctx = wave.getContext("2d"),
    parent = wave.parentElement;
  let visible = false,
    frame = 0,
    last = 0,
    t = 0,
    shift = 0,
    aim = 0;
  function draw(now) {
    if (!visible) return;
    const play = animate();
    if (play) frame = requestAnimationFrame(draw);
    if (play && now - last < 32) return;
    t += Math.min(60, now - last) * 0.00038;
    last = now;
    shift += (aim - shift) * 0.12;
    const w = wave.width,
      h = wave.height;
    ctx.clearRect(0, 0, w, h);
    const steps = 180,
      rows = 55;
    for (let j = 0; j < rows; j++) {
      const f = j / rows;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = i / steps;
        const y =
          0.54 +
          0.19 * Math.sin(14 * x + t + f * 2.9) +
          0.11 * Math.sin(21 * x - t - 3 * f) +
          0.34 * (f - 0.5) +
          shift * 0.1;
        ctx.lineTo(x * w, y * h);
      }
      ctx.lineWidth = 1.4;
      ctx.strokeStyle =
        "rgba(" + (63 + 100 * f) + "," + (119 + 107 * f) + ",255," + (0.08 + 0.66 * f ** 3) + ")";
      ctx.stroke();
    }
  }
  function start() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    wave.width = wave.clientWidth * 1.5;
    wave.height = wave.clientHeight * 1.5;
    start();
  }).observe(wave);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(wave);
  document.addEventListener("motionchange", start);
  parent.onpointermove = (e) =>
    (aim = (e.clientY - parent.getBoundingClientRect().top) / parent.clientHeight - 0.5);
  parent.onpointerleave = () => (aim = 0);
}
